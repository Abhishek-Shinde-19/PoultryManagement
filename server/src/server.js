import dotenv from 'dotenv';
import { createServer } from 'node:http';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import { initializeSockets } from './sockets/index.js';
import { startScheduledJobs } from './jobs/scheduled.js';

// Workspace scripts run from server/, while the documented .env lives at the
// repository root. Resolve it from this file so both `npm run dev` and
// `npm run dev:server` load the same configuration.
dotenv.config({ path: new URL('../../.env', import.meta.url) });

const port = Number(process.env.PORT || 5000);
const server = createServer(app);
initializeSockets(server);

async function start() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be configured with at least 32 characters.');
    await connectDatabase();
    startScheduledJobs();
    server.listen(port, () => console.info(`Shivratna API listening on port ${port}`));
  } catch (error) {
    console.error(`API startup failed: ${error.message}`);
    process.exitCode = 1;
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

start();
