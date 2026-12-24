import cron from 'node-cron';
import { providers } from '../integrations/index.js';
import { JOBS } from './jobs.service.js';

const PLAN = [
  ['*/10 * * * *', 'prices-amazon', () => providers.amazon.configured],
  ['5-59/10 * * * *', 'prices-flipkart', () => providers.flipkart.configured],
  ['*/15 * * * *', 'expire', () => true],
  ['20 */3 * * *', 'deals', () => providers.flipkart.configured],
  ['40 * * * *', 'trends', () => true],
  ['30 3 * * *', 'import-rules', () => providers.amazon.configured || providers.flipkart.configured]
];

export function startScheduler() {
  for (const [when, job, ready] of PLAN) {
    if (!ready()) {
      console.info(`[jobs] ${job} is off because its API credentials are not set`);
      continue;
    }
    cron.schedule(when, () => JOBS[job]({ trigger: 'schedule' }).catch((error) => error.status !== 409 && console.error(`[jobs] ${job}:`, error.message)), { timezone: 'Asia/Kolkata' });
  }
}
