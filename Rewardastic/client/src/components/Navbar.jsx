export default function Navbar({ tab, setTab }) {
  const Btn = ({ id, icon, label }) => (
    <button className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
      <span className="nav-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="nav-label">{label}</span>
    </button>
  );

  return (
    <div className="nav">
      <div className="navbar">
        <Btn id="addchild" icon="👦" label="Kids" />
        <Btn id="adddata" icon="⭐" label="Rewards" />
        <Btn id="charts" icon="📊" label="Insights" />
        <Btn id="settings" icon="⚙️" label="Settings" />
        <Btn id="about" icon="ℹ️" label="About" />
      </div>
    </div>
  );
}
