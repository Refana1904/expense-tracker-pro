const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0);

// Transactions are stored as UTC dates, so format them in UTC to avoid off-by-one-day bugs.
export const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// ISO string -> "YYYY-MM-DD" for <input type="date">
export const toInputDate = (value) => new Date(value).toISOString().slice(0, 10);

// Today's date in the user's local time as "YYYY-MM-DD"
export const todayInput = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

// "2026-03" -> "Mar 26"
export const monthLabel = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
};

// "2026-03-07" -> "7 Mar"
export const dayLabel = (key) =>
  new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// Pulls the most helpful message out of an Axios error.
export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  (error?.request ? "Cannot reach the server. Please check your connection." : error?.message) ||
  "Something went wrong";
