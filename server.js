require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Database = require("better-sqlite3");
const path = require("path");

if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
  console.error("Set ADMIN_PASSWORD and SESSION_SECRET in your .env file.");
  process.exit(1);
}

const app = express();
const db = new Database(path.join(__dirname, "data.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    sender_name TEXT,
    identified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(helmet());
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(session({
  name: "askme.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 2 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

const submitLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false });

function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.status(401).json({ error: "Please log in." });
  next();
}

app.post("/api/messages", submitLimiter, (req, res) => {
  const message = String(req.body.message || "").trim();
  const identify = req.body.identify === true || req.body.identify === "true";
  const senderName = String(req.body.senderName || "").trim();

  if (!message || message.length > 1000) {
    return res.status(400).json({ error: "Message must be between 1 and 1000 characters." });
  }
  if (identify && (!senderName || senderName.length > 60)) {
    return res.status(400).json({ error: "Enter a name or username (up to 60 characters)." });
  }

  db.prepare("INSERT INTO messages (message, sender_name, identified) VALUES (?, ?, ?)")
    .run(message, identify ? senderName : null, identify ? 1 : 0);
  res.json({ ok: true });
});

app.post("/api/login", loginLimiter, (req, res) => {
  const password = String(req.body.password || "");
  if (password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: "Incorrect password." });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not start session." });
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});

app.post("/api/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/messages", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT id, message, sender_name, identified, created_at FROM messages ORDER BY id DESC").all();
  res.json(rows);
});

app.delete("/api/admin/messages/:id", requireAdmin, (req, res) => {
  const result = db.prepare("DELETE FROM messages WHERE id = ?").run(Number(req.params.id));
  if (!result.changes) return res.status(404).json({ error: "Message not found." });
  res.json({ ok: true });
});

app.get("/api/admin/status", (req, res) => res.json({ loggedIn: !!req.session.isAdmin }));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Ask Me site running at http://localhost:${port}`));
