// Automated API tests (Node's built-in test runner, no extra dependencies).
//
//   npm test
//
// Tests in "Offline checks" never touch the database.
// Tests in "Database checks" need MONGO_URI (your Atlas cluster) and JWT_SECRET in .env.
// They only create throwaway users with random emails and delete them (and their data) at the end.

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-for-offline-checks";
require("dotenv").config();

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const app = require("../server");
const connectDB = require("../config/db");
const User = require("../models/User");
const Transaction = require("../models/Transaction");

const HAS_DB = Boolean(process.env.MONGO_URI);
let server;
let base;

const call = async (method, path, { body, token } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON (e.g. CSV) */
  }
  return { status: res.status, json, text, headers: res.headers };
};

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  if (HAS_DB) await connectDB();
});

after(async () => {
  server.close();
  if (HAS_DB) {
    const users = await User.find({ email: /@expense-test\.example$/ }).select("_id");
    const ids = users.map((u) => u._id);
    await Transaction.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    await mongoose.disconnect();
  }
});

describe("Offline checks (no database needed)", () => {
  test("health route works", async () => {
    const r = await call("GET", "/api/health");
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
  });

  test("unknown route returns 404 JSON", async () => {
    const r = await call("GET", "/api/nope");
    assert.equal(r.status, 404);
    assert.equal(r.json.success, false);
  });

  test("protected routes reject requests without a token (401)", async () => {
    for (const path of ["/api/auth/me", "/api/transactions", "/api/dashboard/summary", "/api/dashboard/analytics"]) {
      const r = await call("GET", path);
      assert.equal(r.status, 401, path);
    }
  });

  test("protected routes reject an invalid JWT (401)", async () => {
    const r = await call("GET", "/api/transactions", { token: "not.a.real.token" });
    assert.equal(r.status, 401);
  });

  test("register validation: bad name, email and password (400)", async () => {
    const r = await call("POST", "/api/auth/register", { body: { name: "A", email: "bad", password: "123" } });
    assert.equal(r.status, 400);
    assert.equal(r.json.errors.length, 3);
  });

  test("login validation: missing fields (400)", async () => {
    const r = await call("POST", "/api/auth/login", { body: {} });
    assert.equal(r.status, 400);
  });

  test("malformed JSON body returns 400", async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(res.status, 400);
  });
});

