// backend/server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { getAppState, saveAppState } from "./db.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

// Middlewares
app.use(cors());
app.use(express.json());

// Simple health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "Rewardastic backend" });
});

// Get full app state
app.get("/api/state", async (req, res) => {
  try {
    const state = await getAppState();
    res.json(state);
  } catch (err) {
    console.error("Error getting state:", err);
    res.status(500).json({ error: "Failed to load state" });
  }
});

// Save full app state
app.post("/api/state", async (req, res) => {
  try {
    const newState = req.body;
    await saveAppState(newState);
    res.json({ ok: true });
  } catch (err) {
    console.error("Error saving state:", err);
    res.status(500).json({ error: "Failed to save state" });
  }
});

app.listen(port, () => {
  console.log(`Rewardastic backend listening on port ${port}`);
});
