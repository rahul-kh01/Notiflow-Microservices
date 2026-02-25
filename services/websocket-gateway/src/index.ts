import { webSocketServer } from './server';

async function main(): Promise<void> {
  try {
    // Setup graceful shutdown handlers
    webSocketServer.setupGracefulShutdown();

    // Start the WebSocket server
    await webSocketServer.start();
  } catch (error) {
    console.error('[ERROR] Fatal error:', error);
    process.exit(1);
  }
}

main();