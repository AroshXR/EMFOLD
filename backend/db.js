import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const PLACEHOLDER_MONGODB_URI_PARTS = [
  "<db_username>",
  "<db_password>",
  "USER:PASSWORD",
  "USERNAME:PASSWORD",
  "replace-with",
];

export class DatabaseConfigurationError extends Error {
  constructor() {
    super(
      [
        "MONGODB_URI is required before using the API database.",
        "Add your MongoDB Atlas connection string to backend/.env.",
        "Example: MONGODB_URI=mongodb+srv://USER:PASSWORD@emfold.lzmzlgr.mongodb.net/emfold",
      ].join(" "),
    );
    this.name = "DatabaseConfigurationError";
    this.statusCode = 503;
  }
}

function isPlaceholderMongoUri(uri) {
  return PLACEHOLDER_MONGODB_URI_PARTS.some((part) => uri.includes(part));
}

function getMongoConfig() {
  const { MONGODB_URI, MONGODB_DB_NAME = "emfold" } = process.env;

  if (!MONGODB_URI || isPlaceholderMongoUri(MONGODB_URI)) {
    throw new DatabaseConfigurationError();
  }

  return {
    uri: MONGODB_URI,
    dbName: MONGODB_DB_NAME,
  };
}

export function hasDatabaseConfig() {
  const { MONGODB_URI } = process.env;

  return Boolean(MONGODB_URI && !isPlaceholderMongoUri(MONGODB_URI));
}

let client;
let database;

export async function connectDatabase() {
  if (!database) {
    const { uri, dbName } = getMongoConfig();
    client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    await client.connect();
    database = client.db(dbName);
  }

  return database;
}

export async function getCollection(name) {
  const db = await connectDatabase();
  return db.collection(name);
}

export async function collections() {
  const db = await connectDatabase();

  return {
    users: db.collection("users"),
    products: db.collection("products"),
    cartItems: db.collection("cartItems"),
    orders: db.collection("orders"),
    payments: db.collection("payments"),
    settings: db.collection("settings"),
    inquiries: db.collection("inquiries"),
  };
}

export async function withDatabaseTransaction(operation) {
  await connectDatabase();
  const session = client.startSession();

  try {
    return await session.withTransaction(() => operation(session));
  } finally {
    await session.endSession();
  }
}

export async function checkDatabase() {
  const db = await connectDatabase();
  const result = await db.admin().serverStatus();
  return result.version;
}

export function toObjectId(value) {
  if (!ObjectId.isValid(String(value))) {
    return null;
  }

  return new ObjectId(String(value));
}

export function idString(value) {
  return value?._id ? String(value._id) : String(value);
}

