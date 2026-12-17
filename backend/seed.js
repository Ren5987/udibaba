import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Product } from './models.js';

await mongoose.connect(process.env.DATABASE);

const retailer = await User.findOneAndUpdate(
  { email: 'demo@tradedock.test' },
  { name: 'Demo Shop', role: 'retailer', password: await bcrypt.hash('demo12345', 10) },
  { upsert: true, new: true }
);

const samples = [
  ['Wireless earbuds', 'Electronics', 12],
  ['Cotton T-shirt', 'Clothing', 5],
  ['Ceramic mug', 'Home', 3],
  ['Face cream', 'Beauty', 6],
  ['Ground coffee', 'Food', 8],
  ['Hand drill', 'Machinery', 30],
];

await Product.deleteMany({ retailer: retailer._id });
await Product.insertMany(samples.map(([title, category, price]) => ({
  retailer: retailer._id, title, category, price,
  moq: 2, bulkQty: 20, bulkPrice: price * 0.8, stock: 500,
})));

console.log('Sample products added');
await mongoose.disconnect();