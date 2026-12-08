require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const SEED_DOCTORS = [
  {
    name: 'Dr. Sharma',
    specialization: 'General Physician',
    consultationFee: 700,
    isAvailable: true,
    linkedEmail: 'doctor@medislot.com',
  },
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
    linkedEmail: 'doctor@medislot.in',
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Nair',
    specialization: 'Orthopedics',
    consultationFee: 950,
    isAvailable: false,
  },
  {
    name: 'Dr. Vikram Shah',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
];

async function seedDatabase() {
  await connectDB();

  try {
    // Sync schema indexes across collections
    await User.syncIndexes();
    await Doctor.syncIndexes();
    await Appointment.syncIndexes();

    // Upsert test patient and doctor-role accounts safely (idempotent)
    const patientPasswordHash = await bcrypt.hash('Patient@123', 10);
    const doctorPasswordHash = await bcrypt.hash('Doctor@123', 10);

    const seedUsers = [
      {
        name: 'Aarav Patel',
        email: 'patient@medislot.in',
        password: patientPasswordHash,
        phone: '9876543210',
        role: 'patient',
      },
      {
        name: 'Dr. Sharma',
        email: 'doctor@medislot.com',
        password: doctorPasswordHash,
        phone: '9876543210',
        role: 'doctor',
      },
      {
        name: 'Dr. Ananya Mehta',
        email: 'doctor@medislot.in',
        password: doctorPasswordHash,
        phone: '9876543211',
        role: 'doctor',
      },
    ];

    let insertedUsers = 0;
    const usersByEmail = new Map();
    for (const userData of seedUsers) {
      let existingUser = await User.findOne({ email: userData.email });
      if (!existingUser) {
        existingUser = await User.create(userData);
        insertedUsers += 1;
      }
      usersByEmail.set(userData.email, existingUser);
    }

    // Upsert doctors safely and link doctor login accounts via userId
    let insertedDoctors = 0;
    for (const { linkedEmail, ...docData } of SEED_DOCTORS) {
      const linkedUser = linkedEmail ? usersByEmail.get(linkedEmail) : null;
      const existing = await Doctor.findOne({
        name: docData.name,
        specialization: docData.specialization,
      });

      if (!existing) {
        await Doctor.create({
          ...docData,
          ...(linkedUser ? { userId: linkedUser._id } : {}),
        });
        insertedDoctors += 1;
      } else if (linkedUser && !existing.userId) {
        existing.userId = linkedUser._id;
        await existing.save();
      }
    }

    const totalDoctors = await Doctor.countDocuments();
    const totalUsers = await User.countDocuments();

    console.log(
      `Seed complete: +${insertedDoctors} doctors (total: ${totalDoctors}), +${insertedUsers} users (total: ${totalUsers})`
    );
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
