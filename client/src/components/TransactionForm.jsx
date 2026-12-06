import { useState } from "react";
import { categoriesFor } from "../utils/constants";
import { todayInput, toInputDate } from "../utils/format";

const emptyForm = () => ({
  title: "",
  amount: "",
  type: "expense",
  category: "Food",
  date: todayInput(),
  description: "",
});

// Used for both "Add" and "Edit". Pass `initial` (a transaction from the API) to prepopulate the form.
export default function TransactionForm({ initial, onSubmit, submitting, submitLabel = "Save Transaction", onCancel }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title,
          amount: String(initial.amount),
          type: initial.type,
          category: initial.category,
          date: toInputDate(initial.date),
          description: initial.description || "",
        }
      : emptyForm()
  );
  const [errors, setErrors] = useState({});

  const change = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  // Switching between income/expense also resets the category to a valid one.
  const changeType = (type) => {
    setForm((f) => ({ ...f, type, category: categoriesFor(type)[0] }));
    setErrors((e) => ({ ...e, category: undefined }));
  };

  const validate = () => {
    const found = {};
    if (!form.title.trim()) found.title = "Title is required";
    else if (form.title.trim().length > 100) found.title = "Title cannot be more than 100 characters";

    const amount = Number(form.amount);
    if (form.amount === "" || !Number.isFinite(amount) || amount <= 0) found.amount = "Enter an amount greater than 0";

    if (!form.date) found.date = "Date is required";
    if (form.description.length > 500) found.description = "Description cannot be more than 500 characters";
    return found;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit({ ...form, title: form.title.trim(), amount: Number(form.amount), description: form.description.trim() });
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="type-toggle" role="group" aria-label="Transaction type">
        <button type="button" className={`toggle-btn ${form.type === "expense" ? "active-expense" : ""}`} onClick={() => changeType("expense")}>
          Expense
        </button>
        <button type="button" className={`toggle-btn ${form.type === "income" ? "active-income" : ""}`} onClick={() => changeType("income")}>
          Income
        </button>
      </div>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" type="text" value={form.title} onChange={(e) => change("title", e.target.value)} placeholder="e.g. Grocery shopping" maxLength={100} />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="amount">Amount (₹)</label>
          <input id="amount" type="number" min="0" step="0.01" inputMode="decimal" value={form.amount} onChange={(e) => change("amount", e.target.value)} placeholder="0.00" />
          {errors.amount && <span className="field-error">{errors.amount}</span>}
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={form.date} onChange={(e) => change("date", e.target.value)} />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="category">Category</label>
        <select id="category" value={form.category} onChange={(e) => change("category", e.target.value)}>
          {categoriesFor(form.type).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="description">
          Description <span className="optional">(optional)</span>
        </label>
        <textarea id="description" rows={3} value={form.description} onChange={(e) => change("description", e.target.value)} placeholder="Add a note..." maxLength={500} />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
