require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function main() {
  const sql = fs.readFileSync(
    path.join(__dirname, "../../database/schema.sql"),
    "utf8",
  );
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });
  await db.query(sql);
  await db.end();
  console.log("Tables created.");
}

main().catch((err) => {
  console.error("Schema failed:", err.message);
  process.exit(1);
});
