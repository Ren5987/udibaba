import 'dotenv/config';
import mongoose from 'mongoose';

const email = String(process.argv[2] || '').trim().toLowerCase();
if (!email) {
  console.error('Usage: node makeAdmin.js your@email.com');
  process.exit(1);
}
if (!process.env.DATABASE) throw new Error('Set DATABASE in backend/.env');

await mongoose.connect(process.env.DATABASE);
// Raw collection on purpose: old documents do not match the schema, so Mongoose validation would reject them
const users = mongoose.connection.collection('users');

const target = await users.findOne({ email });
if (!target) {
  console.error(`No user with the email "${email}". Check it in Atlas and try again.`);
  await mongoose.disconnect();
  process.exit(1);
}

// 1. Old accounts used "username". This app uses "name".
const names = await users.updateMany(
  { name: null },
  [{ $set: { name: { $ifNull: ['$username', '$email'] } } }, { $unset: 'username' }]
);

// 2. "role" must be text. Old numeric roles (0, 1) become "customer".
const roles = await users.updateMany(
  { role: { $nin: ['customer', 'retailer', 'wholesaler', 'manufacturer'] } },
  { $set: { role: 'customer' } }
);

// 3. Admin flag: 0 for everyone else, 1 for this email
await users.updateMany({ email: { $ne: email } }, { $set: { admin: 0 } });
await users.updateOne({ email }, { $set: { admin: 1 } });

console.log(`Names fixed: ${names.modifiedCount}`);
console.log(`Roles fixed: ${roles.modifiedCount}`);
console.log(`${email} is now the admin (admin: 1). All other users have admin: 0.`);

await mongoose.disconnect();