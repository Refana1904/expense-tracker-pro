# Expense Tracker Pro

A full-stack personal finance manager built with the **MERN stack**. Users register, log in, record income and expenses, search and filter transactions, track a monthly budget, and analyse spending through interactive charts. Every user can only see their own data.

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, Recharts, Lucide React, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas via Mongoose |
| Auth | JWT + bcryptjs |
## Application Screenshots

### Login
![Login Page](docs/screenshots/login.png)

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Transactions
![Transactions](docs/screenshots/transaction.png)

### Analytics
![Analytics](docs/screenshots/analytics.png)

### Profile
![Profile](docs/screenshots/profile.png)

### Add Transaction
![Add Transaction](docs/screenshots/add_transaction.png)

## Features

- **Authentication:** register, login, logout, JWT sessions, protected frontend routes and API endpoints, duplicate-email prevention, validation and clear error messages.
- **Dashboard:** total income, total expenses, balance, this month's expenses, recent transactions, income-vs-expense bar chart, category pie chart.
- **Transactions (CRUD):** add, list, edit (pre-filled form), delete (with confirmation dialog).
- **Search and filters:** title search, income/expense, category, date range, sort (newest, oldest, highest, lowest), pagination.
- **Analytics:** pie (expenses by category), bar (monthly income vs expenses, 3/6/12 months), line (daily spending, last 30 days).
- **Extras:** monthly budget with progress bar and warnings at 80% and 100%, CSV export (respects filters), light/dark mode.
- **UI:** sidebar navigation, responsive (mobile, tablet, desktop), loading spinners, empty states, toasts, form validation.

## Project structure

```
expense-tracker-pro/
├── server/
│   ├── config/db.js              # Mongoose connection (uses MONGO_URI)
│   ├── controllers/              # auth, transaction, dashboard logic
│   ├── middleware/               # JWT protect, error handling
│   ├── models/                   # User, Transaction
│   ├── routes/                   # route definitions
│   ├── utils/                    # validators, categories, AppError
│   ├── tests/api.test.js         # automated API tests
│   ├── .env.example
│   └── server.js
└── client/
    ├── src/
    │   ├── components/           # Sidebar, Navbar, SummaryCard, TransactionForm, TransactionList, Charts, ...
    │   ├── pages/                # Login, Register, Dashboard, Transactions, AddTransaction, Analytics, Profile
    │   ├── context/              # AuthContext, ThemeContext, ToastContext
    │   ├── services/api.js       # central Axios instance
    │   └── utils/                # constants, formatting helpers
    ├── .env.example
    └── vercel.json
```

## 1. Set up MongoDB Atlas

1. Open your Atlas project and your cluster.
2. **Database Access → Add New Database User.** Choose a username and password. Prefer letters and digits; special characters must be URL-encoded in the connection string.
3. **Network Access → Add IP Address.** For local development click "Add Current IP Address". For deployment you need Render to reach Atlas (see step 5 below).
4. **Connect → Drivers.** Copy the connection string, which looks like
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
   Insert a database name before the `?`: `.../expense-tracker-pro?retryWrites=...`. Atlas creates the database and collections automatically on first write.

## 2. Install and configure

```bash
# Backend
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `server/.env`:

```
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/expense-tracker-pro?retryWrites=true&w=majority
JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

```bash
# Frontend
cd ../client
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
```

## 3. Run

Use two terminals.

```bash
# Terminal 1 (backend, http://localhost:5000)
cd server
npm run dev

# Terminal 2 (frontend, http://localhost:5173)
cd client
npm run dev
```

You should see `MongoDB connected: ...` in the backend terminal. Open http://localhost:5173 and register an account.

## 4. API documentation

