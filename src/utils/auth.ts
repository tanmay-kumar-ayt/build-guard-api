import { FastifyRequest } from 'fastify';

/**
 * Extract JWT from request
 */
export function extractJwt(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

/**
 * Middleware to check admin role
 */
export async function requireAdmin(request: FastifyRequest) {
  const user = request.user as any;
  if (!user || user.role !== 'admin') {
    throw new Error('Admin access required');
  }
}
