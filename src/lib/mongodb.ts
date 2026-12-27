import { MongoClient, type Db } from "mongodb";

/**
 * Shared MongoDB connection for the Next.js checkout API routes.
 * Uses the same MONGO_URI / MONGO_DB_NAME as the GreenBasket backend so orders,
 * transactions and coupons stay in the same database.
 */
declare global {
  var __greenBasketMongoClientPromise: Promise<MongoClient> | undefined;
}

export async function connectMongo(): Promise<Db> {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not configured in .env.");
  }

  const dbName = process.env.MONGO_DB_NAME || "GreenBasket";

  if (!globalThis.__greenBasketMongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis.__greenBasketMongoClientPromise = client.connect();
  }

  const client = await globalThis.__greenBasketMongoClientPromise;
  return client.db(dbName);
}
