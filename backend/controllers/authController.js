const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { signToken } = require("../utils/token");

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { fullName, email, password, role, phone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "fullName, email and password are required." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const allowedRoles = ["patient", "doctor", "admin"];
    const finalRole = allowedRoles.includes(role) ? role : "patient";

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (existing.length) {
      return res.status(409).json({ error: "This email address is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?,?,?,?,?)",
      [fullName.trim(), email.toLowerCase().trim(), passwordHash, phone || null, finalRole]
    );

    // Create the matching profile row so dashboards have somewhere to write data
    if (finalRole === "patient") {
      await pool.query("INSERT INTO patient_profiles (user_id) VALUES (?)", [result.insertId]);
    } else if (finalRole === "doctor") {
      await pool.query(
        "INSERT INTO doctor_profiles (user_id, specialization) VALUES (?, 'General Practitioner')",
        [result.insertId]
      );
    }

    const user = { id: result.insertId, email: email.toLowerCase().trim(), role: finalRole, full_name: fullName.trim() };
    const token = signToken(user);

    res.status(201).json({
      message: "Registration successful.",
      token,
      user: { id: user.id, name: user.full_name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (!rows.length) {
      return res.status(401).json({ error: "This email is not registered in our records." });
    }

    const user = rows[0];
    if (user.status !== "active") {
      return res.status(403).json({ error: "This account has been suspended. Contact support." });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    const token = signToken(user);
    res.json({
      message: `Successfully signed in. Welcome back, ${user.full_name}.`,
      token,
      user: { id: user.id, name: user.full_name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT id, full_name, email, phone, role, status, created_at FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: "User not found." });
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me };
