export const INCOME_CATEGORIES = ["Salary", "Freelancing", "Business", "Investment", "Other Income"];

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transportation",
  "Shopping",
  "Education",
  "Bills",
  "Healthcare",
  "Entertainment",
  "Housing",
  "Other Expenses",
];

export const categoriesFor = (type) => (type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

// One colour per expense category so the pie chart is consistent everywhere.
export const CATEGORY_COLORS = {
  Food: "#f97316",
  Transportation: "#0ea5e9",
  Shopping: "#d946ef",
  Education: "#6366f1",
  Bills: "#ef4444",
  Healthcare: "#14b8a6",
  Entertainment: "#eab308",
  Housing: "#8b5cf6",
  "Other Expenses": "#64748b",
};

export const COLORS = {
  income: "#16a34a",
  expense: "#e11d48",
  accent: "#4f46e5",
};
