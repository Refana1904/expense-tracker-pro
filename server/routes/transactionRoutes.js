const express = require("express");
const {
  createTransaction,
  getTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactions,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Every transaction route requires a logged-in user.
router.use(protect);

router.route("/").get(getTransactions).post(createTransaction);
// "/export" must be declared before "/:id", otherwise "export" would be treated as an ID.
router.get("/export", exportTransactions);
router.route("/:id").get(getTransaction).put(updateTransaction).delete(deleteTransaction);

module.exports = router;
