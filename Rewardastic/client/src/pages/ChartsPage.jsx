import { useMemo, useState } from "react";

function daysInMonth(m, y) {
  return new Date(y, m + 1, 0).getDate();
}

function buildCumulative(filteredEntries, month, year) {
  const dpm = daysInMonth(month, year);
  const daily = Array(dpm).fill(0);

  for (const e of filteredEntries) {
    const d = new Date(e.date);
    if (d.getFullYear() !== year || d.getMonth() !== month) continue;
    daily[d.getDate() - 1] += Number(e.points) || 0;
  }

  // cumulative sum
  for (let i = 1; i < daily.length; i++) {
    daily[i] += daily[i - 1];
  }
  return daily;
}

export default function ChartsPage({ children, entries, categories }) {
  const now = new Date();
  const [childId, setChildId] = useState(children[0]?.id || "");
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selectedCategory, setSelectedCategory] = useState("Overall");

  const currentChild = children.find((c) => c.id === childId);
  const childName = currentChild?.name || "This child";

  // Entries filtered by child, month, year, category
  const filteredEntries = useMemo(() => {
    if (!childId) return [];
    return entries.filter((e) => {
      if (e.childId !== childId) return false;
      const d = new Date(e.date);
      if (d.getFullYear() !== year || d.getMonth() !== month) return false;
      const cat = e.category || "Other";
      if (selectedCategory !== "Overall" && cat !== selectedCategory)
        return false;
      return true;
    });
  }, [entries, childId, month, year, selectedCategory]);

  const series = useMemo(
    () => buildCumulative(filteredEntries, month, year),
    [filteredEntries, month, year]
  );

  const totalThisMonth = series.length ? series[series.length - 1] : 0;

  // Stats based on filteredEntries
  const stats = useMemo(() => {
    if (!filteredEntries.length) {
      return {
        totalRewards: 0,
        rewardCount: 0,
        penaltyCount: 0,
      };
    }

    let totalRewards = 0;
    let rewardCount = 0;
    let penaltyCount = 0;

    for (const e of filteredEntries) {
      const pts = Number(e.points) || 0;
      if (pts > 0) {
        totalRewards += pts;
        rewardCount++;
      } else if (pts < 0) {
        penaltyCount++;
      }
    }

    return {
      totalRewards,
      rewardCount,
      penaltyCount,
    };
  }, [filteredEntries]);

  const W = 320,
    H = 160,
    P = 24;
  const maxY = Math.max(1, ...series);
  const dpm = daysInMonth(month, year);
  const x = (i) => P + (i / (dpm - 1 || 1)) * (W - 2 * P);
  const y = (v) => H - P - (v / maxY) * (H - 2 * P);

  let path = "";
  series.forEach((v, i) => {
    path += i === 0 ? `M ${x(i)} ${y(v)}` : ` L ${x(i)} ${y(v)}`;
  });

  // If no children yet, show a friendly message
  if (!children || children.length === 0) {
    return (
      <div className="card">
        <h3 style={{ margin: "0 0 10px", textAlign: "center" }}>
          Monthly Summary
        </h3>
        <p className="small">
          You don’t have any children added yet. Please go to the{" "}
          <strong>"Add Child"</strong> page first.
        </p>
      </div>
    );
  }

  const hasEntries = filteredEntries.length > 0;
  const hasMoreRewards = stats.rewardCount > stats.penaltyCount;
  const balanceColor = hasMoreRewards ? "#4fc3f7" : "#ff6b6b";
  const balanceIcon = hasMoreRewards ? "⭐" : "⚠️";

  return (
    <div className="card">
      <h3 style={{ margin: "0 0 10px", textAlign: "center" }}>
        Monthly summary of rewards ($)
      </h3>

      {/* Filters row */}
      <div className="row" style={{ flexWrap: "wrap" }}>
        {/* Child */}
        <select
          className="input"
          value={childId}
          onChange={(e) => setChildId(e.target.value)}
        >
          {children.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* Month */}
        <select
          className="input"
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
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
        >
          {Array.from({ length: 7 }, (_, i) => year - 3 + i).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        {/* Category filter */}
        <select
          className="input"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="Overall">Overall</option>
          {(categories || []).map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Short text summary above chart */}
      <div
        className="row"
        style={{
          marginTop: 8,
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <div className="small">
          Total (rewards − penalties) in{" "}
          {new Date(2000, month, 1).toLocaleString(undefined, {
            month: "long",
          })}{" "}
          {year}{" "}
          {selectedCategory !== "Overall" ? (
            <>
              for <strong>{selectedCategory}</strong>:
            </>
          ) : (
            <> (all categories):</>
          )}{" "}
          <strong> ${totalThisMonth}</strong>
        </div>
        {!hasEntries && (
          <div className="small">No entries recorded for this month.</div>
        )}
      </div>

      {/* Chart */}
      <svg
        viewBox={`0 0 ${W} ${H + 20}`}
        width="100%"
        height="200"
        style={{ marginTop: 12 }}
      >
        {/* Axes */}
        <line
          x1={P}
          y1={H - P}
          x2={W - P}
          y2={H - P}
          stroke="rgba(255,255,255,.25)"
        />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="rgba(255,255,255,.25)" />

        {/* X-axis labels */}
        {[1, 6, 11, 16, 21, 26, 31].map((day) => {
          if (day > dpm) return null;
          const i = day - 1;
          return (
            <text
              key={day}
              x={x(i)}
              y={H - P + 14}
              fontSize="10"
              textAnchor="middle"
              fill="rgba(255,255,255,.7)"
            >
              {day}
            </text>
          );
        })}

        {/* X-axis title */}
        <text
          x={W / 2}
          y={H + 6}
          fontSize="12"
          textAnchor="middle"
          fill="rgba(255,255,255,.8)"
        >
          Days
        </text>

        {/* Y-axis title */}
        <text
          x={8}
          y={H / 2}
          fontSize="12"
          textAnchor="middle"
          fill="rgba(255,255,255,.8)"
          transform={`rotate(-90, 8, ${H / 2})`}
        >
          Cum Reward ($)
        </text>

        {/* Chart line */}
        <path d={path} fill="none" stroke="var(--chart)" strokeWidth="2" />
      </svg>

      {/* Stats section */}
      <div
        style={{
          marginTop: 20,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {/* Total rewards */}
        <div
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "12px 16px",
            borderRadius: 16,
            border: "1px solid rgba(79,195,247,0.4)",
            background: "rgba(79,195,247,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 20 }}>💰</span>
          <div>
            <div className="small">Total rewards this month</div>
            <div
              className="name"
              style={{ color: "#4fc3f7" }} // blue value
            >
              ${stats.totalRewards.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Reward entries */}
        <div
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "12px 16px",
            borderRadius: 16,
            border: "1px solid rgba(79,195,247,0.4)",
            background: "rgba(79,195,247,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 20 }}>✅</span>
          <div>
            <div className="small">Number of reward entries</div>
            <div
              className="name"
              style={{ color: "#81c784" }} // green value
            >
              {stats.rewardCount}
            </div>
          </div>
        </div>

        {/* Penalties */}
        <div
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "12px 16px",
            borderRadius: 16,
            border: "1px solid rgba(79,195,247,0.4)",
            background: "rgba(79,195,247,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>
            <div className="small">Number of penalties</div>
            <div
              className="name"
              style={{ color: "#ff8a80" }} // red value
            >
              {stats.penaltyCount}
            </div>
          </div>
        </div>
      </div>

      {/* Balance message */}
      {hasEntries && (
        <div
          className="small"
          style={{
            marginTop: 12,
            textAlign: "center",
            color: balanceColor,
            fontWeight: 600,
          }}
        >
          {balanceIcon}{" "}
          {hasMoreRewards
            ? `Good job, ${childName} has more rewards than penalties this month!`
            : `${childName} has more penalties than rewards this month.`}
        </div>
      )}
    </div>
  );
}
