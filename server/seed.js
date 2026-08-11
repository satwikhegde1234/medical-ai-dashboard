require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  const accounts = [
    { name: "Demo Doctor", email: "doctor@demo.com", password: "Doctor@123", role: "doctor" },
    { name: "Demo Admin", email: "admin@demo.com", password: "Admin@123", role: "admin" }
  ];

  for (const item of accounts) {
    const password = await bcrypt.hash(item.password, 10);
    await User.findOneAndUpdate(
      { email: item.email },
      { ...item, password },
      { upsert: true, new: true }
    );
  }

  console.log("Demo users created/updated.");
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
