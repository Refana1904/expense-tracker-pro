import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, PlusCircle, TrendingDown, TrendingUp, Wallet, CalendarDays } from "lucide-react";
import api from "../services/api";
import { formatCurrency, getErrorMessage } from "../utils/format";
import SummaryCard from "../components/SummaryCard";
import TransactionList from "../components/TransactionList";
import { CategoryPieChart, MonthlyBarChart } from "../components/Charts";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, a] = await Promise.all([api.get("/dashboard/summary"), api.get("/dashboard/analytics?months=6")]);
      setSummary(s.data.summary);
      setAnalytics(a.data.analytics);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Spinner label="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  const { budget } = summary;
  const percent = budget.percentUsed;
  const budgetState = percent >= 100 ? "over" : percent >= 80 ? "warn" : "ok";

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Your financial overview</p>
        </div>
        <Link to="/transactions/new" className="btn btn-primary">
          <PlusCircle size={18} /> Add Transaction
        </Link>
      </div>

      {budget.monthlyBudget > 0 && budgetState !== "ok" && (
        <div className={`alert ${budgetState === "over" ? "alert-danger" : "alert-warning"}`} role="alert">
          <AlertTriangle size={18} />
          <span>
            {budgetState === "over"
              ? `You have exceeded your monthly budget by ${formatCurrency(Math.abs(budget.remaining))}.`
              : `You have used ${percent}% of your monthly budget. Only ${formatCurrency(budget.remaining)} left.`}
          </span>
        </div>
      )}

      <section className="grid grid-4">
        <SummaryCard label="Total Income" value={formatCurrency(summary.totalIncome)} icon={TrendingUp} tone="income" />
        <SummaryCard label="Total Expenses" value={formatCurrency(summary.totalExpenses)} icon={TrendingDown} tone="expense" />
        <SummaryCard label="Available Balance" value={formatCurrency(summary.balance)} icon={Wallet} tone="balance" />
        <SummaryCard label="This Month's Expenses" value={formatCurrency(summary.currentMonthExpenses)} icon={CalendarDays} tone="month" />
      </section>

      {budget.monthlyBudget > 0 ? (
        <section className="card section">
          <div className="budget-head">
            <h2>Monthly Budget</h2>
            <span className="muted">
            {formatCurrency(budget.used)} spent of {formatCurrency(budget.monthlyBudget)} ({percent}%)
            {" · "}
            <strong>
              {budget.remaining >= 0
                ? `${formatCurrency(budget.remaining)} remaining`
                : `${formatCurrency(Math.abs(budget.remaining))} over budget`}
            </strong>
          </span>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={Math.min(percent, 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`progress-bar progress-${budgetState}`} style={{ width: `${Math.min(percent, 100)}%` }} />
          </div>
        </section>
      ) : (
        <section className="card section budget-hint">
          <span>Set a monthly budget to track your spending limit.</span>
          <Link to="/profile" className="btn btn-sm btn-outline">
            Set budget
          </Link>
        </section>
      )}

      <section className="grid grid-2">
        <div className="card">
          <h2>Income vs Expenses</h2>
          <p className="muted small">Last 6 months</p>
          <MonthlyBarChart data={analytics.monthly} />
        </div>
        <div className="card">
          <h2>Expenses by Category</h2>
          <p className="muted small">All time</p>
          <CategoryPieChart data={analytics.categoryBreakdown} />
        </div>
      </section>

      <section className="card section">
        <div className="budget-head">
          <h2>Recent Transactions</h2>
          {summary.recentTransactions.length > 0 && (
            <Link to="/transactions" className="link">
              View all
            </Link>
          )}
        </div>
        {summary.recentTransactions.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            message="Add your first income or expense to get started."
            action={
              <Link to="/transactions/new" className="btn btn-primary">
                Add Transaction
              </Link>
            }
          />
        ) : (
          <TransactionList transactions={summary.recentTransactions} />
        )}
      </section>
    </>
  );
}
