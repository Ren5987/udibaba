import 'dotenv/config';
import mongoose from 'mongoose';

const usage = `Usage:
  node changeAdmin.js list
  node changeAdmin.js transfer new@email.com   (that user becomes the ONLY admin)
  node changeAdmin.js add another@email.com    (adds one more admin)
  node changeAdmin.js remove old@email.com     (removes admin; the last admin cannot be removed)`;

const [command, rawEmail] = process.argv.slice(2);
const email = String(rawEmail ?? '').trim().toLowerCase();

if (!['list', 'transfer', 'add', 'remove'].includes(command) || (command !== 'list' && !email)) {
  console.log(usage);
  process.exit(1);
}
if (!process.env.DATABASE) throw new Error('Set DATABASE in backend/.env');

await mongoose.connect(process.env.DATABASE);
const users = mongoose.connection.collection('users');

const showAdmins = async () => {
  const admins = await users.find({ admin: 1 }).toArray();
  console.log(admins.length ? 'Current admins:' : 'There is no admin right now.');
  admins.forEach((a) => console.log(`  ${a.name || a.username || '(no name)'}  <${a.email}>`));
};

try {
  if (command !== 'list') {
    const user = await users.findOne({ email });
    if (!user) throw new Error(`No user with the email "${email}". The person must create an account first. Check the spelling in Atlas.`);

    if (command === 'transfer') {
      await users.updateMany({ _id: { $ne: user._id } }, { $set: { admin: 0 } });
      await users.updateOne({ _id: user._id }, { $set: { admin: 1 } });
      console.log(`${email} is now the only admin.`);
    } else if (command === 'add') {
      await users.updateOne({ _id: user._id }, { $set: { admin: 1 } });
      console.log(`${email} is now an admin.`);
    } else {
      if (user.admin !== 1) throw new Error(`${email} is not an admin.`);
      if ((await users.countDocuments({ admin: 1 })) < 2) {
        throw new Error('This is the last admin. Use "transfer" to give admin to someone else first, so you are not locked out.');
      }
      await users.updateOne({ _id: user._id }, { $set: { admin: 0 } });
      console.log(`${email} is no longer an admin.`);
    }
  }
  await showAdmins();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}