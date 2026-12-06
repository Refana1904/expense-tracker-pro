const AppError = require("./AppError");
const { categoriesFor, TRANSACTION_TYPES } = require("./categories");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isString = (v) => typeof v === "string";

// Throws a 400 error that lists every problem found.
const failIfErrors = (errors) => {
  if (errors.length > 0) {
    throw new AppError(errors[0], 400, errors);
  }
};

// Parses "YYYY-MM-DD" or a full ISO date. Date-only values are stored as UTC midnight
// (or the last millisecond of the day when endOfDay is true, used for range filters).
const parseDate = (value, { endOfDay = false } = {}) => {
  if (!isString(value) && !(value instanceof Date)) return null;
  let date;
  if (isString(value) && DATE_ONLY_REGEX.test(value)) {
    date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  } else {
    date = new Date(value);
  }
  return Number.isNaN(date.getTime()) ? null : date;
};

const validateRegister = ({ name, email, password } = {}) => {
  const errors = [];
  if (!isString(name) || name.trim().length < 2) errors.push("Name must be at least 2 characters long");
  else if (name.trim().length > 50) errors.push("Name cannot be more than 50 characters");
  if (!isString(email) || !EMAIL_REGEX.test(email.trim())) errors.push("Please provide a valid email address");
  if (!isString(password) || password.length < 6) errors.push("Password must be at least 6 characters long");
  else if (password.length > 72) errors.push("Password cannot be more than 72 characters"); // bcrypt limit
  failIfErrors(errors);
};

const validateLogin = ({ email, password } = {}) => {
  const errors = [];
  if (!isString(email) || !EMAIL_REGEX.test(email.trim())) errors.push("Please provide a valid email address");
  if (!isString(password) || password.length === 0) errors.push("Password is required");
  failIfErrors(errors);
};

// Validates a complete transaction object and returns the cleaned values.
const validateTransaction = (body = {}) => {
  const errors = [];
  const { title, amount, type, category, date, description } = body;

  if (!isString(title) || title.trim().length === 0) errors.push("Title is required");
  else if (title.trim().length > 100) errors.push("Title cannot be more than 100 characters");

  const numericAmount = typeof amount === "string" && amount.trim() !== "" ? Number(amount) : amount;
  if (typeof numericAmount !== "number" || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    errors.push("Amount must be a number greater than 0");
  } else if (numericAmount > 1000000000) {
    errors.push("Amount is too large");
  }

  if (!TRANSACTION_TYPES.includes(type)) errors.push("Type must be either income or expense");
  else if (!categoriesFor(type).includes(category)) errors.push(`Invalid category for ${type}`);

  const parsedDate = parseDate(date);
  if (!parsedDate) errors.push("A valid date is required");

  if (description !== undefined && description !== null && description !== "") {
    if (!isString(description)) errors.push("Description must be text");
    else if (description.length > 500) errors.push("Description cannot be more than 500 characters");
  }

  failIfErrors(errors);

  return {
    title: title.trim(),
    amount: Math.round(numericAmount * 100) / 100,
    type,
    category,
    date: parsedDate,
    description: isString(description) ? description.trim() : "",
  };
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  validateRegister,
  validateLogin,
  validateTransaction,
  parseDate,
  escapeRegex,
  EMAIL_REGEX,
};
