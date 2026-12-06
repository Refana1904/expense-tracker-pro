require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const AppError = require("./utils/AppError");

const app = express();
app.disable("x-powered-by");

// CORS: only the frontend URL(s) listed in CLIENT_URL (comma separated) may call this API.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // No origin = tools like curl/Postman or same-origin requests.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new AppError(`Origin ${origin} is not allowed by CORS`, 403));
    },
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.send("Expense Tracker Pro API is running!");
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Backend server is working successfully!" });
});

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not defined. Add it to your .env file.");
    process.exit(1);
  }
  try {
    await connectDB();
  } catch (err) {
    console.error(`Could not connect to MongoDB: ${err.message}`);
    console.error("Check MONGO_URI, your database user's password, and that your IP is allowed in Atlas > Network Access.");
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

// Only start listening when run directly (`node server.js`); tests import `app` instead.
if (require.main === module) start();

module.exports = app;
