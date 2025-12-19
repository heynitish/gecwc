const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config(); // To load environment variables from .env file

// --- Script Configuration ---
// Get MongoDB connection string from environment variables
const MONGO_URI = process.env.MONGO_URI;

// Get user details from command-line arguments
const ADMIN_NAME = process.argv[2];
const ADMIN_EMAIL = process.argv[3];
const ADMIN_PASSWORD = process.argv[4];

// --- Main Function ---
const createAdmin = async () => {
  // 1. Validate input
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('❌ Error: Please provide name, email, and password.');
    console.log('Usage: node createAdmin.js "Admin Name" "admin@example.com" "password123"');
    process.exit(1);
  }

  // 2. Connect to the database
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
    process.exit(1);
  }

  try {
    // 3. Check if admin already exists
    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL, role: 'admin' });
    if (existingAdmin) {
      console.warn('⚠️ An admin with this email already exists.');
      mongoose.connection.close();
      process.exit(0);
    }

    // 4. Hash the password
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

    // 5. Create the new admin user
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: 'admin',
    });

    console.log('✅ Admin user created successfully!');
    console.log(`   - Name: ${ADMIN_NAME}`);
    console.log(`   - Email: ${ADMIN_EMAIL}`);

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
  } finally {
    // 6. Disconnect from the database
    await mongoose.connection.close();
    console.log('🔌 MongoDB Disconnected');
    process.exit(0);
  }
};

// --- Run the script ---
createAdmin();