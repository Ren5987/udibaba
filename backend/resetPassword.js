import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const email = String(process.argv[2] || '').trim().toLowerCase();
const password = String(process.argv[3] || '');

if (!email || password.length < 8) {
  console.log('Usage: node resetPassword.js your@email.com NewPassword123');
  console.log('The password needs at least 8 characters.');
  process.exit(1);
}
if (!process.env.DATABASE) throw new Error('Set DATABASE in backend/.env');

await mongoose.connect(process.env.DATABASE);
const result = await mongoose.connection.collection('users').updateOne(
  { email },
  { $set: { password: await bcrypt.hash(password, 10) } }
);

console.log(result.matchedCount
  ? `Password changed for ${email}. You can sign in now.`
  : `No user with the email "${email}". Check the spelling in Atlas.`);

await mongoose.disconnect();