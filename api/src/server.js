// Company Brain backend API (runs in container 14)
require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", async (req, res) => {
  await db.query("SELECT 1");
  res.json({ status: "ok", database: "ok" });
});

app.use("/api/customers", require("./routes/customers"));
app.use("/api/devices", require("./routes/devices"));
app.use("/api/tickets", require("./routes/tickets"));
app.use("/api/agreements", require("./routes/agreements"));
app.use("/api/guides", require("./routes/guides"));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: "Server error" });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () =>
  console.log(`Company Brain API listening on port ${port}`),
);
