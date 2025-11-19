export default function AboutPage() {
  return (
    <div className="card">
      <h3 style={{ margin: "0 0 10px" }}>About</h3>

      <i>
        <p style={{ lineHeight: 1.6 }}>
          This app helps parents easily record dollar rewards for their
          children's daily activities and responsibilities. It provides a simple
          and organized way to track progress, encourage good habits, and
          celebrate achievements.
        </p>

        <p style={{ lineHeight: 1.6 }}>
          The app is currently available as a free trial and is being developed
          and maintained by <strong>Dagm Fikir Abate</strong>. New features and
          improvements are added regularly as we continue to test and refine the
          experience.
        </p>

        <p style={{ lineHeight: 1.6 }}>
          Your privacy is important. The app does not collect or share any
          personal information. All data is stored locally on your device and
          never transmitted to any server.
        </p>

        <p style={{ lineHeight: 1.6 }}>
          Have feedback or suggestions? Feel free to reach out at{" "}
          <strong>123-456-7891</strong>.
        </p>
      </i>
    </div>
  );
}
