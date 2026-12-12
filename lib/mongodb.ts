import { MongoClient } from "mongodb";

const options = {};
let clientPromise: Promise<MongoClient> | undefined;

function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error('Invalid/Missing environment variable: "DATABASE_URL"');
  }

  if (process.env.NODE_ENV === "development") {
    const globalWithMongo = globalThis as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._mongoClientPromise) {
      globalWithMongo._mongoClientPromise = new MongoClient(uri, options).connect();
    }
    return globalWithMongo._mongoClientPromise;
  }

  clientPromise ??= new MongoClient(uri, options).connect();
  return clientPromise;
}

/** Reusable helper to get a MongoDB collection with a configured database name. */
export async function getCollection<T extends import("mongodb").Document>(collectionName: string) {
  const client = await getClientPromise();
  const dbName = process.env.MONGODB_DB;
  if (!dbName) {
    throw new Error('Invalid/Missing environment variable: "MONGODB_DB"');
  }

  return client.db(dbName).collection<T>(collectionName);
}
