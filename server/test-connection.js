const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.MONGO_URI;

console.log('\n🔍 Testing MongoDB Atlas Connection...\n');
console.log('Connection String:', uri ? '✅ Found in .env' : '❌ NOT FOUND');
console.log('First 50 chars:', uri ? uri.substring(0, 50) + '...' : 'N/A');
console.log('\n⏳ Attempting connection...\n');

mongoose.connect(uri)
  .then(() => {
    console.log('✅ ✅ ✅ SUCCESS! MongoDB Atlas connected! ✅ ✅ ✅\n');
    console.log('Your database is ready to use!');
    console.log('You can now start your application with: npm run dev\n');
    process.exit(0);
  })
  .catch((err) => {
    console.log('❌ ERROR connecting to MongoDB Atlas:\n');
    console.error('Error:', err.message);
    console.log('\n📋 Troubleshooting steps:');
    console.log('1. Check if 0.0.0.0/0 is in MongoDB Atlas Network Access');
    console.log('2. Verify your username/password in .env file');
    console.log('3. Ensure your cluster is Active in MongoDB Atlas');
    console.log('4. Try disabling VPN or antivirus temporarily\n');
    process.exit(1);
  });

// Timeout after 30 seconds
setTimeout(() => {
  console.log('⏱️ Connection timeout after 30 seconds');
  console.log('This usually means:');
  console.log('- Firewall is blocking MongoDB Atlas');
  console.log('- DNS resolution issues');
  console.log('- Network/VPN interference\n');
  process.exit(1);
}, 30000);
