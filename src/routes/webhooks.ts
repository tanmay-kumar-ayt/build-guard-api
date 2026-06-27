import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../index';

export default async function webhookRoutes(app: FastifyInstance) {
  // Stripe webhook (simplified - for production, verify signature)
  app.post('/stripe', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const event = request.body as any;

      // In production, verify event.sig header
      // const event = stripe.webhooks.constructEvent(...);

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        console.log('Payment successful:', session);
        // Create license from Stripe metadata
        // This is a stub - in production, extract planId from Stripe and create license
      }

      return reply.send({ received: true });
    } catch (error) {
      console.error(error);
      return reply.status(400).send({ error: 'Webhook failed' });
    }
  });
}
