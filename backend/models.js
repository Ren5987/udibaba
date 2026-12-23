import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const num = (min) => ({ type: Number, required: true, min });

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, sparse: true, lowercase: true }, // Facebook users have none
  facebookId: { type: String, unique: true, sparse: true },
  facebookName: String,
  photo: String, // Google profile picture
  password: String, // empty for Google/Facebook accounts
  role: { type: String, enum: ['customer', 'retailer', 'manufacturer', 'wholesaler', 'admin'], default: 'customer' },
  previousRole: String, // the role to restore when admin access is removed
  admin: { type: Number, enum: [0, 1], default: 0 }, // 1 = admin, 0 = everyone else
}));

export const Verification = model('Verification', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  role: { type: String, enum: ['retailer', 'manufacturer', 'wholesaler'], required: true },
  businessName: String,
  registrationNumber: String,
  pan: String,
  vat: String,
  address: String,
  city: String,
  phone: String,
  businessEmail: String,
  documents: [{ _id: false, key: String, file: String, originalName: String }], // files stay private in backend/documents
  agreedAt: Date,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  note: String,
  editUntil: Date, // the applicant can edit until this time (24 hours after submitting)
  revisions: { type: Number, default: 0 }, // how many times they edited and resubmitted
}, { timestamps: true }));

export const Category = model('Category', new Schema({
  name: { type: String, required: true, trim: true },
  key: { type: String, required: true, unique: true }, // lowercase name, stops duplicates like "food" and "Food"
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true }));

export const Product = model('Product', new Schema({
  retailer: ref('User'), // the seller, whatever the seller type
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: String,
  image: String,          // cover photo (first of images), kept so older screens still work
  images: [String],       // all photos
  videos: [String],       // all videos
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
  method: { type: String, enum: ['stripe', 'khalti', 'esewa', 'connectips', 'bank'], default: 'stripe' },
  txnId: String, // the gateway's payment reference
  receipt: String, // bank transfer proof (private)
  note: String,
  status: { type: String, enum: ['pending', 'review', 'paid'], default: 'pending' },
}, { timestamps: true }));

export const Inquiry = model('Inquiry', new Schema({
  type: { type: String, enum: ['message', 'rfq'], required: true },
  buyer: ref('User'), // who started it
  seller: { type: Schema.Types.ObjectId, ref: 'User' },
  subject: { type: String, required: true },
  text: { type: String, required: true },
  replies: [{ from: Schema.Types.ObjectId, name: String, text: String }],
  unread: [Schema.Types.ObjectId], // one entry per unread message
  hiddenFor: [Schema.Types.ObjectId],
}, { timestamps: true }));

export const Review = model('Review', new Schema({
  kind: { type: String, enum: ['product', 'store'], required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product' }, // only set for product reviews
  seller: ref('User'),
  author: ref('User'),
  authorName: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true }));

export const PendingUser = model('PendingUser', new Schema({
  name: String,
  email: { type: String, required: true, unique: true },
  password: String, // already hashed
  codeHash: String,
  attempts: { type: Number, default: 0 },
  sentAt: Date,
  expiresAt: { type: Date, expires: 0 }, // MongoDB deletes it after this time
}));

export const PasswordReset = model('PasswordReset', new Schema({
  email: { type: String, required: true, unique: true },
  codeHash: String,
  attempts: { type: Number, default: 0 },
  sentAt: Date,
  expiresAt: { type: Date, expires: 0 },
}));