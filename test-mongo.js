const mongoose = require('./server/node_modules/mongoose');
require('dotenv').config({ path: './server/.env' });

const uri = process.env.MONGO_URI;

console.log('Testing MongoDB Connection...');
console.log('Connection String:', uri ? 'Found' : 'NOT FOUND');
console.log('URI starts with:', uri ? uri.substring(0, 20) + '...' : 'N/A');

mongoose.connect(uri)
  .then(() => {
    console.log('✅ SUCCESS! MongoDB connected!');
    process.exit(0);
  })
  .catch((err) => {
    console.log('❌ ERROR connecting to MongoDB:');
    console.error(err.message);
    process.exit(1);
  });

setTimeout(() => {
  console.log('⏱️ Connection timeout after 30 seconds');
  process.exit(1);
}, 30000);
