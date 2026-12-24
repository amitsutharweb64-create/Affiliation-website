import { ProviderError } from './providerError.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** fetch with a timeout and two retries for network and 5xx failures. 4xx is returned to the caller. */
export async function fetchJson(url, options = {}, { fetchImpl = fetch, retries = 2, backoffMs = 800 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(20_000) });
      const text = await response.text();
      let body;
      try {
        body = text ? JSON.parse(text) : {};
      } catch {
        body = { message: text.slice(0, 200) };
      }
      if (response.status >= 500 && attempt < retries) throw new Error(`HTTP ${response.status}`);
      return { status: response.status, body };
    } catch (error) {
      if (attempt >= retries) throw new ProviderError('UNAVAILABLE', `The store's API did not respond (${error.message})`);
      await wait(backoffMs * 2 ** attempt);
    }
  }
}
