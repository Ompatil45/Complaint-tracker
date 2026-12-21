import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, prisma } from './lib/prisma.js';

async function start() {
  try {
    await connectDatabase();

    const app = createApp(env.FRONTEND_ORIGIN);
    const server = app.listen(env.PORT, () => {
      console.log(`Server listening on port ${env.PORT}`);
    });

    server.once('error', async () => {
      console.error('Failed to start HTTP server.');
      await prisma.$disconnect();
      process.exitCode = 1;
    });

    function shutdown() {
      server.close(async error => {
        await prisma.$disconnect();
        if (error) process.exitCode = 1;
      });
    }

    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch {
    console.error('Server startup failed. Check the database connection.');
    await prisma.$disconnect();
    process.exitCode = 1;
  }
}

void start();
