const express = require("express");
const db = require("../db");
const { dateFromQuery } = require("../dates");

const router = express.Router();

router.get("/", async (req, res) => {
  const q = `%${req.query.q || ""}%`;
  const onlyPublished = req.query.status !== "all";
  const [rows] = await db.query(
    `SELECT guide_id, version, title, status, effective_from, effective_until
     FROM guides
     WHERE (title LIKE ? OR content_md LIKE ?)
     ${onlyPublished ? "AND status = 'published'" : ""}
     ORDER BY (title LIKE ?) DESC, title, version DESC`,
    [q, q, q],
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const id = req.params.id;
  let rows;

  if (req.query.version) {
    [rows] = await db.query(
      "SELECT * FROM guides WHERE guide_id = ? AND version = ?",
      [id, req.query.version],
    );
  } else if (req.query.date) {
    const date = dateFromQuery(req);
    [rows] = await db.query(
      `SELECT * FROM guides
       WHERE guide_id = ? AND status <> 'draft'
         AND effective_from <= ?
         AND (effective_until IS NULL OR effective_until >= ?)
       ORDER BY effective_from DESC LIMIT 1`,
      [id, date, date],
    );
  } else {
    [rows] = await db.query(
      `SELECT * FROM guides WHERE guide_id = ? AND status = 'published'
       ORDER BY effective_from DESC LIMIT 1`,
      [id],
    );
  }

  if (rows.length === 0) {
    return res.status(404).json({ error: `Guide ${id} not found` });
  }
  res.json(rows[0]);
});

router.get("/:id/versions", async (req, res) => {
  const [rows] = await db.query(
    `SELECT guide_id, version, title, status, effective_from, effective_until
     FROM guides WHERE guide_id = ? ORDER BY version DESC`,
    [req.params.id],
  );
  res.json(rows);
});

module.exports = router;
