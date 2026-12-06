const INCOME_CATEGORIES = ["Salary", "Freelancing", "Business", "Investment", "Other Income"];

const EXPENSE_CATEGORIES = [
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

const TRANSACTION_TYPES = ["income", "expense"];

const categoriesFor = (type) => (type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

module.exports = {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  TRANSACTION_TYPES,
  categoriesFor,
};
