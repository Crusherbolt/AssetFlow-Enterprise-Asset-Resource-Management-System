import fs from "node:fs/promises";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  await client.query(await fs.readFile("db/schema.sql", "utf8"));
  await client.query(await fs.readFile("db/seed.sql", "utf8"));
  console.log("AssetFlow database is ready.");
} catch (error) {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
