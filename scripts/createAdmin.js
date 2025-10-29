const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import the User model
const User = require('../models/User');

const createAdminUser = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB successfully');
    
    // Admin user data
    const adminData = {
      email: 'ashwinmin14@gmail.com',
      password: 'Admin123!',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isAdmin: true,
      isVerified: true,
      twoFactorEnabled: true
    };
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminData.email });
    
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists!');
      console.log('📧 Email:', adminData.email);
      console.log('🔑 Password: Admin123!');
      console.log('👤 Role:', existingAdmin.role);
      console.log('🔒 Admin Status:', existingAdmin.isAdmin);
      return;
    }
    
    // Create admin user
    console.log('👤 Creating admin user...');
    const adminUser = new User(adminData);
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('');
    console.log('🎉 Admin Account Details:');
    console.log('=' .repeat(40));
    console.log('📧 Email: ashwinmn14@gmail.com');
    console.log('🔑 Password: Admin123!');
    console.log('👤 Role: admin');
    console.log('🔒 Admin Status: true');
    console.log('✅ Verified: true');
    console.log('🛡️  2FA Enabled: true');
    console.log('🆔 User ID:', adminUser._id);
    console.log('=' .repeat(40));
    console.log('');
    console.log('💡 You can now login with these credentials and access the admin dashboard!');
    console.log('🔗 Admin Dashboard URL: http://localhost:5173/admin');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    
    if (error.code === 11000) {
      console.error('💡 Admin user with this email already exists');
    }
    
    process.exit(1);
  } finally {
    // Close the database connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n⚠️  Process interrupted. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Process terminated. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

// Run the admin creation script
console.log('🔧 Starting admin user creation script...');
console.log('📍 Environment:', process.env.NODE_ENV || 'development');
console.log('🔗 MongoDB URI:', process.env.MONGODB_URI ? 'Connected' : 'Not configured');
console.log('');

createAdminUser();