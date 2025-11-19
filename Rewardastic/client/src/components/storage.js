// frontend/src/components/storage.js

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

/**
 * Load app state from backend.
 * Fallback: use localStorage if backend not reachable.
 */
export async function load(key, defaultValue) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/state`);
    if (!res.ok) throw new Error("Bad response");
    const data = await res.json();
    // if backend has no state yet, return default
    if (!data || Object.keys(data).length === 0) {
      return defaultValue;
    }
    return data;
  } catch (err) {
    console.error(
      "Failed to load from backend, falling back to localStorage:",
      err
    );
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : defaultValue;
    } catch {
      return defaultValue;
    }
  }
}

/**
 * Save app state to backend.
 * Also mirrors it to localStorage as backup.
 */
export async function save(key, value) {
  // Mirror to localStorage
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("Failed to save to localStorage:", err);
  }

  // Save to backend
  try {
    await fetch(`${API_BASE_URL}/api/state`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
  } catch (err) {
    console.error("Failed to save to backend:", err);
  }
}
