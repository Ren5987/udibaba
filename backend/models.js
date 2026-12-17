import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const num = (min) => ({ type: Number, required: true, min });

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: String, // empty for Google/Facebook accounts
  role: { type: String, enum: ['customer', 'retailer', 'manufacturer', 'wholesaler'] }, // chosen after first sign-in
}));

export const Product = model('Product', new Schema({
  retailer: ref('User'), // the seller, whatever the seller type
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: String,
  image: String,
  price: num(0.5),
  moq: num(1),
  bulkQty: num(1),
  bulkPrice: num(0.5),
  stock: num(0),
}, { timestamps: true }));

export const Order = model('Order', new Schema({
  customer: ref('User'),
  items: [{ product: ref('Product'), retailer: ref('User'), title: String, qty: Number, price: Number, shipped: { type: Boolean, default: false } }],
  address: { type: String, required: true },
  total: Number,
  stripeSession: String,
  status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
}, { timestamps: true }));

export const Inquiry = model('Inquiry', new Schema({
  type: { type: String, enum: ['message', 'rfq'], required: true },
  buyer: ref('User'), // who started it
  seller: { type: Schema.Types.ObjectId, ref: 'User' },
  subject: { type: String, required: true },
  text: { type: String, required: true },
  replies: [{ from: Schema.Types.ObjectId, name: String, text: String }],
  unread: [Schema.Types.ObjectId], // one entry per unread message
}, { timestamps: true }));