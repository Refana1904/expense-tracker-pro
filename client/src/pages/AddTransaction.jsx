import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { getErrorMessage } from "../utils/format";
import { useToast } from "../context/ToastContext";
import TransactionForm from "../components/TransactionForm";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";

// One page for both routes: /transactions/new (add) and /transactions/:id/edit (edit).
export default function AddTransaction() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/transactions/${id}`);
        if (!cancelled) setTransaction(data.transaction);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/transactions/${id}`, values);
        toast.success("Transaction updated");
      } else {
        await api.post("/transactions", values);
        toast.success("Transaction added");
      }
      navigate("/transactions");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{isEdit ? "Edit Transaction" : "Add Transaction"}</h1>
          <p className="muted">{isEdit ? "Update the details below" : "Record a new income or expense"}</p>
        </div>
      </div>

      <div className="card form-card">
        {loading ? (
          <Spinner label="Loading transaction..." />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : (
          <TransactionForm
            initial={transaction}
            onSubmit={handleSubmit}
            submitting={submitting}
            submitLabel={isEdit ? "Update Transaction" : "Add Transaction"}
            onCancel={() => navigate("/transactions")}
          />
        )}
      </div>
    </>
  );
}
