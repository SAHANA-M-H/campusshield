/**
 * seed.js — Creates demo users on first server start.
 *
 * Demo credentials:
 *   Admin:  admin@example.com  /  Admin@123
 *   User:   user@example.com   /  User@123
 *
 * Run standalone:  node src/config/seed.js
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });

const mongoose = require("mongoose");
const User = require("../models/User");

const DEMO_USERS = [
  {
    name: "Admin",
    email: "admin@example.com",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Demo User",
    email: "user@example.com",
    password: "User@123",
    role: "user",
  },
];

async function seedDemoUsers() {
  for (const demo of DEMO_USERS) {
    const exists = await User.findOne({ email: demo.email });
    if (!exists) {
      await User.create(demo);
      console.log(`🌱 Demo user created: ${demo.email}`);
    }
  }
}

// Allow running as a standalone script
if (require.main === module) {
  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/campusshield";
  mongoose
    .connect(mongoUri)
    .then(async () => {
      console.log("Connected to MongoDB for seeding…");
      await seedDemoUsers();
      console.log("Seeding complete.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seeding failed:", err.message);
      process.exit(1);
    });
}

module.exports = { seedDemoUsers };
