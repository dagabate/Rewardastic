import { useState } from "react";

// Helper to resize image to maxSize x maxSize, returns base64 dataURL
function resizeImage(file, maxSize = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;

        // keep aspect ratio
        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AddChildPage({
  children,
  childTotals,
  onAddChild,
  onRemoveChild,
  onUpdateChild,
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [photo, setPhoto] = useState(null); // base64 string or null

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ name: "", desc: "", photo: null });

  async function handlePhotoChange(e, setPhotoFn) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImage(file, 160);
      setPhotoFn(resized);
    } catch (err) {
      console.error("Failed to resize image", err);
    }
  }

  function startEdit(child) {
    setEditingId(child.id);
    setDraft({
      name: child.name,
      desc: child.desc || "",
      photo: child.photo || null,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft({ name: "", desc: "", photo: null });
  }

  function saveEdit() {
    if (!editingId) return;
    onUpdateChild(editingId, {
      name: draft.name.trim(),
      desc: (draft.desc || "").trim(),
      photo: draft.photo || null, // can be null if removed
    });
    cancelEdit();
  }

  function handleAdd() {
    if (!name.trim()) return; // name required, others optional
    onAddChild(name.trim(), desc.trim(), photo || null);
    setName("");
    setDesc("");
    setPhoto(null);
  }

  return (
    <div className="card">
      <h3 style={{ margin: "0 0 10px" }}>Add Child</h3>

      <p className="medium" style={{ marginBottom: 8 }}>
        Create a profile for each child to track their dollar rewards
        separately. Adding a photo is optional.
      </p>

      {/* ADD MODE */}
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        <input
          className="input"
          placeholder="Child name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input"
          placeholder="Notes or goal (optional)"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />

        {/* Choose image (add) */}
        <label className="btn secondary" style={{ cursor: "pointer" }}>
          Choose image
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handlePhotoChange(e, setPhoto)}
            style={{ display: "none" }}
          />
        </label>

        {photo && (
          <img
            src={photo}
            alt="Preview"
            style={{
              width: 48,
              height: 48,
              objectFit: "cover",
              borderRadius: "50%",
            }}
          />
        )}

        <button className="btn primary" onClick={handleAdd}>
          Add child
        </button>
      </div>

      {/* LIST + EDIT MODE */}
      <div style={{ marginTop: 12 }}>
        {children.length === 0 && (
          <div className="small">
            No children yet. Add your first one above.
          </div>
        )}

        {children.map((c) => (
          <div key={c.id} className="child">
            {editingId === c.id ? (
              <div style={{ width: "100%" }}>
                <div
                  className="row"
                  style={{ marginBottom: 8, flexWrap: "wrap", gap: 8 }}
                >
                  <input
                    className="input"
                    placeholder="Child name"
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                  />
                  <input
                    className="input"
                    placeholder="Notes or goal (optional)"
                    value={draft.desc}
                    onChange={(e) =>
                      setDraft({ ...draft, desc: e.target.value })
                    }
                  />

                  {/* Change image (edit) */}
                  <label
                    className="btn secondary"
                    style={{ cursor: "pointer" }}
                  >
                    Change image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handlePhotoChange(e, (img) =>
                          setDraft({ ...draft, photo: img })
                        )
                      }
                      style={{ display: "none" }}
                    />
                  </label>

                  {draft.photo && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <img
                        src={draft.photo}
                        alt="Preview"
                        style={{
                          width: 48,
                          height: 48,
                          objectFit: "cover",
                          borderRadius: "50%",
                        }}
                      />
                      <button
                        type="button"
                        className="small"
                        style={{
                          background: "none",
                          border: "none",
                          color: "#ff8888",
                          textDecoration: "underline",
                          padding: 0,
                          cursor: "pointer",
                        }}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, photo: null }))
                        }
                      >
                        Remove image
                      </button>
                    </div>
                  )}
                </div>
                <div className="row">
                  <button className="btn primary" onClick={saveEdit}>
                    Save
                  </button>
                  <button className="btn secondary" onClick={cancelEdit}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="row" style={{ alignItems: "center", gap: 12 }}>
                  {c.photo && (
                    <img
                      src={c.photo}
                      alt={c.name}
                      style={{
                        width: 48,
                        height: 48,
                        objectFit: "cover",
                        borderRadius: "50%",
                      }}
                    />
                  )}
                  <div>
                    <div className="name">{c.name}</div>
                    {c.desc && <div className="small">{c.desc}</div>}
                  </div>
                </div>

                <div
                  className="row"
                  style={{ alignItems: "center", gap: 8, flexWrap: "wrap" }}
                >
                  <div className="badge">Total: ${childTotals[c.id] ?? 0}</div>
                  <button
                    className="btn secondary"
                    onClick={() => startEdit(c)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn danger"
                    onClick={() => onRemoveChild(c.id)}
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
