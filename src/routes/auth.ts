import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import bcryptjs from 'bcryptjs';
import { prisma } from '../index';

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export default async function authRoutes(app: FastifyInstance) {
  // Sign up
  app.post('/signup', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = SignupSchema.parse(request.body);

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (existingUser) {
        return reply.status(400).send({ error: 'User already exists' });
      }

      // Hash password
      const passwordHash = await bcryptjs.hash(body.password, 10);

      // Create user
      const user = await prisma.user.create({
        data: {
          email: body.email,
          passwordHash,
          role: 'user',
        },
      });

      // Generate JWT
      const token = app.jwt.sign({ userId: user.id, email: user.email });

      return reply.send({
        message: 'User created successfully',
        user: { id: user.id, email: user.email },
        token,
      });
    } catch (error) {
      return reply.status(400).send({ error: 'Signup failed' });
    }
  });

  // Login
  app.post('/login', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = LoginSchema.parse(request.body);

      // Find user
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (!user) {
        return reply.status(401).send({ error: 'Invalid credentials' });
      }

      // Check password
      const passwordMatch = await bcryptjs.compare(body.password, user.passwordHash);

      if (!passwordMatch) {
        return reply.status(401).send({ error: 'Invalid credentials' });
      }

      // Generate JWT
      const token = app.jwt.sign({ userId: user.id, email: user.email });

      return reply.send({
        message: 'Login successful',
        user: { id: user.id, email: user.email },
        token,
      });
    } catch (error) {
      return reply.status(400).send({ error: 'Login failed' });
    }
  });

  // Verify token
  app.get('/verify', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      return reply.send({ message: 'Token valid', user: request.user });
    } catch (error) {
      return reply.status(401).send({ error: 'Invalid token' });
    }
  });
}
