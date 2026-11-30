import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pitchconnect';

async function seed() {
  console.log('Connecting to:', MONGODB_URI);
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connection established successfully.');
    await mongoose.disconnect();
    console.log('Done.');
  } catch (err) {
    console.error('Seed connection notice:', err.message);
  }
}

seed();
