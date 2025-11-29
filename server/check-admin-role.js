const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const Admin = require('./models/Admin');

async function checkAdminRole() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const admins = await Admin.find({});
    
    console.log('\n📋 Admin Users in Database:');
    console.log('═'.repeat(60));
    
    if (admins.length === 0) {
      console.log('❌ No admin users found');
    } else {
      admins.forEach((admin, index) => {
        console.log(`\n${index + 1}. Admin Details:`);
        console.log(`   ID: ${admin._id}`);
        console.log(`   Username: ${admin.username}`);
        console.log(`   Email: ${admin.email}`);
        console.log(`   Role: ${admin.role || 'NOT SET ❌'}`);
        console.log(`   Hospital Code: ${admin.hospitalCode}`);
        console.log(`   Created: ${admin.createdAt}`);
      });
    }
    
    console.log('\n═'.repeat(60));
    
    // Check if any admin is missing the role
    const adminsWithoutRole = admins.filter(admin => !admin.role);
    if (adminsWithoutRole.length > 0) {
      console.log('\n⚠️  WARNING: Found admins without role set!');
      console.log('   Fixing now...');
      
      for (const admin of adminsWithoutRole) {
        admin.role = 'admin';
        await admin.save();
        console.log(`   ✅ Fixed role for ${admin.email}`);
      }
    }
    
    console.log('\n✅ Check complete!');
    console.log('💡 If your admin role was just fixed, please log out and log back in to get a new token.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

checkAdminRole();
