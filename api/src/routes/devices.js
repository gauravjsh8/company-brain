const express = require("express");
const db = require("../db");
const { dateFromQuery, agreementStatus } = require("../dates");

const router = express.Router();

router.get("/", async (req, res) => {
  const q = `%${req.query.q || ""}%`;
  const [rows] = await db.query(
    `SELECT l.*, c.organisation_name
     FROM laptops l JOIN customers c ON c.customer_id = l.customer_id
     WHERE l.device_id LIKE ? OR l.serial_number LIKE ? OR l.model LIKE ?
     ORDER BY l.device_id`,
    [q, q, q],
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const id = req.params.id;
  const [laptops] = await db.query(
    "SELECT * FROM laptops WHERE device_id = ?",
    [id],
  );
  if (laptops.length === 0) {
    return res.status(404).json({ error: `Device ${id} not found` });
  }
  const laptop = laptops[0];
  const date = dateFromQuery(req);

  const [customers] = await db.query(
    "SELECT * FROM customers WHERE customer_id = ?",
    [laptop.customer_id],
  );
  const [tickets] = await db.query(
    "SELECT * FROM tickets WHERE device_id = ? ORDER BY opened_at DESC",
    [id],
  );
  const [agreements] = await db.query(
    `SELECT agreement_id, title, support_plan, valid_from, valid_until, pdf_filename
     FROM agreements WHERE customer_id = ? AND ? BETWEEN valid_from AND valid_until`,
    [laptop.customer_id, date],
  );

  res.json({
    ...laptop,
    date,
    customer: customers[0],
    current_agreement: agreements[0]
      ? {
          ...agreements[0],
          status: agreementStatus(agreements[0], date),
          pdf_url: `/api/agreements/${agreements[0].agreement_id}/pdf`,
        }
      : null,
    tickets,
  });
});

module.exports = router;
