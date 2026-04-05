require('dotenv').config();
const mongoose = require('mongoose');
const { User } = require('./models/User');
const { Transaction, CATEGORIES } = require('./models/Transaction');
const connectDB = require('./config/db');

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(2));

const seed = async () => {
  await connectDB();

  console.log('Clearing existing data...');
  await User.deleteMany({});
  await Transaction.deleteMany({});

  console.log('Creating demo users...');
  const users = await User.create([
    {
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      role: 'admin',
      status: 'active',
    },
    {
      name: 'Analyst User',
      email: 'analyst@example.com',
      password: 'analyst123',
      role: 'analyst',
      status: 'active',
    },
    {
      name: 'Viewer User',
      email: 'viewer@example.com',
      password: 'viewer123',
      role: 'viewer',
      status: 'active',
    },
  ]);

  console.log(`✓ Created ${users.length} demo users`);

  console.log('Creating sample transactions...');
  const transactions = [];

  // Create 30 sample transactions across different categories
  for (let i = 0; i < 30; i++) {
    const isIncome = Math.random() > 0.6;
    const type = isIncome ? 'income' : 'expense';
    const amount = isIncome ? randFloat(500, 5000) : randFloat(10, 500);
    const date = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000); // Last 90 days

    transactions.push({
      amount,
      type,
      category: rand(CATEGORIES),
      date,
      notes: `Sample ${type} transaction #${i + 1}`,
      createdBy: rand(users)._id,
      status: 'completed',
    });
  }

  await Transaction.insertMany(transactions);
  console.log(`✓ Created ${transactions.length} sample transactions`);

  console.log('\nDatabase seeded successfully!\n');
  console.log('Demo Users:');
  console.log('  Email: admin@example.com | Password: admin123 | Role: admin');
  console.log('  Email: analyst@example.com | Password: analyst123 | Role: analyst');
  console.log('  Email: viewer@example.com | Password: viewer123 | Role: viewer');

  mongoose.connection.close();
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
