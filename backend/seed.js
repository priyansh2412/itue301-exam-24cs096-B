require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    // Seed Doctors (at least 3, one with isAvailable: false)
    const doctorsData = [
      {
        name: 'Dr. Aarav Mehta',
        specialization: 'Cardiology',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Sneha Patel',
        specialization: 'Dermatology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Vikram Joshi',
        specialization: 'Orthopedics',
        consultationFee: 650,
        isAvailable: true,
      },
      {
        name: 'Dr. Nisha Desai',
        specialization: 'Neurology',
        consultationFee: 1000,
        isAvailable: false,
      },
    ];

    for (const doc of doctorsData) {
      await Doctor.findOneAndUpdate(
        { name: doc.name, specialization: doc.specialization },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }

    // Seed Doctor user account (created directly in DB since /register only creates patients)
    const doctorPasswordHash = await bcrypt.hash('doctor123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        $set: {
          name: 'Dr. Aarav Mehta',
          email: 'doctor@medislot.com',
          password: doctorPasswordHash,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    // Seed sample Patient account for quick testing
    const patientPasswordHash = await bcrypt.hash('patient123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        $set: {
          name: 'Priyansh Sukhadia',
          email: 'patient@medislot.com',
          password: patientPasswordHash,
          phone: '9123456789',
          role: 'patient',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Seed completed: 4 doctors (1 unavailable), 1 doctor user, 1 patient user.');
    await mongoose.disconnect();
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seedDatabase();
