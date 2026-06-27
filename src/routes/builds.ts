import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma, redis } from '../index';
import { generateToken, hashToken, verifyApiKey } from '../utils/crypto';
import { createSignedPayload } from '../utils/signing';
import crypto from 'crypto';

export default async function buildRoutes(app: FastifyInstance) {
  // Request one-time build token
  app.post('/:projectId/request-token', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { projectId } = request.params as { projectId: string };
      const { apiKey } = request.body as { apiKey: string };

      // Verify API key
      const project = await verifyApiKey(projectId, apiKey);
      if (!project) {
        return reply.status(401).send({ error: 'Invalid API key' });
      }

      // Check quota
      const buildCount = await prisma.buildRequest.count({
        where: {
          projectId,
          createdAt: {
            gte: new Date(new Date().setDate(1)),
          },
        },
      });

      const plan = await prisma.plan.findUnique({
        where: { id: project.planId },
      });

      const quotas = plan?.quotas as any;
      const limit = quotas?.messages_per_month || 100;

      if (buildCount >= limit) {
        return reply.status(429).send({ error: 'Quota exceeded' });
      }

      // Generate one-time token
      const token = generateToken();
      const tokenHash = hashToken(token);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Store in database
      await prisma.oneTimeToken.create({
        data: {
          projectId,
          tokenHash,
          expiresAt,
        },
      });

      // Also cache in Redis for faster lookup
      await redis.setex(`token:${tokenHash}`, 300, projectId); // 5 minutes

      return reply.send({
        token,
        expiresAt,
        message: 'Token generated. Use it within 5 minutes to consume.',
      });
    } catch (error) {
      console.error(error);
      return reply.status(500).send({ error: 'Failed to request token' });
    }
  });

  // Consume one-time token and get protected payload
  app.post('/:projectId/consume-token', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { projectId } = request.params as { projectId: string };
      const { token, metadata } = request.body as { token: string; metadata?: any };

      if (!token) {
        return reply.status(400).send({ error: 'Token required' });
      }

      const tokenHash = hashToken(token);

      // Atomically consume token
      const consumedToken = await prisma.oneTimeToken.update({
        where: { tokenHash },
        data: { usedAt: new Date() },
        select: { projectId: true, expiresAt: true },
      }).catch(() => null);

      if (!consumedToken) {
        return reply.status(401).send({ error: 'Token invalid, already used, or expired' });
      }

      if (consumedToken.expiresAt < new Date()) {
        return reply.status(401).send({ error: 'Token expired' });
      }

      // Get project and plan
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { plan: true },
      });

      if (!project) {
        return reply.status(404).send({ error: 'Project not found' });
      }

      // Create signed payload
      const payload = createSignedPayload({
        projectId,
        timestamp: new Date(),
        plan: project.plan?.name,
        features: project.plan?.features,
      });

      // Record build request
      await prisma.buildRequest.create({
        data: {
          projectId,
          status: 'consumed',
          requestPayload: { metadata },
          responsePayload: payload,
          consumedAt: new Date(),
        },
      });

      // Log audit
      await prisma.auditLog.create({
        data: {
          projectId,
          eventType: 'build_consumed',
          details: { timestamp: new Date() },
        },
      });

      return reply.send({
        message: 'Token consumed successfully',
        payload: payload,
      });
    } catch (error: any) {
      console.error(error);
      if (error.code === 'P2025') {
        return reply.status(401).send({ error: 'Token not found or already used' });
      }
      return reply.status(500).send({ error: 'Failed to consume token' });
    }
  });
}
