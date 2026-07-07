import { copyFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..");

const envFiles = [
  ["frontend/.env.example", "frontend/.env"],
  ["backend/.env.example", "backend/.env"],
];

for (const [examplePath, targetPath] of envFiles) {
  const example = join(repoRoot, examplePath);
  const target = join(repoRoot, targetPath);

  if (existsSync(target)) {
    console.log(`${targetPath} already exists`);
    continue;
  }

  copyFileSync(example, target);
  console.log(`created ${targetPath}`);
}

console.log("Edit backend/.env and replace the placeholder MONGODB_URI, JWT_SECRET, and ADMIN_PASSWORD values before starting the API.");
