/**
 * Spaces calls out so a merchant's per-second and per-day limits are respected.
 * State is per process, so run a single backend instance (or lower the limits).
 */
export class RequestGate {
  constructor({ rps, daily, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
    Object.assign(this, { gap: 1000 / rps, daily, now, sleep });
    this.next = 0;
    this.day = '';
    this.used = 0;
  }

  async take() {
    const day = new Date(this.now()).toISOString().slice(0, 10);
    if (day !== this.day) Object.assign(this, { day, used: 0 });
    if (this.used >= this.daily) {
      throw Object.assign(new Error('The daily request limit set in .env has been reached'), { code: 'RATE_LIMIT' });
    }
    this.used += 1;
    const at = Math.max(this.now(), this.next);
    this.next = at + this.gap;
    if (at > this.now()) await this.sleep(at - this.now());
  }

  usage() {
    return { used: this.used, daily: this.daily };
  }
}
