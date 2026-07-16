import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  try {
    // Verify DB connectivity before accepting traffic
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL via Prisma');

    const app = createApp();

    const server = app.listen(env.port, () => {
      console.log(`🚀 HMS API listening on http://localhost:${env.port}`);
      console.log(`   Environment: ${env.nodeEnv}`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await prisma.$disconnect();
        console.log('✅ Server closed, DB disconnected.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();