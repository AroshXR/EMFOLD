import "dotenv/config";
import { createApp } from "./app.js";
import { setupDatabase } from "./schema.js";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);

async function start() {
  if (process.env.AUTO_MIGRATE === "true") {
    await setupDatabase();
  }

  const app = createApp();

  app.listen(port, () => {
    console.log(`API server running at http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("API failed to start:", error);
  process.exit(1);
});
