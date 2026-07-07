import { checkDatabase, hasDatabaseConfig } from "../db.js";

export async function getHealth(_req, res) {
  if (!hasDatabaseConfig()) {
    return res.status(503).json({
      status: "error",
      database: "not_configured",
      message: "Add MONGODB_URI to backend/.env before using database-backed routes.",
    });
  }

  const databaseVersion = await checkDatabase();

  return res.json({
    status: "ok",
    database: "connected",
    databaseVersion,
  });
}
