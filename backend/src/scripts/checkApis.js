/** Checks both store APIs with your real keys. Needs no database. Run: npm run check-apis */
import { MERCHANTS } from '../config/merchants.js';
import { providers } from '../integrations/index.js';

let failed = false;
for (const provider of Object.values(providers)) {
  const { name } = MERCHANTS[provider.id];
  if (!provider.configured) {
    console.log(`\n${name}: NOT SET. Add its values to backend/.env`);
    failed = true;
    continue;
  }
  try {
    const { message, permissions } = await provider.test();
    console.log(`\n${name}: OK. ${message}`);
    for (const [key, ok] of Object.entries(permissions)) console.log(`  ${ok ? 'yes' : 'NO '}  ${key}`);
  } catch (error) {
    failed = true;
    console.log(`\n${name}: FAILED (${error.code ?? 'ERROR'})\n  ${error.message}`);
  }
}
process.exit(failed ? 1 : 0);
