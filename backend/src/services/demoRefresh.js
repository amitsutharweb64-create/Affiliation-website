import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MerchantListing, OfferData } from '../models/index.js';

const SCRIPT = fileURLToPath(new URL('../scripts/dummyData.js', import.meta.url));
const CHECK_EVERY = 30 * 60_000;
const RENEW_BEFORE = 60 * 60_000;
let running = false;

/** Renews the dummy prices and pictures when they are about to expire. Does nothing once the dummy products are removed. */
async function renewIfNeeded() {
  if (running) return;
  running = true;
  try {
    const ids = await MerchantListing.find({ merchantProductId: /^DUMMY-/ }).distinct('_id');
    if (!ids.length) return;
    const fresh = await OfferData.exists({ listing: { $in: ids }, expiresAt: { $gt: new Date(Date.now() + RENEW_BEFORE) } });
    if (fresh) return;
    console.info('[demo] renewing dummy prices and pictures');
    await new Promise((resolve) => {
      const child = spawn(process.execPath, [SCRIPT], { stdio: 'inherit' });
      child.on('error', (error) => { console.error('[demo]', error.message); resolve(); });
      child.on('close', resolve);
    });
  } catch (error) {
    console.error('[demo]', error.message);
  } finally {
    running = false;
  }
}

/** For your own computer only. server.js never calls this in production. */
export function startDemoRefresh() {
  renewIfNeeded();
  setInterval(renewIfNeeded, CHECK_EVERY).unref();
}
