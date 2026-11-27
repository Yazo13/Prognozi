// აწარმოებს drizzle/ საქაღალდის SQL მიგრაციებს. გამოიყენება Docker-ის გაშვებისას.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  await pool.query("insert into settings (id) values (1) on conflict (id) do nothing");
  console.log("✓ migrations applied");
} finally {
  await pool.end();
}
