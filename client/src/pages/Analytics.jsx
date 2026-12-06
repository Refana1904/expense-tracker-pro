import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { formatCurrency, getErrorMessage } from "../utils/format";
import { CategoryPieChart, MonthlyBarChart, SpendingLineChart } from "../components/Charts";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";

export default function Analytics() {
  const [months, setMonths] = useState(6);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/dashboard/analytics", { params: { months } });
      setAnalytics(data.analytics);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    load();
  }, [load]);

  const topCategory = analytics?.categoryBreakdown[0];
  const last30 = analytics ? analytics.dailyTrend.reduce((sum, d) => sum + d.expense, 0) : 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Analytics</h1>
          <p className="muted">Understand where your money goes</p>
        </div>
        <select value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label="Months to show" className="select-inline">
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : loading && !analytics ? (
        <Spinner label="Crunching your numbers..." />
      ) : (
        <div className={loading ? "is-refreshing" : ""}>
          <section className="grid grid-2">
            <div className="card insight">
              <p className="summary-label">Top spending category</p>
              <p className="summary-value">{topCategory ? topCategory.category : "—"}</p>
              {topCategory && <p className="muted small">{formatCurrency(topCategory.total)} across {topCategory.count} transaction{topCategory.count === 1 ? "" : "s"}</p>}
            </div>
            <div className="card insight">
              <p className="summary-label">Spent in the last 30 days</p>
              <p className="summary-value">{formatCurrency(last30)}</p>
              <p className="muted small">About {formatCurrency(last30 / 30)} per day</p>
            </div>
          </section>

          <section className="grid grid-2 section">
            <div className="card">
              <h2>Expenses by Category</h2>
              <p className="muted small">All time</p>
              <CategoryPieChart data={analytics.categoryBreakdown} />
            </div>
            <div className="card">
              <h2>Income vs Expenses</h2>
              <p className="muted small">Last {months} months</p>
              <MonthlyBarChart data={analytics.monthly} />
            </div>
          </section>

          <section className="card section">
            <h2>Spending Trend</h2>
            <p className="muted small">Daily expenses over the last 30 days</p>
            <SpendingLineChart data={analytics.dailyTrend} />
          </section>
        </div>
      )}
    </>
  );
}
