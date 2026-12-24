import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { assertServerEnv, env } from './config/env.js';
import { startScheduler } from './services/scheduler.js';

try {
  assertServerEnv();
  await connectDb();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const server = createApp().listen(env.port, () => console.info(`API running on port ${env.port}`));
if (env.enableCron) startScheduler();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
