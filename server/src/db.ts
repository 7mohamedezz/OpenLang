import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

let mongod: MongoMemoryServer | null = null;

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/OpenLang';

  if (uri) {
    try {
      console.log(`[Database] Connecting to MongoDB at ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}...`);
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      console.log('✅ [Database] Connected successfully to MongoDB');
      return;
    } catch (err) {
      console.warn('⚠️ [Database] Failed to connect to local/configured MongoDB URI. Falling back to embedded in-memory MongoDB...', err);
    }
  }

  // Fallback to MongoMemoryServer for immediate zero-config operation
  try {
    console.log('[Database] Starting in-memory MongoDB server...');
    const dbPath = process.env.MONGODB_DATA_DIR || resolve(__dirname, '../.data/mongodb');
    await mkdir(dbPath, { recursive: true });
    mongod = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger' }
    });
    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log(`✅ [Database] Connected to in-memory MongoDB (${memoryUri})`);
  } catch (err) {
    console.error('❌ [Database] Failed to initialize in-memory MongoDB:', err);
    throw err;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
}
