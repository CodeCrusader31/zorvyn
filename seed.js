require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const existing = await User.findOne({ email: 'admin@zorvyn.com' });
    if (existing) {
      console.log('ℹ️  Admin user already exists. Skipping seed.');
      return;
    }

    const passwordHash = await bcrypt.hash('Admin@123', 12);
    await User.create({
      name: 'System Admin',
      email: 'admin@zorvyn.com',
      passwordHash,
      role: 'admin',
      status: 'active',
    });

    console.log('✅ Default admin created:');
    // console.log('   Email   : admin@zorvyn.com');
    // console.log('   Password: Admin@123');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
};

seed();
