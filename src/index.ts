import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import fastifyHelmet from '@fastify/helmet';
import fastifyCors from '@fastify/cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

// Load environment variables
dotenv.config();

// Initialize Prisma and Redis
export const prisma = new PrismaClient();
export const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Import routes
import authRoutes from './routes/auth';
import licenseRoutes from './routes/licenses';
import projectRoutes from './routes/projects';
import buildRoutes from './routes/builds';
import webhookRoutes from './routes/webhooks';

const PORT = parseInt(process.env.PORT || '3000', 10);
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

async function startServer() {
  const app = Fastify({
    logger: true,
  });

  // Register plugins
  await app.register(fastifyHelmet);
  await app.register(fastifyCors, {
    origin: true,
  });
  await app.register(fastifyJwt, {
    secret: JWT_SECRET,
  });

  // Register routes
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(licenseRoutes, { prefix: '/api/v1/licenses' });
  await app.register(projectRoutes, { prefix: '/api/v1/projects' });
  await app.register(buildRoutes, { prefix: '/api/v1/builds' });
  await app.register(webhookRoutes, { prefix: '/api/v1/webhooks' });

  // Health check endpoint
  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date() };
  });

  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`✅ Server running on http://localhost:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down...');
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
});

startServer();
