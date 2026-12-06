const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    minlength: [2, "Name must be at least 2 characters long"],
    maxlength: [50, "Name cannot be more than 50 characters"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true, // creates a unique index in MongoDB
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please provide a valid email address"],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters long"],
    select: false, // never returned by queries unless explicitly requested
  },
  // Optional feature: monthly spending limit. 0 means "no budget set".
  monthlyBudget: {
    type: Number,
    default: 0,
    min: [0, "Budget cannot be negative"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash the password before saving, only when it was set or changed.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// The only shape of a user that is ever sent to the client (no password).
userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    monthlyBudget: this.monthlyBudget,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model("User", userSchema);
