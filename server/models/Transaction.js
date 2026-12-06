const mongoose = require("mongoose");
const { TRANSACTION_TYPES, INCOME_CATEGORIES, EXPENSE_CATEGORIES } = require("../utils/categories");

const transactionSchema = new mongoose.Schema(
  {
    // Ownership: every transaction belongs to exactly one user.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },
    type: {
      type: String,
      required: [true, "Type is required"],
      enum: { values: TRANSACTION_TYPES, message: "Type must be either income or expense" },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES],
        message: "Invalid category",
      },
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot be more than 500 characters"],
      default: "",
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Speeds up the most common query: a user's transactions sorted by date.
transactionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);
