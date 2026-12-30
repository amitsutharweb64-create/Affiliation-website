/** Changes the site name inside saved pages and guides. Run: node src/scripts/renameSite.js "Old name" "New name" */
import { connectDb, disconnectDb } from '../config/db.js';
import { Blog, Page } from '../models/index.js';
import { renamedFields } from '../utils/rename.js';

const [from, to] = process.argv.slice(2);
try {
  if (!from || !to) throw new Error('Give the old name and the new name');
  await connectDb();
  let changed = 0;
  for (const Model of [Page, Blog]) {
    for (const doc of await Model.find().lean()) {
      const fields = renamedFields(doc, from, to);
      if (!Object.keys(fields).length) continue;
      await Model.updateOne({ _id: doc._id }, { $set: fields });
      changed += 1;
    }
  }
  console.log(`Changed the site name in ${changed} saved pages and guides`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
