import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_COLORS, COLORS } from "../utils/constants";
import { dayLabel, formatCurrency, monthLabel } from "../utils/format";
import EmptyState from "./EmptyState";

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const tooltipFormatter = (value) => formatCurrency(value);

// 1. Pie chart: expenses by category
export function CategoryPieChart({ data }) {
  if (!data.length) return <EmptyState title="No expenses yet" message="Add an expense to see your category breakdown." />;

  const total = data.reduce((sum, d) => sum + d.total, 0);

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={data} dataKey="total" nameKey="category" innerRadius={60} outerRadius={100} paddingAngle={2} stroke="none">
            {data.map((d) => (
              <Cell key={d.category} fill={CATEGORY_COLORS[d.category] || "#64748b"} />
            ))}
          </Pie>
          <Tooltip formatter={tooltipFormatter} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="legend-list">
        {data.map((d) => (
          <li key={d.category}>
            <span className="legend-dot" style={{ background: CATEGORY_COLORS[d.category] || "#64748b" }} />
            <span className="legend-name">{d.category}</span>
            <span className="legend-value">
              {formatCurrency(d.total)} · {Math.round((d.total / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 2. Bar chart: income vs expense per month
export function MonthlyBarChart({ data }) {
  const hasData = data.some((m) => m.income > 0 || m.expense > 0);
  if (!hasData) return <EmptyState title="No data for this period" message="Add transactions to compare income and expenses." />;

  const rows = data.map((m) => ({ ...m, label: monthLabel(m.month) }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={rows} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} width={50} />
        <Tooltip formatter={tooltipFormatter} cursor={{ fill: "rgba(100,116,139,0.1)" }} />
        <Legend />
        <Bar dataKey="income" name="Income" fill={COLORS.income} radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill={COLORS.expense} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// 3. Line chart: daily spending over the last 30 days
export function SpendingLineChart({ data }) {
  if (!data.some((d) => d.expense > 0)) {
    return <EmptyState title="No spending in the last 30 days" message="Your daily spending trend will appear here." />;
  }

  const rows = data.map((d) => ({ ...d, label: dayLabel(d.date) }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={rows} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
        <YAxis tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} width={50} />
        <Tooltip formatter={tooltipFormatter} />
        <Line type="monotone" dataKey="expense" name="Spending" stroke={COLORS.accent} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
