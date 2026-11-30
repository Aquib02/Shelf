import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const isTest = process.env.NODE_ENV === 'test';
  let uri = isTest ? '' : env.mongoUri;

  if (!uri && (env.useInMemoryDb || isTest)) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 30000,
      },
    });
    uri = memoryServer.getUri();
    console.log('[DB] Using in-memory MongoDB instance for development/testing.');
  }

  if (!uri) {
    throw new Error(
      'MONGO_URI is not configured. Set MONGO_URI in .env or enable USE_IN_MEMORY_DB=true for local development.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
