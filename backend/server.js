import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { provisionSuperAdmin } from './seeders/seedAdmin.js';
import { seedSampleUniversities } from './seeders/seedSampleData.js';
import { seedResourceCategories } from './seeders/seedCategories.js';

async function startServer() {
  await connectDB();
  await seedResourceCategories();

  // In development with in-memory DB, auto-provision Super Admin & sample universities
  if (env.nodeEnv === 'development' && !env.mongoUri && env.useInMemoryDb) {
    const admin = await provisionSuperAdmin();
    await seedSampleUniversities(admin._id);
  }

  const PORT = process.env.PORT || env.port || 5000;
  app.listen(PORT, () => {
    console.log(`[Server] Shelf backend listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
