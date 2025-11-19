import { useEffect, useMemo, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import Navbar from "./components/Navbar.jsx";
import Settings from "./components/Settings.jsx";
import { load, save } from "./components/storage.js";
import AddChildPage from "./pages/AddChildPage.jsx";
import AddDataPage from "./pages/AddDataPage.jsx";
import ChartsPage from "./pages/ChartsPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";

const KEY = "Rewardastic_v1";
const DEFAULT_CATEGORIES = ["Academics", "Home Activities", "Art", "Other"];

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_MS = 30 * 1000; // 30 seconds lock after too many attempts

// Helper for unique IDs
function makeId() {
  const g = typeof globalThis !== "undefined" ? globalThis : window;
  const c = g && g.crypto;
  if (c && c.randomUUID) return c.randomUUID();
  return String(Date.now() + Math.random());
}

// Hash PIN before storing (uses Web Crypto if available)
async function hashPin(pin) {
  const text = String(pin ?? "");
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const enc = new TextEncoder();
    const data = enc.encode(text);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback (not cryptographically strong, but better than plain text)
  try {
    return btoa(text);
  } catch {
    return text;
  }
}

export default function App() {
  const [tab, setTab] = useState("addchild");

  // Persisted app state
  const [state, setState] = useState(() => {
    const base = load(KEY, { children: [], entries: [] }) || {};
    return {
      children: base.children || [],
      entries: base.entries || [],
      categories:
        base.categories && base.categories.length > 0
          ? base.categories
          : DEFAULT_CATEGORIES,
      pinHash: base.pinHash || null,
    };
  });

  useEffect(() => {
    save(KEY, state);
  }, [state]);

  const childTotals = useMemo(() => {
    const t = Object.fromEntries(state.children.map((c) => [c.id, 0]));
    for (const e of state.entries) {
      if (t[e.childId] != null) {
        t[e.childId] += Number(e.points) || 0;
      }
    }
    return t;
  }, [state.children, state.entries]);

  const overallTotal = useMemo(
    () => Object.values(childTotals).reduce((s, v) => s + v, 0),
    [childTotals]
  );

  // === PIN dialog state (NOT persisted) ===
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinLabel, setPinLabel] = useState("");
  const [pinShake, setPinShake] = useState(false);

  const [pinAttempts, setPinAttempts] = useState(0);
  const [pinLockedUntil, setPinLockedUntil] = useState(null); // timestamp

  const [showForgotPanel, setShowForgotPanel] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const pendingActionRef = useRef(null);
  const pinEnabled = !!state.pinHash;

  // Ask for PIN before running a protected action
  function requirePin(label, action) {
    if (!state.pinHash) {
      // No PIN set → run immediately
      action();
      return;
    }

    pendingActionRef.current = action;
    setPinLabel(label);
    setPinInput("");
    setPinError("");
    setPinShake(false);
    setShowForgotPanel(false);
    setDeleteConfirmText("");
    setPinDialogOpen(true);
  }

  function cancelPinDialog() {
    setPinDialogOpen(false);
    setPinInput("");
    setPinError("");
    setPinShake(false);
    setPinAttempts(0);
    setPinLockedUntil(null);
    pendingActionRef.current = null;

    // Reset forgotten PIN UI
    setShowForgotPanel(false);
    setDeleteConfirmText("");
  }

  async function confirmPinDialog(e) {
    if (e && e.preventDefault) e.preventDefault();
    const action = pendingActionRef.current;
    if (!action) {
      cancelPinDialog();
      return;
    }

    const now = Date.now();
    if (pinLockedUntil && now < pinLockedUntil) {
      const secondsLeft = Math.ceil((pinLockedUntil - now) / 1000);
      setPinError(`Too many attempts. Try again in ${secondsLeft}s.`);
      return;
    }

    const enteredHash = await hashPin(pinInput);
    if (enteredHash !== state.pinHash) {
      // Wrong PIN
      setPinShake(true);
      setTimeout(() => setPinShake(false), 350);

      setPinAttempts((prev) => {
        const next = prev + 1;
        if (next >= MAX_PIN_ATTEMPTS) {
          const until = Date.now() + PIN_LOCK_MS;
          setPinLockedUntil(until);
          setPinError("Too many incorrect attempts. Please wait 30 seconds.");
          return 0;
        } else {
          setPinError("Incorrect PIN. Please try again.");
          return next;
        }
      });

      return;
    }

    // Correct PIN
    setPinAttempts(0);
    setPinLockedUntil(null);
    const toRun = pendingActionRef.current;
    cancelPinDialog();
    if (toRun) {
      toRun();
    }
  }

  // Numeric keypad handler
  function handleKeypadPress(symbol) {
    if (symbol === "C") {
      setPinInput("");
    } else if (symbol === "←") {
      setPinInput((p) => p.slice(0, -1));
    } else {
      setPinInput((p) => (p.length >= 8 ? p : p + String(symbol)));
    }
  }

  // === Child operations (protected) ===
  function handleAddChild(name, desc = "", photo = null) {
    requirePin("Add or edit child profiles", () => {
      const nm = (name || "").trim();
      if (!nm) return;

      const id = makeId();
      setState((s) => ({
        ...s,
        children: [
          ...s.children,
          {
            id,
            name: nm,
            desc: (desc || "").trim(),
            photo: photo || null,
          },
        ],
      }));
    });
  }

  function handleUpdateChild(id, patch) {
    requirePin("Add or edit child profiles", () => {
      setState((s) => ({
        ...s,
        children: s.children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    });
  }

  function handleRemoveChild(id) {
    requirePin("Remove child profile", () => {
      setState((s) => ({
        ...s,
        children: s.children.filter((c) => c.id !== id),
        entries: s.entries.filter((e) => e.childId !== id),
      }));
    });
  }

  // === Category operations (not PIN-protected) ===
  function addCategory(name) {
    const trimmed = (name || "").trim();
    if (!trimmed) return;
    setState((s) => {
      const current =
        s.categories && s.categories.length ? s.categories : DEFAULT_CATEGORIES;
      if (current.includes(trimmed)) return s;
      return {
        ...s,
        categories: [...current, trimmed],
      };
    });
  }

  // === Entry operations (protected) ===
  function handleAddEntry({
    childId,
    date,
    reason,
    points,
    category,
    recorder,
  }) {
    requirePin("Add or edit rewards / penalties", () => {
      if (!childId || !date || points == null) return;

      const id = makeId();
      const cat = category && category.trim() ? category.trim() : "Other";
      const rec = recorder && recorder.trim() ? recorder.trim() : "";

      setState((s) => ({
        ...s,
        entries: [
          ...s.entries,
          {
            id,
            childId,
            date,
            reason: (reason || "").trim(),
            points: Number(points) || 0,
            category: cat,
            recorder: rec,
          },
        ],
      }));
    });
  }

  function handleUpdateEntry(id, patch) {
    requirePin("Add or edit rewards / penalties", () => {
      setState((s) => ({
        ...s,
        entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
    });
  }

  function handleDeleteEntry(id) {
    requirePin("Delete reward / penalty entry", () => {
      setState((s) => ({
        ...s,
        entries: s.entries.filter((e) => e.id !== id),
      }));
    });
  }

  // === Reset all data (protected, also clears PIN) ===
  function resetEverythingAndPin() {
    setState({
      children: [],
      entries: [],
      categories: DEFAULT_CATEGORIES,
      pinHash: null,
    });
  }

  // === PIN management for Settings page ===

  async function handleSetInitialPin(newPin) {
    const hash = await hashPin(newPin);
    setState((s) => ({
      ...s,
      pinHash: hash,
    }));
  }

  async function handleChangePin(currentPin, newPin) {
    if (!state.pinHash) {
      return { ok: false, error: "No PIN is set yet." };
    }
    const currentHash = await hashPin(currentPin);
    if (currentHash !== state.pinHash) {
      return { ok: false, error: "Current PIN is incorrect." };
    }
    const newHash = await hashPin(newPin);
    setState((s) => ({
      ...s,
      pinHash: newHash,
    }));
    return { ok: true };
  }

  async function handleRemovePin(currentPin) {
    if (!state.pinHash) {
      return { ok: false, error: "No PIN is set yet." };
    }
    const currentHash = await hashPin(currentPin);
    if (currentHash !== state.pinHash) {
      return { ok: false, error: "Current PIN is incorrect." };
    }
    setState((s) => ({
      ...s,
      pinHash: null,
    }));
    return { ok: true };
  }

  return (
    <div className="container">
      <Header totalPoints={overallTotal} />

      {tab === "addchild" && (
        <AddChildPage
          children={state.children}
          childTotals={childTotals}
          onAddChild={handleAddChild}
          onRemoveChild={handleRemoveChild}
          onUpdateChild={handleUpdateChild}
        />
      )}

      {tab === "adddata" && (
        <AddDataPage
          children={state.children}
          entries={state.entries}
          categories={state.categories}
          onAddEntry={handleAddEntry}
          onUpdateEntry={handleUpdateEntry}
          onDeleteEntry={handleDeleteEntry}
          onAddCategory={addCategory}
        />
      )}

      {tab === "charts" && (
        <ChartsPage
          children={state.children}
          entries={state.entries}
          categories={state.categories}
        />
      )}

      {tab === "settings" && (
        <Settings
          onReset={() =>
            requirePin(
              "Reset all children, rewards and PIN",
              resetEverythingAndPin
            )
          }
          pinEnabled={pinEnabled}
          onSetInitialPin={handleSetInitialPin}
          onChangePin={handleChangePin}
          onRemovePin={handleRemovePin}
        />
      )}

      {tab === "about" && <AboutPage />}

      <div className="footer-space" />
      <Navbar tab={tab} setTab={setTab} />

      {pinDialogOpen && (
        <div className="pin-overlay">
          <div className={"pin-modal" + (pinShake ? " pin-shake" : "")}>
            <h4 style={{ margin: "0 0 8px", textAlign: "center" }}>
              Enter parental PIN
            </h4>
            {pinLabel && (
              <p
                className="small"
                style={{ margin: "0 0 8px", textAlign: "center" }}
              >
                {pinLabel}
              </p>
            )}
            <form onSubmit={confirmPinDialog}>
              <input
                className="input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                placeholder="PIN"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                style={{ marginBottom: 8 }}
              />

              {/* Forgot PIN toggle */}
              <div style={{ textAlign: "center", marginBottom: 6 }}>
                <button
                  type="button"
                  className="small"
                  style={{
                    background: "none",
                    border: "none",
                    color: "#4fc3f7",
                    textDecoration: "underline",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                  onClick={() => setShowForgotPanel((s) => !s)}
                >
                  Forgot PIN?
                </button>
              </div>

              {/* Numeric keypad */}
              <div className="pin-keypad">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, "←", 0, "C"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="pin-key"
                    onClick={() => handleKeypadPress(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>

              {/* Forgot PIN panel */}
              {showForgotPanel && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px",
                    background: "rgba(255,0,0,0.08)",
                    border: "1px solid rgba(255,0,0,0.25)",
                    borderRadius: "10px",
                  }}
                >
                  <p
                    className="small"
                    style={{ marginBottom: 8, color: "#ff6b6b" }}
                  >
                    If you forgot your PIN, you can erase all children, rewards,
                    categories, and the PIN. This action cannot be undone.
                    <br />
                    <br />
                    Type <strong>DELETE</strong> to confirm:
                  </p>

                  <input
                    className="input"
                    placeholder="Type DELETE"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    style={{ marginBottom: 8 }}
                  />

                  <button
                    type="button"
                    className="btn danger"
                    disabled={
                      deleteConfirmText.trim().toUpperCase() !== "DELETE"
                    }
                    onClick={() => {
                      if (deleteConfirmText.trim().toUpperCase() === "DELETE") {
                        resetEverythingAndPin();
                        cancelPinDialog();
                      }
                    }}
                  >
                    Erase All Data
                  </button>
                </div>
              )}

              {pinError && (
                <div
                  className="small"
                  style={{ color: "#ff6b6b", marginTop: 8 }}
                >
                  {pinError}
                </div>
              )}
              <div
                className="row"
                style={{ justifyContent: "flex-end", marginTop: 10 }}
              >
                <button
                  type="button"
                  className="btn secondary"
                  onClick={cancelPinDialog}
                >
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
