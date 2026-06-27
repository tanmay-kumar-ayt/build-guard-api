import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma, redis } from '../index';
import { generateLicenseCode, hashCode } from '../utils/crypto';
import { v4 as uuidv4 } from 'uuid';

const RedeemSchema = z.object({
  code: z.string(),
  projectName: z.string(),
});

export default async function licenseRoutes(app: FastifyInstance) {
  // Create license (admin only - for testing, anyone can call)
  app.post('/create', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { planId } = request.body as { planId: string };

      // Get plan
      const plan = await prisma.plan.findUnique({
        where: { id: planId },
      });

      if (!plan) {
        return reply.status(404).send({ error: 'Plan not found' });
      }

      // Generate license code
      const code = generateLicenseCode();
      const codeHash = hashCode(code);

      // Create license
      const license = await prisma.license.create({
        data: {
          code: code,
          codeHash,
          planId,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
        },
      });

      return reply.send({
        message: 'License created',
        license: {
          id: license.id,
          code: license.code, // Show code only once
          expiresAt: license.expiresAt,
        },
      });
    } catch (error) {
      console.error(error);
      return reply.status(500).send({ error: 'Failed to create license' });
    }
  });

  // Redeem license
  app.post('/redeem', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const body = RedeemSchema.parse(request.body);
      const userId = (request.user as any).userId;

      // Hash the code
      const codeHash = hashCode(body.code);

      // Find license
      const license = await prisma.license.findUnique({
        where: { codeHash },
      });

      if (!license) {
        return reply.status(404).send({ error: 'License not found' });
      }

      if (license.usedAt) {
        return reply.status(400).send({ error: 'License already redeemed' });
      }

      if (license.expiresAt && new Date() > license.expiresAt) {
        return reply.status(400).send({ error: 'License expired' });
      }

      // Create project
      const project = await prisma.project.create({
        data: {
          ownerId: userId,
          name: body.projectName,
          planId: license.planId,
        },
      });

      // Generate API key
      const apiKey = uuidv4();
      const apiKeyHash = require('crypto')
        .createHash('sha256')
        .update(apiKey)
        .digest('hex');

      await prisma.apiKey.create({
        data: {
          projectId: project.id,
          keyHash: apiKeyHash,
        },
      });

      // Mark license as used
      await prisma.license.update({
        where: { id: license.id },
        data: {
          usedAt: new Date(),
          usedByProjectId: project.id,
        },
      });

      // Log audit
      await prisma.auditLog.create({
        data: {
          licenseId: license.id,
          projectId: project.id,
          eventType: 'license_redeemed',
          details: { code: body.code, projectName: body.projectName },
        },
      });

      return reply.send({
        message: 'License redeemed successfully',
        project: {
          id: project.id,
          name: project.name,
          planId: project.planId,
        },
        apiKey: apiKey, // Show only once
      });
    } catch (error) {
      console.error(error);
      return reply.status(500).send({ error: 'License redemption failed' });
    }
  });

  // Get license details (admin)
  app.get('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };

      const license = await prisma.license.findUnique({
        where: { id },
        include: { plan: true, usedByProject: true },
      });

      if (!license) {
        return reply.status(404).send({ error: 'License not found' });
      }

      return reply.send({ license });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch license' });
    }
  });
}
