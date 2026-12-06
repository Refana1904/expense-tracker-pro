const mongoose = require("mongoose");

// Connects to MongoDB Atlas using the MONGO_URI environment variable.
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error(
      "MONGO_URI is not defined. Copy .env.example to .env and add your MongoDB Atlas connection string."
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000, // fail fast if Atlas is unreachable
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
