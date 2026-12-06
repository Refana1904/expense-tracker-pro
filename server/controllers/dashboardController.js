const Transaction = require("../models/Transaction");
const AppError = require("../utils/AppError");

const round = (n) => Math.round((n || 0) * 100) / 100;

// All dates are handled in UTC because transactions are stored as UTC dates.
const monthKey = (date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
const dayKey = (date) => date.toISOString().slice(0, 10);

// GET /api/dashboard/summary
const getSummary = async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [totalsByType, monthExpenseAgg, recentTransactions, transactionCount] = await Promise.all([
    Transaction.aggregate([{ $match: { user: userId } }, { $group: { _id: "$type", total: { $sum: "$amount" } } }]),
    Transaction.aggregate([
      { $match: { user: userId, type: "expense", date: { $gte: monthStart, $lt: nextMonthStart } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Transaction.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(5),
    Transaction.countDocuments({ user: userId }),
  ]);

  const totals = { income: 0, expense: 0 };
  totalsByType.forEach((t) => {
    totals[t._id] = t.total;
  });

  const monthExpenses = round(monthExpenseAgg[0]?.total);
  const budget = req.user.monthlyBudget || 0;

  res.json({
    success: true,
    summary: {
      totalIncome: round(totals.income),
      totalExpenses: round(totals.expense),
      balance: round(totals.income - totals.expense),
      currentMonthExpenses: monthExpenses,
      transactionCount,
      budget: {
        monthlyBudget: budget,
        used: monthExpenses,
        remaining: round(budget - monthExpenses),
        percentUsed: budget > 0 ? Math.round((monthExpenses / budget) * 100) : 0,
      },
      recentTransactions,
    },
  });
};

// GET /api/dashboard/analytics?months=6
const getAnalytics = async (req, res) => {
  const userId = req.user._id;
  const months = Number(req.query.months ?? 6);
  if (!Number.isInteger(months) || months < 1 || months > 24) {
    throw new AppError("months must be a whole number between 1 and 24", 400);
  }

  const now = new Date();
  const rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const trendStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29));

  const [categoryAgg, monthlyAgg, dailyAgg] = await Promise.all([
    // 1. Pie chart: expenses by category (all time)
    Transaction.aggregate([
      { $match: { user: userId, type: "expense" } },
      { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    // 2. Bar chart: income vs expense for each of the last N months
    Transaction.aggregate([
      { $match: { user: userId, date: { $gte: rangeStart } } },
      {
        $group: {
          _id: { month: { $dateToString: { format: "%Y-%m", date: "$date" } }, type: "$type" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    // 3. Line chart: daily spending for the last 30 days
    Transaction.aggregate([
      { $match: { user: userId, type: "expense", date: { $gte: trendStart } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }, total: { $sum: "$amount" } } },
    ]),
  ]);

  const categoryBreakdown = categoryAgg.map((c) => ({
    category: c._id,
    total: round(c.total),
    count: c.count,
  }));

  // Fill months with no transactions with zeros so the chart has no gaps.
  const monthly = [];
  for (let i = 0; i < months; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1) + i, 1));
    monthly.push({ month: monthKey(d), income: 0, expense: 0 });
  }
  monthlyAgg.forEach(({ _id, total }) => {
    const row = monthly.find((m) => m.month === _id.month);
    if (row) row[_id.type] = round(total);
  });

  const dailyTrend = [];
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29 + i));
    dailyTrend.push({ date: dayKey(d), expense: 0 });
  }
  dailyAgg.forEach(({ _id, total }) => {
    const row = dailyTrend.find((d) => d.date === _id);
    if (row) row.expense = round(total);
  });

  res.json({ success: true, analytics: { categoryBreakdown, monthly, dailyTrend } });
};

module.exports = { getSummary, getAnalytics };
