const express = require("express");
const db = require("../db");
const { dateFromQuery, agreementStatus } = require("../dates");

const router = express.Router();

router.get("/", async (req, res) => {
  const q = `%${req.query.q || ""}%`;
  const [rows] = await db.query(
    `SELECT * FROM customers
     WHERE customer_id LIKE ? OR organisation_name LIKE ?
     ORDER BY organisation_name`,
    [q, q],
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const id = req.params.id;
  const [customers] = await db.query(
    "SELECT * FROM customers WHERE customer_id = ?",
    [id],
  );
  if (customers.length === 0) {
    return res.status(404).json({ error: `Customer ${id} not found` });
  }

  const date = dateFromQuery(req);
  const [laptops] = await db.query(
    "SELECT * FROM laptops WHERE customer_id = ? ORDER BY device_id",
    [id],
  );
  const [agreements] = await db.query(
    `SELECT agreement_id, customer_id, title, support_plan, valid_from, valid_until, pdf_filename
     FROM agreements WHERE customer_id = ? ORDER BY valid_from DESC`,
    [id],
  );
  const [tickets] = await db.query(
    "SELECT * FROM tickets WHERE customer_id = ? ORDER BY opened_at DESC",
    [id],
  );

  res.json({
    ...customers[0],
    date,
    laptops,
    agreements: agreements.map((a) => ({
      ...a,
      status: agreementStatus(a, date),
      pdf_url: `/api/agreements/${a.agreement_id}/pdf`,
    })),
    tickets,
  });
});

module.exports = router;
