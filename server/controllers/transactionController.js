const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const AppError = require("../utils/AppError");
const { TRANSACTION_TYPES } = require("../utils/categories");
const { validateTransaction, parseDate, escapeRegex } = require("../utils/validators");

const SORT_OPTIONS = {
  newest: { date: -1, createdAt: -1, _id: -1 },
  oldest: { date: 1, createdAt: 1, _id: 1 },
  highest: { amount: -1, _id: -1 },
  lowest: { amount: 1, _id: 1 },
};

// Makes sure :id is a valid ObjectId (otherwise Mongoose would throw a CastError).
const assertValidId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid transaction ID", 400);
  }
};

// Builds the MongoDB filter from query parameters.
// The `user` condition is ALWAYS included, so a user can never see someone else's data.
const buildFilter = (req) => {
  const { search, type, category, startDate, endDate } = req.query;
  const filter = { user: req.user._id };

  if (typeof search === "string" && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: "i" };
  }

  if (type) {
    if (!TRANSACTION_TYPES.includes(type)) throw new AppError("Type filter must be income or expense", 400);
    filter.type = type;
  }

  if (typeof category === "string" && category) filter.category = category;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const start = parseDate(startDate);
      if (!start) throw new AppError("Invalid start date", 400);
      filter.date.$gte = start;
    }
    if (endDate) {
      const end = parseDate(endDate, { endOfDay: true });
      if (!end) throw new AppError("Invalid end date", 400);
      filter.date.$lte = end;
    }
    if (filter.date.$gte && filter.date.$lte && filter.date.$gte > filter.date.$lte) {
      throw new AppError("Start date cannot be after end date", 400);
    }
  }

  return filter;
};

// POST /api/transactions
const createTransaction = async (req, res) => {
  const data = validateTransaction(req.body);
  const transaction = await Transaction.create({ ...data, user: req.user._id });
  res.status(201).json({ success: true, message: "Transaction added", transaction });
};

// GET /api/transactions?search=&type=&category=&startDate=&endDate=&sort=&page=&limit=
const getTransactions = async (req, res) => {
  const filter = buildFilter(req);

  const sortKey = req.query.sort || "newest";
  if (!SORT_OPTIONS[sortKey]) throw new AppError("Sort must be newest, oldest, highest or lowest", 400);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const [transactions, total, totalsByType] = await Promise.all([
    Transaction.find(filter)
      .sort(SORT_OPTIONS[sortKey])
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
    // Income/expense totals for everything that matches the filters (not just this page).
    Transaction.aggregate([{ $match: filter }, { $group: { _id: "$type", total: { $sum: "$amount" } } }]),
  ]);

  const totals = { income: 0, expense: 0 };
  totalsByType.forEach((t) => {
    totals[t._id] = Math.round(t.total * 100) / 100;
  });

  res.json({
    success: true,
    count: transactions.length,
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    totals,
    transactions,
  });
};

// GET /api/transactions/:id
const getTransaction = async (req, res) => {
  assertValidId(req.params.id);
  // Searching by BOTH _id and user means another user's transaction simply "does not exist" (404).
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) throw new AppError("Transaction not found", 404);
  res.json({ success: true, transaction });
};

// PUT /api/transactions/:id
const updateTransaction = async (req, res) => {
  assertValidId(req.params.id);
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) throw new AppError("Transaction not found", 404);

  const data = validateTransaction(req.body);
  transaction.set(data);
  await transaction.save();

  res.json({ success: true, message: "Transaction updated", transaction });
};

// DELETE /api/transactions/:id
const deleteTransaction = async (req, res) => {
  assertValidId(req.params.id);
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!transaction) throw new AppError("Transaction not found", 404);
  res.json({ success: true, message: "Transaction deleted", id: transaction._id });
};

// Protects CSV cells from being interpreted as formulas when opened in Excel/Sheets.
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

// GET /api/transactions/export  (same filters as the list, returns a CSV file)
const exportTransactions = async (req, res) => {
  const filter = buildFilter(req);
  const transactions = await Transaction.find(filter).sort(SORT_OPTIONS.newest);

  const header = ["Date", "Title", "Type", "Category", "Amount", "Description"];
  const rows = transactions.map((t) =>
    [t.date.toISOString().slice(0, 10), t.title, t.type, t.category, t.amount.toFixed(2), t.description]
      .map(csvCell)
      .join(",")
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="transactions.csv"');
  res.send([header.join(","), ...rows].join("\n"));
};

module.exports = {
  createTransaction,
  getTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactions,
};
