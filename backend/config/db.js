const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "elitecare_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

// Quick sanity check on boot
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log(`✅ MySQL connected -> ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`);
  } catch (err) {
    console.error("❌ MySQL connection failed:", err.message);
    console.error("   Check backend/.env DB_* values and that MySQL is running.");
  }
}

module.exports = { pool, testConnection };
