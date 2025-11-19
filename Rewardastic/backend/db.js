// backend/db.js
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export async function getAppState() {
  const [rows] = await pool.query("SELECT data FROM app_state WHERE id = 1");
  if (!rows.length || !rows[0].data) {
    // default empty state if nothing in DB yet
    return {
      children: [],
      history: [],
      settings: {},
    };
  }
  return rows[0].data; // mysql2 with JSON column returns JS object
}

export async function saveAppState(state) {
  const [result] = await pool.query(
    `
    INSERT INTO app_state (id, data)
    VALUES (1, ?)
    ON DUPLICATE KEY UPDATE data = VALUES(data)
    `,
    [JSON.stringify(state)]
  );
  return result;
}
