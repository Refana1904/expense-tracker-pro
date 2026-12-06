const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");

// Protects routes: requires "Authorization: Bearer <token>" and attaches the user to req.user.
const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError("Not authorized, no token provided", 401);
  }

  const token = header.split(" ")[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(err.name === "TokenExpiredError" ? "Session expired, please log in again" : "Not authorized, invalid token", 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError("Not authorized, user no longer exists", 401);
  }

  req.user = user;
  next();
};

module.exports = { protect };
