const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/:id", async (req, res) => {
  const [rows] = await db.query(
    `SELECT t.*, c.organisation_name, l.manufacturer, l.model
     FROM tickets t
     JOIN customers c ON c.customer_id = t.customer_id
     LEFT JOIN laptops l ON l.device_id = t.device_id
     WHERE t.ticket_id = ?`,
    [req.params.id],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: `Ticket ${req.params.id} not found` });
  }
  res.json(rows[0]);
});

module.exports = router;
