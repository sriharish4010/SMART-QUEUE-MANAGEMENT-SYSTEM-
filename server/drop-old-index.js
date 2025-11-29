const mongoose = require('mongoose');
require('dotenv').config();

async function dropOldIndex() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('appointments');

    // Get all indexes
    const indexes = await collection.indexes();
    console.log('Current indexes:', indexes.map(idx => idx.name));

    // Drop the old tokenNumber_1 unique index
    try {
      await collection.dropIndex('tokenNumber_1');
      console.log('✅ Dropped old tokenNumber_1 unique index');
    } catch (error) {
      if (error.code === 27) {
        console.log('ℹ️  Index tokenNumber_1 does not exist (already dropped)');
      } else {
        throw error;
      }
    }

    // The compound index will be created automatically when the model is loaded
    // Let's verify by loading the model
    require('./models/Appointment');
    
    // Wait a moment for index creation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Check new indexes
    const newIndexes = await collection.indexes();
    console.log('New indexes:', newIndexes.map(idx => idx.name));
    
    console.log('✅ Index migration complete!');
    process.exit(0);
  } catch (error) {
    console.error('Error migrating indexes:', error);
    process.exit(1);
  }
}

dropOldIndex();
