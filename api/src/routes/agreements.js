const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/:id/pdf", async (req, res) => {
  const [rows] = await db.query(
    "SELECT pdf_filename, pdf_data FROM agreements WHERE agreement_id = ?",
    [req.params.id],
  );
  if (rows.length === 0) {
    return res
      .status(404)
      .json({ error: `Agreement ${req.params.id} not found` });
  }
  res.setHeader("Content-Type", "application/pdf");
  // "inline" = open in the browser / viewer instead of downloading
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${rows[0].pdf_filename}"`,
  );
  res.send(rows[0].pdf_data);
});

module.exports = router;