describe("Database checks (need MONGO_URI)", { skip: !HAS_DB && "MONGO_URI not set" }, () => {
  const stamp = Date.now();
  const userA = { name: "Test User A", email: `a-${stamp}@expense-test.example`, password: "secret123" };
  const userB = { name: "Test User B", email: `b-${stamp}@expense-test.example`, password: "secret456" };
  let tokenA;
  let tokenB;
  let salaryId;
  let foodId;

  const isoDay = (offsetDays = 0) => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + offsetDays)).toISOString().slice(0, 10);
  };
  const firstOfThisMonth = () => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
  };
  const lastMonth = () => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 15)).toISOString().slice(0, 10);
  };

  test("1. registers a user and never returns the password", async () => {
    const r = await call("POST", "/api/auth/register", { body: userA });
    assert.equal(r.status, 201);
    assert.ok(r.json.token);
    assert.equal(r.json.user.email, userA.email);
    assert.equal(r.json.user.password, undefined);
    tokenA = r.json.token;
    const b = await call("POST", "/api/auth/register", { body: userB });
    tokenB = b.json.token;
  });

  test("2. stores a hashed password, not plain text", async () => {
    const stored = await User.findOne({ email: userA.email }).select("+password");
    assert.notEqual(stored.password, userA.password);
    assert.ok(stored.password.startsWith("$2"));
  });

  test("3. rejects duplicate email (409), even with different letter case", async () => {
    const r = await call("POST", "/api/auth/register", { body: { ...userA, email: userA.email.toUpperCase() } });
    assert.equal(r.status, 409);
  });

  test("4. logs in with correct credentials", async () => {
    const r = await call("POST", "/api/auth/login", { body: { email: userA.email, password: userA.password } });
    assert.equal(r.status, 200);
    assert.ok(r.json.token);
  });

  test("5. handles invalid login (wrong password, unknown email) with 401", async () => {
    const wrong = await call("POST", "/api/auth/login", { body: { email: userA.email, password: "wrongpass" } });
    const unknown = await call("POST", "/api/auth/login", { body: { email: `nobody-${stamp}@expense-test.example`, password: "x12345" } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.json.message, unknown.json.message);
  });

  test("6. JWT gives access to /api/auth/me", async () => {
    const r = await call("GET", "/api/auth/me", { token: tokenA });
    assert.equal(r.status, 200);
    assert.equal(r.json.user.email, userA.email);
    assert.equal(r.json.user.password, undefined);
  });

  test("7. adds an income transaction", async () => {
    const r = await call("POST", "/api/transactions", {
      token: tokenA,
      body: { title: "Monthly salary", amount: 5000, type: "income", category: "Salary", date: firstOfThisMonth() },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.transaction.amount, 5000);
    salaryId = r.json.transaction._id;
  });

  test("8. adds expense transactions", async () => {
    const food = await call("POST", "/api/transactions", {
      token: tokenA,
      body: { title: "Groceries", amount: "1200.50", type: "expense", category: "Food", date: isoDay(0), description: "Weekly shop" },
    });
    assert.equal(food.status, 201);
    foodId = food.json.transaction._id;
    await call("POST", "/api/transactions", {
      token: tokenA,
      body: { title: "Bus pass", amount: 300, type: "expense", category: "Transportation", date: isoDay(0) },
    });
    await call("POST", "/api/transactions", {
      token: tokenA,
      body: { title: "Old textbook", amount: 800, type: "expense", category: "Education", date: lastMonth() },
    });
  });

  test("9. rejects invalid transactions (400)", async () => {
    const bad = [
      { title: "", amount: 10, type: "expense", category: "Food", date: isoDay(0) },
      { title: "x", amount: -5, type: "expense", category: "Food", date: isoDay(0) },
      { title: "x", amount: 0, type: "expense", category: "Food", date: isoDay(0) },
      { title: "x", amount: 10, type: "gift", category: "Food", date: isoDay(0) },
      { title: "x", amount: 10, type: "expense", category: "Salary", date: isoDay(0) }, // income category on expense
      { title: "x", amount: 10, type: "expense", category: "Food", date: "not-a-date" },
    ];
    for (const body of bad) {
      const r = await call("POST", "/api/transactions", { token: tokenA, body });
      assert.equal(r.status, 400, JSON.stringify(body));
    }
  });

  test("10. edits a transaction", async () => {
    const r = await call("PUT", `/api/transactions/${foodId}`, {
      token: tokenA,
      body: { title: "Groceries (updated)", amount: 1000, type: "expense", category: "Food", date: isoDay(0), description: "" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.json.transaction.title, "Groceries (updated)");
    assert.equal(r.json.transaction.amount, 1000);
    const again = await call("GET", `/api/transactions/${foodId}`, { token: tokenA });
    assert.equal(again.json.transaction.amount, 1000);
  });

  test("11. dashboard summary calculations are correct", async () => {
    // income 5000; expenses 1000 + 300 + 800 = 2100; this month's expenses 1300
    await call("PUT", "/api/auth/profile", { token: tokenA, body: { monthlyBudget: 2000 } });
    const r = await call("GET", "/api/dashboard/summary", { token: tokenA });
    assert.equal(r.status, 200);
    const s = r.json.summary;
    assert.equal(s.totalIncome, 5000);
    assert.equal(s.totalExpenses, 2100);
    assert.equal(s.balance, 2900);
    assert.equal(s.currentMonthExpenses, 1300);
    assert.equal(s.budget.percentUsed, 65);
    assert.equal(s.transactionCount, 4);
    assert.equal(s.recentTransactions.length, 4);
  });

  test("12. analytics returns category, monthly and daily data", async () => {
    const r = await call("GET", "/api/dashboard/analytics?months=6", { token: tokenA });
    assert.equal(r.status, 200);
    const a = r.json.analytics;
    const food = a.categoryBreakdown.find((c) => c.category === "Food");
    assert.equal(food.total, 1000);
    assert.equal(a.monthly.length, 6);
    const current = a.monthly[a.monthly.length - 1];
    assert.equal(current.income, 5000);
    assert.equal(current.expense, 1300);
    assert.equal(a.dailyTrend.length, 30);
    const bad = await call("GET", "/api/dashboard/analytics?months=99", { token: tokenA });
    assert.equal(bad.status, 400);
  });

  test("13. search, type, category, date range and sort filters work", async () => {
    const list = (qs) => call("GET", `/api/transactions?${qs}`, { token: tokenA });

    assert.equal((await list("")).json.total, 4);
    assert.equal((await list("search=grocer")).json.total, 1);
    assert.equal((await list("search=" + encodeURIComponent("(.*)"))).json.total, 0); // regex characters are escaped
    assert.equal((await list("type=income")).json.total, 1);
    assert.equal((await list("type=expense")).json.total, 3);
    assert.equal((await list("category=Education")).json.total, 1);
    assert.equal((await list(`startDate=${firstOfThisMonth()}&endDate=${isoDay(0)}`)).json.total, 3);
    assert.equal((await list(`endDate=${lastMonth()}`)).json.total, 1);

    const newest = (await list("sort=newest")).json.transactions.map((t) => t.date);
    assert.deepEqual(newest, [...newest].sort().reverse());
    const oldest = (await list("sort=oldest")).json.transactions.map((t) => t.date);
    assert.deepEqual(oldest, [...oldest].sort());
    const high = (await list("sort=highest")).json.transactions.map((t) => t.amount);
    assert.deepEqual(high, [...high].sort((x, y) => y - x));
    const low = (await list("sort=lowest")).json.transactions.map((t) => t.amount);
    assert.deepEqual(low, [...low].sort((x, y) => x - y));

    const page = (await list("limit=2&page=2")).json;
    assert.equal(page.count, 2);
    assert.equal(page.pages, 2);
    assert.equal((await list("sort=weird")).status, 400);
    assert.equal((await list("type=weird")).status, 400);
    assert.equal((await list("startDate=2030-01-01&endDate=2020-01-01")).status, 400);
  });

  test("14. exports a CSV file", async () => {
    const r = await call("GET", "/api/transactions/export", { token: tokenA });
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type"), /text\/csv/);
    assert.ok(r.text.startsWith("Date,Title,Type,Category,Amount,Description"));
    assert.equal(r.text.split("\n").length, 5);
  });

  test("15. USER ISOLATION: user B cannot read, edit or delete user A's data", async () => {
    const get = await call("GET", `/api/transactions/${salaryId}`, { token: tokenB });
    assert.equal(get.status, 404);

    const put = await call("PUT", `/api/transactions/${salaryId}`, {
      token: tokenB,
      body: { title: "Hacked", amount: 1, type: "income", category: "Salary", date: isoDay(0) },
    });
    assert.equal(put.status, 404);

    const del = await call("DELETE", `/api/transactions/${salaryId}`, { token: tokenB });
    assert.equal(del.status, 404);

    const list = await call("GET", "/api/transactions", { token: tokenB });
    assert.equal(list.json.total, 0);

    const summary = await call("GET", "/api/dashboard/summary", { token: tokenB });
    assert.equal(summary.json.summary.totalIncome, 0);
    assert.equal(summary.json.summary.balance, 0);

    // The original must be untouched.
    const still = await call("GET", `/api/transactions/${salaryId}`, { token: tokenA });
    assert.equal(still.json.transaction.title, "Monthly salary");
  });

  test("16. invalid transaction IDs return 400, unknown IDs return 404", async () => {
    assert.equal((await call("GET", "/api/transactions/123", { token: tokenA })).status, 400);
    assert.equal((await call("GET", "/api/transactions/64b7f0f4f4f4f4f4f4f4f4f4", { token: tokenA })).status, 404);
  });

  test("17. deletes a transaction", async () => {
    const r = await call("DELETE", `/api/transactions/${foodId}`, { token: tokenA });
    assert.equal(r.status, 200);
    assert.equal((await call("GET", `/api/transactions/${foodId}`, { token: tokenA })).status, 404);
    const summary = await call("GET", "/api/dashboard/summary", { token: tokenA });
    assert.equal(summary.json.summary.totalExpenses, 1100);
    assert.equal(summary.json.summary.balance, 3900);
  });

  test("18. updates the profile and validates it", async () => {
    const ok = await call("PUT", "/api/auth/profile", { token: tokenA, body: { name: "Renamed User" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.user.name, "Renamed User");
    assert.equal((await call("PUT", "/api/auth/profile", { token: tokenA, body: { monthlyBudget: -5 } })).status, 400);
  });
});
