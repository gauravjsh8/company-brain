// Imports the sample data (CSV, JSON, PDF, Markdown) into MariaDB.
// Run from the api folder:  node scripts/import.js ../sample-data
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");
const matter = require("gray-matter");
const mysql = require("mysql2/promise");

const dataDir = path.resolve(process.argv[2] || "../sample-data");

function readCsv(file) {
  return parse(fs.readFileSync(path.join(dataDir, file), "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
}

// Dates in front matter come back as JS Dates -> 'YYYY-MM-DD'
function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: "Z",
  });

  // Empty the tables (children first because of foreign keys)
  for (const t of ["tickets", "agreements", "laptops", "guides", "customers"]) {
    await db.query(`DELETE FROM ${t}`);
  }

  const customers = readCsv("data/customers.csv");
  for (const c of customers) {
    await db.execute("INSERT INTO customers VALUES (?, ?, ?, ?)", [
      c.customer_id,
      c.organisation_name,
      c.support_email,
      c.site,
    ]);
  }
  console.log(`Customers:  ${customers.length}`);

  const laptops = readCsv("data/laptops.csv");
  for (const l of laptops) {
    await db.execute("INSERT INTO laptops VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
      l.device_id,
      l.customer_id,
      l.manufacturer,
      l.model,
      l.serial_number,
      l.operating_system,
      l.site,
      l.status,
    ]);
  }
  console.log(`Laptops:    ${laptops.length}`);

  const tickets = JSON.parse(
    fs.readFileSync(path.join(dataDir, "data/support-tickets.json"), "utf8"),
  );
  for (const t of tickets) {
    await db.execute("INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
      t.ticket_id,
      t.customer_id,
      t.device_id,
      new Date(t.opened_at),
      t.title,
      t.description,
      t.status,
      t.resolution,
    ]);
  }
  console.log(`Tickets:    ${tickets.length}`);

  const agreements = readCsv("data/agreement-index.csv");
  for (const a of agreements) {
    const pdf = fs.readFileSync(path.join(dataDir, a.pdf_path));
    await db.execute("INSERT INTO agreements VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
      a.agreement_id,
      a.customer_id,
      a.title,
      a.support_plan,
      a.valid_from,
      a.valid_until,
      path.basename(a.pdf_path),
      pdf,
    ]);
  }
  console.log(`Agreements: ${agreements.length}`);

  const guideFiles = [];
  for (const folder of ["current", "drafts", "archive"]) {
    const dir = path.join(dataDir, "guides", folder);
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
      guideFiles.push(path.join(dir, f));
    }
  }

  const parsed = guideFiles.map((file) => ({
    file,
    ...matter(fs.readFileSync(file, "utf8")),
  }));
  const idByFile = {};
  for (const g of parsed) idByFile[path.basename(g.file)] = g.data.id;

  for (const g of parsed) {
    const content = g.content
      .trim()
      .replace(/\]\(([^)]+\.md)\)/g, (m, link) => {
        const id = idByFile[path.basename(link)];
        return id ? `](guide:${id})` : m;
      });
    await db.execute("INSERT INTO guides VALUES (?, ?, ?, ?, ?, ?, ?)", [
      g.data.id,
      String(g.data.version),
      g.data.title,
      g.data.status,
      toDate(g.data.effective_from),
      toDate(g.data.effective_until),
      content,
    ]);
  }
  console.log(`Guides:     ${parsed.length}`);

  await db.end();
  console.log("Import done.");
}

main().catch((err) => {
  console.error("Import failed:", err.message);
  process.exit(1);
});
