import { app } from './app';

async function main(): Promise<void> {
  // Setup graceful shutdown handlers
  app.setupGracefulShutdown();

  // Start the application
  await app.start();
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});