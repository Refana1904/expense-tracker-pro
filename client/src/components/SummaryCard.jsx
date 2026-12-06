// tone: "income" | "expense" | "balance" | "month" controls the icon colour.
export default function SummaryCard({ label, value, icon: Icon, tone = "balance", hint }) {
  return (
    <div className="card summary-card">
      <div className={`summary-icon tone-${tone}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="summary-label">{label}</p>
        <p className="summary-value">{value}</p>
        {hint && <p className="summary-hint">{hint}</p>}
      </div>
    </div>
  );
}
