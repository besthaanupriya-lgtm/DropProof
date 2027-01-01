const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

async function startServer() {
  try {
    await connectDB(env.mongoUri);
    console.log(`MongoDB connected: ${env.mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);

    const server = app.listen(env.port, () => {
      console.log(`DropProof API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start DropProof server:', err.message);
    process.exit(1);
  }
}

startServer();
