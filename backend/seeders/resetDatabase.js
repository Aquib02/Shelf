import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { provisionSuperAdmin } from './seedAdmin.js';
import { seedResourceCategories } from './seedCategories.js';
import { seedUpdateMonitoringDefaults } from './seedUpdateMonitoring.js';

async function resetDatabase() {
  await connectDB();
  console.log(`[Reset] Clearing all collections in database: ${mongoose.connection.name}...`);
  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const col of collections) {
    if (!col.name.startsWith('system.')) {
      await mongoose.connection.db.collection(col.name).deleteMany({});
      console.log(`[Reset] Cleared collection: ${col.name}`);
    }
  }
  console.log('[Reset] Database cleared.');

  await provisionSuperAdmin();
  await seedResourceCategories();
  await seedUpdateMonitoringDefaults();
  console.log('[Reset] Fresh Super Admin and default categories provisioned.');

  await disconnectDB();
}

resetDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Reset] Failed:', err);
    process.exit(1);
  });
