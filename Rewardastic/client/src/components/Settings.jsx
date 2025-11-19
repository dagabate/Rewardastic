import { useState } from "react";

export default function Settings({
  onReset,
  pinEnabled,
  onSetInitialPin,
  onChangePin,
  onRemovePin,
}) {
  const [newPin1, setNewPin1] = useState("");
  const [newPin2, setNewPin2] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [removePinInput, setRemovePinInput] = useState("");

  const [resetConfirmText, setResetConfirmText] = useState("");
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function clearMessages() {
    setStatus("");
    setError("");
  }

  async function handleSetPin() {
    clearMessages();
    if (!newPin1 || newPin1.length < 4)
      return setError("PIN must be at least 4 digits.");
    if (newPin1 !== newPin2) return setError("PINs do not match.");

    await onSetInitialPin(newPin1);
    setStatus("PIN set.");
    setNewPin1("");
    setNewPin2("");
  }

  async function handleChangePinClick() {
    clearMessages();
    if (!currentPin || !newPin1 || !newPin2)
      return setError("Fill all fields.");
    if (newPin1.length < 4) return setError("New PIN too short.");
    if (newPin1 !== newPin2) return setError("PINs do not match.");

    const res = await onChangePin(currentPin, newPin1);
    if (!res.ok) return setError(res.error);
    setStatus("PIN updated.");
    setCurrentPin("");
    setNewPin1("");
    setNewPin2("");
  }

  async function handleRemovePinClick() {
    clearMessages();
    if (!removePinInput) return setError("Enter current PIN.");

    const res = await onRemovePin(removePinInput);
    if (!res.ok) return setError(res.error);

    setStatus("PIN removed.");
    setRemovePinInput("");
  }

  const canReset = resetConfirmText.trim().toUpperCase() === "DELETE";

  function handleResetClick() {
    if (!showResetConfirm) {
      setShowResetConfirm(true);
      return;
    }

    if (canReset) {
      onReset();
      setResetConfirmText("");
      setShowResetConfirm(false);
    }
  }

  return (
    <div className="card">
      {/* -------------------- PIN SECTION -------------------- */}
      <h3 style={{ margin: "0 0 14px" }}>Parental PIN</h3>

      {!pinEnabled && (
        <>
          <p className="small" style={{ marginBottom: 10 }}>
            Add a PIN to protect editing actions.
          </p>

          <div className="small" style={{ marginBottom: 4 }}>
            Create PIN
          </div>
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="New PIN"
            value={newPin1}
            onChange={(e) => setNewPin1(e.target.value)}
            style={{ marginBottom: 6 }}
          />
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="Confirm PIN"
            value={newPin2}
            onChange={(e) => setNewPin2(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <button className="btn primary" onClick={handleSetPin}>
            Set PIN
          </button>
        </>
      )}

      {pinEnabled && (
        <>
          <p className="small" style={{ marginBottom: 10 }}>
            PIN is enabled.
          </p>

          <div className="small" style={{ marginBottom: 4 }}>
            Change PIN
          </div>
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="Current PIN"
            value={currentPin}
            onChange={(e) => setCurrentPin(e.target.value)}
            style={{ marginBottom: 6 }}
          />
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="New PIN"
            value={newPin1}
            onChange={(e) => setNewPin1(e.target.value)}
            style={{ marginBottom: 6 }}
          />
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="Confirm new PIN"
            value={newPin2}
            onChange={(e) => setNewPin2(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <button className="btn secondary" onClick={handleChangePinClick}>
            Update PIN
          </button>

          <div className="small" style={{ margin: "18px 0 4px" }}>
            Remove PIN
          </div>
          <input
            className="input"
            type="password"
            inputMode="numeric"
            placeholder="Current PIN"
            value={removePinInput}
            onChange={(e) => setRemovePinInput(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <button className="btn danger" onClick={handleRemovePinClick}>
            Remove PIN
          </button>
        </>
      )}

      {(status || error) && (
        <div style={{ marginTop: 10 }}>
          {status && (
            <div className="small" style={{ color: "#4fc3f7" }}>
              {status}
            </div>
          )}
          {error && (
            <div className="small" style={{ color: "#ff6b6b" }}>
              {error}
            </div>
          )}
        </div>
      )}

      {/* -------------------- RESET SECTION -------------------- */}
      <hr style={{ margin: "22px 0", opacity: 0.1 }} />

      <h3 style={{ margin: "0 0 10px" }}>Reset app</h3>

      <p className="small" style={{ marginBottom: 12 }}>
        Clear children, rewards, categories, and PIN.
      </p>

      {showResetConfirm && (
        <>
          <p className="small" style={{ marginBottom: 6 }}>
            Type <strong>DELETE</strong> to confirm.
          </p>

          <input
            className="input"
            placeholder="Type DELETE"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            style={{ marginBottom: 8 }}
          />
        </>
      )}

      <button
        className="btn danger"
        disabled={showResetConfirm && !canReset}
        onClick={handleResetClick}
      >
        Reset children, rewards &amp; PIN
      </button>

      <p className="small" style={{ marginTop: 12, opacity: 0.7 }}>
        Data stays on this device only.
      </p>
    </div>
  );
}
