import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, PlusCircle, Search, X } from "lucide-react";
import api from "../services/api";
import { ALL_CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../utils/constants";
import { formatCurrency, getErrorMessage } from "../utils/format";
import { useToast } from "../context/ToastContext";
import TransactionList from "../components/TransactionList";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

const PAGE_SIZE = 10;
const defaultFilters = { search: "", type: "", category: "", startDate: "", endDate: "", sort: "newest" };

export default function Transactions() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState(defaultFilters);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Wait until the user stops typing before searching, to avoid a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 350);
    return () => clearTimeout(timer);
  }, [filters.search]);

  // Query parameters sent to GET /api/transactions (empty values are left out).
  const buildParams = useCallback(
    () =>
      Object.fromEntries(
        Object.entries({
          search: debouncedSearch.trim(),
          type: filters.type,
          category: filters.category,
          startDate: filters.startDate,
          endDate: filters.endDate,
          sort: filters.sort,
        }).filter(([, v]) => v)
      ),
    [debouncedSearch, filters.type, filters.category, filters.startDate, filters.endDate, filters.sort]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/transactions", { params: { ...buildParams(), page, limit: PAGE_SIZE } });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [buildParams, page]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFilter = (field, value) => {
    setFilters((f) => {
      const next = { ...f, [field]: value };
      // A category from the other type would match nothing, so clear it.
      if (field === "type" && value) {
        const valid = value === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        if (!valid.includes(next.category)) next.category = "";
      }
      return next;
    });
    if (field !== "search") setPage(1);
  };

  const clearFilters = () => {
    setFilters(defaultFilters);
    setDebouncedSearch("");
    setPage(1);
  };

  const hasFilters = Object.entries(filters).some(([k, v]) => k !== "sort" && v) || filters.sort !== "newest";

  const categoryOptions = filters.type === "income" ? INCOME_CATEGORIES : filters.type === "expense" ? EXPENSE_CATEGORIES : ALL_CATEGORIES;

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/transactions/${toDelete._id}`);
      toast.success("Transaction deleted");
      setToDelete(null);
      // If we deleted the last item on this page, go back one page.
      if (data.transactions.length === 1 && page > 1) setPage((p) => p - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get("/transactions/export", { params: buildParams(), responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "transactions.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p className="muted">Search, filter and manage all your income and expenses</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={exporting || !data?.total}>
            <Download size={18} /> {exporting ? "Exporting..." : "Export CSV"}
          </button>
          <Link to="/transactions/new" className="btn btn-primary">
            <PlusCircle size={18} /> Add
          </Link>
        </div>
      </div>

      <div className="card filters">
        <div className="search-box">
          <Search size={18} />
          <input type="search" placeholder="Search by title..." value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} aria-label="Search by title" />
        </div>
        <select value={filters.type} onChange={(e) => updateFilter("type", e.target.value)} aria-label="Filter by type">
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={filters.category} onChange={(e) => updateFilter("category", e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="date-filter">
          <span>From</span>
          <input type="date" value={filters.startDate} max={filters.endDate || undefined} onChange={(e) => updateFilter("startDate", e.target.value)} />
        </label>
        <label className="date-filter">
          <span>To</span>
          <input type="date" value={filters.endDate} min={filters.startDate || undefined} onChange={(e) => updateFilter("endDate", e.target.value)} />
        </label>
        <select value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)} aria-label="Sort transactions">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </select>
        {hasFilters && (
          <button type="button" className="btn btn-sm btn-outline" onClick={clearFilters}>
            <X size={16} /> Clear
          </button>
        )}
      </div>

      {error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : loading && !data ? (
        <Spinner label="Loading transactions..." />
      ) : (
        <div className={`card section ${loading ? "is-refreshing" : ""}`}>
          {data.total > 0 && (
            <div className="result-summary">
              <span>
                {data.total} transaction{data.total === 1 ? "" : "s"}
              </span>
              <span className="amount-income">Income {formatCurrency(data.totals.income)}</span>
              <span className="amount-expense">Expenses {formatCurrency(data.totals.expense)}</span>
            </div>
          )}

          {data.total === 0 ? (
            hasFilters ? (
              <EmptyState
                title="No matching transactions"
                message="Try changing or clearing your filters."
                action={
                  <button type="button" className="btn btn-outline" onClick={clearFilters}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                title="No transactions yet"
                message="Add your first income or expense to get started."
                action={
                  <Link to="/transactions/new" className="btn btn-primary">
                    Add Transaction
                  </Link>
                }
              />
            )
          ) : (
            <TransactionList transactions={data.transactions} onEdit={(t) => navigate(`/transactions/${t._id}/edit`)} onDelete={setToDelete} />
          )}

          {data.pages > 1 && (
            <div className="pagination">
              <button type="button" className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span>
                Page {data.page} of {data.pages}
              </span>
              <button type="button" className="btn btn-sm btn-outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete transaction?"
        message={toDelete ? `"${toDelete.title}" (${formatCurrency(toDelete.amount)}) will be permanently deleted. This cannot be undone.` : ""}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
