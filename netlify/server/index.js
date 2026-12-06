
const app = require("../../server/server");
const connectDB = require("../../server/config/db");

const start = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  await connectDB();

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Expense Tracker Pro running on port ${PORT}`);
  });
};

start().catch((error) => {
  console.error("Backend startup failed:", error);
  process.exit(1);
});
