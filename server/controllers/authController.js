const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { validateRegister, validateLogin } = require("../utils/validators");

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// POST /api/auth/register
const register = async (req, res) => {
  validateRegister(req.body);

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  // The password is hashed by the pre-save hook in the User model.
  const user = await User.create({ name, email, password: req.body.password });

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    token: generateToken(user._id),
    user: user.toPublic(),
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  validateLogin(req.body);

  const email = req.body.email.trim().toLowerCase();
  // password has select:false, so we must ask for it explicitly here.
  const user = await User.findOne({ email }).select("+password");

  // Same message for "unknown email" and "wrong password" so attackers cannot discover which emails exist.
  if (!user || !(await user.matchPassword(req.body.password))) {
    throw new AppError("Invalid email or password", 401);
  }

  res.json({
    success: true,
    message: "Logged in successfully",
    token: generateToken(user._id),
    user: user.toPublic(),
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
};

// PUT /api/auth/profile  (update name and/or monthly budget)
const updateProfile = async (req, res) => {
  const { name, monthlyBudget } = req.body;

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 50) {
      throw new AppError("Name must be between 2 and 50 characters", 400);
    }
    req.user.name = name.trim();
  }

  if (monthlyBudget !== undefined) {
    const budget = Number(monthlyBudget);
    if (monthlyBudget === "" || !Number.isFinite(budget) || budget < 0 || budget > 1000000000) {
      throw new AppError("Monthly budget must be a number of 0 or more", 400);
    }
    req.user.monthlyBudget = Math.round(budget * 100) / 100;
  }

  await req.user.save();
  res.json({ success: true, message: "Profile updated", user: req.user.toPublic() });
};

module.exports = { register, login, getMe, updateProfile };