All routes except register/login need the header `Authorization: Bearer <token>`. Errors look like `{ "success": false, "message": "...", "errors": [...] }`.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` → token + user | 201 |
| POST | `/api/auth/login` | `{ email, password }` → token + user | 200 |
| GET | `/api/auth/me` | Current user | 200 |
| PUT | `/api/auth/profile` | `{ name?, monthlyBudget? }` | 200 |
| POST | `/api/transactions` | `{ title, amount, type, category, date, description? }` | 201 |
| GET | `/api/transactions` | Query: `search, type, category, startDate, endDate, sort, page, limit` | 200 |
| GET | `/api/transactions/export` | CSV file (same filters) | 200 |
| GET | `/api/transactions/:id` | One transaction | 200 |
| PUT | `/api/transactions/:id` | Full update (same body as POST) | 200 |
| DELETE | `/api/transactions/:id` | Delete | 200 |
| GET | `/api/dashboard/summary` | Totals, balance, month expenses, budget, recent 5 | 200 |
| GET | `/api/dashboard/analytics?months=6` | Category breakdown, monthly series, 30-day trend | 200 |

Status codes used: 400 validation, 401 not authenticated or bad credentials, 403 CORS, 404 not found (including other users' records), 409 duplicate email.

## 5. Testing

### Automated API tests

```bash
cd server
npm test
```

- **Offline checks** (7 tests) need no database: health route, 404 handling, 401 without or with an invalid token, input validation.
- **Database checks** (18 tests) run when `MONGO_URI` is set in `server/.env`. They cover registration, hashed password storage, duplicate email, login and invalid login, JWT access, adding income and expenses, validation failures, edit, delete, dashboard maths, analytics, search/filters/sorting/pagination, CSV export, **user data isolation** (user B cannot read, edit or delete user A's records), and profile updates.

The tests only create users with emails ending in `@expense-test.example` and delete them and their transactions afterwards. Your real data is not touched, but they do write to the database in `MONGO_URI`. If you prefer, use a separate database name (for example `expense-tracker-pro-test`) in a different `.env`.

### Manual checklist

1. Register, then log out and log in again; try a wrong password and a duplicate email.
2. Add an income and a few expenses; edit one; delete one (confirm dialog appears).
3. Check the dashboard: balance = income − expenses; charts update.
4. On Transactions, try search, type, category, date range and each sort option; export CSV.
5. Set a monthly budget on Profile and add expenses until the warning appears.
6. Register a second account and confirm it sees none of the first account's data.
7. Resize the browser (or use DevTools device mode) to phone width; toggle dark mode.

## 6. Deployment

Suggested: **GitHub** (source), **MongoDB Atlas** (database), **Render** (backend), **Vercel** (frontend). Nothing has been deployed by this project; follow these steps yourself.

### GitHub

```bash
cd expense-tracker-pro
git init
git add .
git commit -m "Initial commit: Expense Tracker Pro"
git branch -M main
git remote add origin https://github.com/<your-username>/expense-tracker-pro.git
git push -u origin main
```

Before pushing, run `git status` and confirm no `.env` file is listed (both `.gitignore` files exclude it). If you ever committed a real password, change it in Atlas.

### Backend on Render

1. Render → New → **Web Service** → connect the GitHub repo.
2. Root Directory: `server`. Build Command: `npm install`. Start Command: `npm start`.
3. Environment variables: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `NODE_ENV=production`, `CLIENT_URL=https://<your-app>.vercel.app` (add it after the frontend is deployed; no trailing slash).
4. After deploy, open `https://<service>.onrender.com/api/health`. Free Render services sleep when idle, so the first request can take around 30 seconds.

### Atlas network access for production

Render's free tier has no fixed outbound IP, so in Atlas → Network Access add `0.0.0.0/0` (allow from anywhere). This is acceptable for a student project because the database is still protected by its username and password, so use a strong password and a database user with access only to this database. Production setups use a fixed-IP or private-networking option instead.

### Frontend on Vercel

1. Vercel → Add New → Project → import the repo.
2. Root Directory: `client`. Framework: Vite (auto-detected).
3. Environment variable: `VITE_API_URL=https://<service>.onrender.com/api`.
4. Deploy. `client/vercel.json` rewrites all paths to `index.html` so page refreshes on routes like `/transactions` work.
5. Copy the Vercel URL into `CLIENT_URL` on Render and redeploy the backend. Without this, the browser blocks API calls (CORS).

## Implementation decisions (for interviews)

- **Ownership checks:** every transaction query includes `user: req.user._id`, and single-record lookups use `findOne({ _id, user })`. Someone else's record therefore returns 404, which does not reveal that it exists.
- **Password safety:** the `password` field has `select: false`, is hashed in a Mongoose `pre('save')` hook, and responses use `user.toPublic()`. Login returns the same message for unknown email and wrong password.
- **Validation twice:** the frontend validates for fast feedback; the backend validates again (`utils/validators.js`) because the API can be called without the UI. Mongoose schema rules are a third safety net.
- **Dates in UTC:** `YYYY-MM-DD` values are stored as UTC midnight and formatted in UTC, which avoids off-by-one-day bugs across time zones.
- **Aggregation pipelines:** dashboard totals and charts use MongoDB `$group` rather than loading everything into Node, and missing months or days are filled with zeros so charts have no gaps.
- **Central error handler:** controllers throw `AppError`; one middleware turns it, Mongoose errors, bad JSON and duplicate keys into consistent JSON responses. Express 5 forwards async errors automatically, so no try/catch is needed in each controller.
- **CSV export** escapes quotes and prefixes cells starting with `=`, `+`, `-`, `@` to prevent spreadsheet formula injection.
- **Search** escapes regex characters so users cannot send expensive or malformed patterns.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Could not connect to MongoDB` | Check `MONGO_URI`, the database user's password (URL-encode special characters), and that your IP is in Atlas Network Access. |
| `JWT_SECRET is not defined` | Add it to `server/.env`. |
| Browser shows a CORS error | `CLIENT_URL` on the backend must exactly match the frontend origin (scheme and host, no trailing slash). |
| Frontend calls `localhost` in production | Set `VITE_API_URL` in Vercel, then **redeploy** (Vite bakes it in at build time). |
| 404 on page refresh (Vercel) | Make sure `client/vercel.json` is present. |
