import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { formatDate, getErrorMessage } from "../utils/format";

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [budget, setBudget] = useState(user.monthlyBudget ? String(user.monthlyBudget) : "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (name.trim().length < 2) found.name = "Name must be at least 2 characters";
    const budgetValue = budget === "" ? 0 : Number(budget);
    if (!Number.isFinite(budgetValue) || budgetValue < 0) found.budget = "Budget must be 0 or more";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), monthlyBudget: budgetValue });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Profile</h1>
          <p className="muted">Manage your account and preferences</p>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Account</h2>
          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" value={user.email} disabled />
            </div>
            <div className="field">
              <label htmlFor="budget">
                Monthly budget (₹) <span className="optional">(0 or empty = no budget)</span>
              </label>
              <input id="budget" type="number" min="0" step="0.01" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 15000" />
              {errors.budget && <span className="field-error">{errors.budget}</span>}
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Preferences</h2>
          <p className="muted">Member since {formatDate(user.createdAt)}</p>
          <div className="pref-row">
            <span>Appearance: {theme === "dark" ? "Dark" : "Light"} mode</span>
            <button type="button" className="btn btn-outline" onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />} Switch to {theme === "dark" ? "light" : "dark"}
            </button>
          </div>
          <div className="pref-row">
            <span>Sign out of this device</span>
            <button type="button" className="btn btn-danger" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
