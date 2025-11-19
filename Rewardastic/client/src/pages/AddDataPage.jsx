import { useEffect, useMemo, useState } from "react";

const MIN_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 20;

function fmt(d) {
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return d;
  }
}

export default function AddDataPage({
  children,
  entries,
  categories,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onAddCategory,
}) {
  const firstId = children[0]?.id || "";

  // Collapsible form
  const [showForm, setShowForm] = useState(false);

  const [childId, setChildId] = useState(firstId);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");

  const [amount, setAmount] = useState("1");
  const [isPenalty, setIsPenalty] = useState(false);

  const [category, setCategory] = useState(
    (categories && categories[0]) || "Academics"
  );
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const [recorderInitials, setRecorderInitials] = useState("");

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ date: "", reason: "", points: 0 });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // For swipe detection
  const [touchStartX, setTouchStartX] = useState(null);

  // Current child info
  const currentChildId = childId || firstId;
  const currentChildIndex = Math.max(
    0,
    children.findIndex((c) => c.id === currentChildId)
  );
  const currentChildName = children[currentChildIndex]?.name || "Child";

  const filtered = useMemo(
    () =>
      entries
        .filter((e) => e.childId === currentChildId)
        .filter((e) => {
          const d = new Date(e.date);
          return d.getMonth() === month && d.getFullYear() === year;
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [entries, currentChildId, month, year]
  );

  useEffect(() => setPage(1), [currentChildId, month, year]);
  useEffect(() => setPage(1), [pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / (pageSize || 1)));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [filtered.length, page, totalPages]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleAddNewCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setCategory(trimmed);
    setNewCategoryName("");
    setShowNewCategory(false);
  }

  function resolveRecorder() {
    const trimmed = recorderInitials.trim();
    return trimmed || "";
  }

  function saveNew() {
    if (!currentChildId || !date) return;

    const base = Math.abs(Number(amount) || 0);
    if (!base) return;

    const points = isPenalty ? -base : base;
    const recorder = resolveRecorder();

    onAddEntry({
      childId: currentChildId,
      date,
      reason,
      points,
      category,
      recorder,
    });

    setReason("");
    setAmount("1");
    setIsPenalty(false);
    setRecorderInitials("");
  }

  function beginEdit(e) {
    setEditingId(e.id);
    setDraft({
      date: e.date,
      reason: e.reason,
      points: e.points,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft({ date: "", reason: "", points: 0 });
  }

  function saveEdit(id) {
    onUpdateEntry(id, {
      date: draft.date,
      reason: draft.reason,
      points: Number(draft.points) || 0,
    });
    cancelEdit();
  }

  // Swipe handlers
  function handleTouchStart(e) {
    if (e.touches && e.touches.length > 0) {
      setTouchStartX(e.touches[0].clientX);
    }
  }

  function handleTouchEnd(e) {
    if (touchStartX == null || children.length <= 1) return;

    if (!e.changedTouches || e.changedTouches.length === 0) return;

    const endX = e.changedTouches[0].clientX;
    const dx = endX - touchStartX;

    const SWIPE_THRESHOLD = 40; // px

    if (Math.abs(dx) < SWIPE_THRESHOLD) {
      setTouchStartX(null);
      return;
    }

    let newIndex = currentChildIndex;
    if (dx < 0) {
      // swipe left → next child
      newIndex = (currentChildIndex + 1) % children.length;
    } else {
      // swipe right → previous child
      newIndex = (currentChildIndex - 1 + children.length) % children.length;
    }

    setChildId(children[newIndex].id);
    setTouchStartX(null);
  }

  if (!children || children.length === 0) {
    return (
      <div className="card">
        <h3 style={{ margin: "0 0 10px", textAlign: "center" }}>Add Rewards</h3>
        <p className="medium">
          You don’t have any children added yet. Please go to{" "}
          <strong>"Add Child"</strong> to create a profile first.
        </p>
      </div>
    );
  }

  return (
    <div
      className="card"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top button to toggle the form */}
      <button
        className="btn primary"
        style={{ width: "100%", marginBottom: 12 }}
        onClick={() => setShowForm((s) => !s)}
      >
        {showForm
          ? "Hide add / adjust rewards form"
          : "Add or adjust rewards / penalties ($)"}
      </button>

      {/* Child dropdown + badge in display mode */}
      {!showForm && (
        <>
          <select
            className="input"
            value={currentChildId}
            onChange={(e) => setChildId(e.target.value)}
            style={{ width: "100%", marginBottom: 6 }}
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </>
      )}

      {/* Collapsible form */}
      {showForm && (
        <div style={{ marginBottom: 16 }}>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <select
              className="input"
              value={currentChildId}
              onChange={(e) => setChildId(e.target.value)}
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <input
              className="input"
              placeholder="Activity / reason (e.g. cleaned room)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Category + recorder row */}
          <div className="row" style={{ flexWrap: "wrap", marginTop: 8 }}>
            {/* Category selection */}
            <div style={{ flex: 1, minWidth: "200px" }}>
              <label
                className="small"
                style={{ display: "block", marginBottom: 4 }}
              >
                Category
              </label>
              <div className="row" style={{ gap: 8 }}>
                <select
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {(categories || []).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setShowNewCategory(true)}
                >
                  + New
                </button>
              </div>

              {showNewCategory && (
                <div style={{ marginTop: 6 }}>
                  <input
                    className="input"
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    style={{ marginBottom: 6 }}
                  />
                  <div className="row">
                    <button
                      type="button"
                      className="btn primary"
                      onClick={handleAddNewCategory}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => {
                        setShowNewCategory(false);
                        setNewCategoryName("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Recorder initials */}
            <div style={{ flex: 1, minWidth: "220px" }}>
              <label
                className="small"
                style={{ display: "block", marginBottom: 4 }}
              >
                Recorded by (initials, optional)
              </label>
              <input
                className="input"
                placeholder="e.g. DF, Mom, Nanny"
                value={recorderInitials}
                onChange={(e) => setRecorderInitials(e.target.value)}
              />
            </div>
          </div>

          {/* Amount + mode + save */}
          <div className="row" style={{ flexWrap: "wrap", marginTop: 8 }}>
            <input
              className="input"
              type="number"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ maxWidth: 120 }}
              placeholder="Amount"
            />

            <button
              className={isPenalty ? "btn danger" : "btn secondary"}
              onClick={() => setIsPenalty((p) => !p)}
            >
              {isPenalty ? "Penalty mode (−)" : "Reward mode (+)"}
            </button>

            <button className="btn primary" onClick={saveNew}>
              Save reward / penalty
            </button>
          </div>
        </div>
      )}

      {/* Month / Year / Entries per page all on the same row */}
      <div
        className="row"
        style={{
          marginTop: 4,
          display: "flex",
          gap: 8,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "nowrap",
        }}
      >
        {/* Month */}
        <select
          className="input"
          style={{ flex: 1 }}
          value={month}
          onChange={(e) => setMonth(parseInt(e.target.value))}
        >
          {Array.from({ length: 12 }, (_, m) => (
            <option key={m} value={m}>
              {new Date(2000, m, 1).toLocaleString(undefined, {
                month: "long",
              })}
            </option>
          ))}
        </select>

        {/* Year */}
        <select
          className="input"
          style={{ flex: 1 }}
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
        >
          {Array.from({ length: 7 }, (_, i) => year - 3 + i).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        {/* Page size (only when form is hidden) */}
        {!showForm && filtered.length > 0 && (
          <select
            className="input"
            style={{ flex: 1 }}
            value={pageSize}
            onChange={(e) => {
              const n = Number(e.target.value) || 10;
              const clamped = Math.min(
                MAX_PAGE_SIZE,
                Math.max(MIN_PAGE_SIZE, n)
              );
              setPageSize(clamped);
            }}
          >
            {[5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                Show {n} entries
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Entries list + pagination */}
      <div style={{ marginTop: 12 }}>
        {filtered.length === 0 && (
          <div className="small">
            No rewards or penalties for {currentChildName} in{" "}
            {new Date(2000, month, 1).toLocaleString(undefined, {
              month: "long",
            })}{" "}
            {year}.
          </div>
        )}

        {paginated.map((e) => {
          const isNegative = e.points < 0;
          const cat = e.category || "Other";
          const rec = (e.recorder || "").trim();

          return (
            <div key={e.id} className="child">
              {editingId === e.id ? (
                <div style={{ width: "100%" }}>
                  <div className="row" style={{ marginBottom: 8 }}>
                    <input
                      className="input"
                      type="date"
                      value={draft.date}
                      onChange={(ev) =>
                        setDraft({ ...draft, date: ev.target.value })
                      }
                    />
                    <input
                      className="input"
                      placeholder="Activity / reason"
                      value={draft.reason}
                      onChange={(ev) =>
                        setDraft({ ...draft, reason: ev.target.value })
                      }
                    />
                    <input
                      className="input"
                      type="number"
                      step="1"
                      value={draft.points}
                      onChange={(ev) =>
                        setDraft({ ...draft, points: ev.target.value })
                      }
                      style={{ maxWidth: 120 }}
                    />
                  </div>
                  <div className="row">
                    <button
                      className="btn primary"
                      onClick={() => saveEdit(e.id)}
                    >
                      Save
                    </button>
                    <button className="btn secondary" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="name" style={{ marginBottom: 4 }}>
                      {fmt(e.date)} —{" "}
                      {e.reason || (
                        <span className="small">(no description)</span>
                      )}
                    </div>
                    <div
                      className="small"
                      style={{
                        color: isNegative ? "#ff6b6b" : undefined,
                        fontWeight: isNegative ? "600" : undefined,
                      }}
                    >
                      {isNegative ? "Penalty: " : "Reward: "}$
                      {Math.abs(e.points)}
                    </div>
                    <div className="small" style={{ marginTop: 2 }}>
                      Category: <strong>{cat}</strong>
                      {rec && (
                        <>
                          {" "}
                          • By: <strong>{rec}</strong>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <button
                      className="btn secondary"
                      onClick={() => beginEdit(e)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn danger"
                      onClick={() => onDeleteEntry(e.id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}

        {filtered.length > pageSize && (
          <div
            className="row"
            style={{ marginTop: 8, justifyContent: "space-between" }}
          >
            <button
              className="btn secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <div className="small">
              Page {page} of {totalPages}
            </div>
            <button
              className="btn secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
