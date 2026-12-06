import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency, formatDate } from "../utils/format";

// Table on desktop; on small screens each row becomes a card (see .tx-table in App.css).
// Pass onEdit/onDelete to show the action buttons; omit them for a read-only list (dashboard).
export default function TransactionList({ transactions, onEdit, onDelete }) {
  const hasActions = Boolean(onEdit || onDelete);

  return (
    <div className="table-wrap">
      <table className="tx-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Category</th>
            <th>Date</th>
            <th className="num">Amount</th>
            {hasActions && <th className="actions-col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t._id}>
              <td data-label="Title">
                <div className="tx-title">{t.title}</div>
                {t.description && <div className="tx-desc">{t.description}</div>}
              </td>
              <td data-label="Category">
                <span className={`badge badge-${t.type}`}>{t.category}</span>
              </td>
              <td data-label="Date">{formatDate(t.date)}</td>
              <td data-label="Amount" className={`num amount-${t.type}`}>
                {t.type === "income" ? "+" : "-"}
                {formatCurrency(t.amount)}
              </td>
              {hasActions && (
                <td data-label="Actions" className="actions-col">
                  {onEdit && (
                    <button type="button" className="icon-btn" onClick={() => onEdit(t)} aria-label={`Edit ${t.title}`} title="Edit">
                      <Pencil size={17} />
                    </button>
                  )}
                  {onDelete && (
                    <button type="button" className="icon-btn icon-btn-danger" onClick={() => onDelete(t)} aria-label={`Delete ${t.title}`} title="Delete">
                      <Trash2 size={17} />
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
