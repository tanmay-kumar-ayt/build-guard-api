import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma, redis } from '../index';
import { verifyApiKey } from '../utils/crypto';

export default async function projectRoutes(app: FastifyInstance) {
  // Get project details
  app.get('/:projectId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const { projectId } = request.params as { projectId: string };
      const userId = (request.user as any).userId;

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { plan: true, apiKeys: true },
      });

      if (!project) {
        return reply.status(404).send({ error: 'Project not found' });
      }

      // Verify ownership
      if (project.ownerId !== userId) {
        return reply.status(403).send({ error: 'Access denied' });
      }

      return reply.send({ project });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch project' });
    }
  });

  // Get project usage
  app.get('/:projectId/usage', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const { projectId } = request.params as { projectId: string };
      const userId = (request.user as any).userId;

      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project || project.ownerId !== userId) {
        return reply.status(403).send({ error: 'Access denied' });
      }

      // Count builds this month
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

      return reply.send({
        projectId,
        currentMonth: {
          buildCount,
          limit: quotas?.messages_per_month || 100,
          remainingBuilds: Math.max(0, (quotas?.messages_per_month || 100) - buildCount),
        },
      });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch usage' });
    }
  });
}
