import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Stripe from 'stripe';
import nodemailer from 'nodemailer';
import multer from 'multer';
import { OAuth2Client } from 'google-auth-library';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { User, Product, Order, Inquiry } from './models.js';

const { DATABASE, JWT_SECRET, STRIPE_API_KEY, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS,
  GOOGLE_CLIENT_ID, FACEBOOK_APP_ID, FACEBOOK_APP_SECRET } = process.env;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
if (!DATABASE || !JWT_SECRET) throw new Error('Set DATABASE and JWT_SECRET in backend/.env');

const ROLES = ['customer', 'retailer', 'manufacturer', 'wholesaler'];
const google = new OAuth2Client();

const app = express();
app.use(cors({ origin: FRONTEND_URL }), express.json());

// Image uploads
const uploadDir = fileURLToPath(new URL('./uploads/', import.meta.url));
const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, randomUUID() + types[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => types[file.mimetype]
    ? cb(null, true)
    : cb(Object.assign(new Error('Use a JPG, PNG or WEBP image'), { status: 400 })),
});
app.use('/uploads', express.static(uploadDir, { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));
const removeImage = (url) => url?.startsWith('/uploads/') && unlink(uploadDir + url.slice(9)).catch(() => {});

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const readToken = (req) => {
  try {
    return jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
  } catch { return fail(401, 'Please log in again'); }
};
const auth = (role) => (req, res, next) => {
  req.user = readToken(req);
  if (!req.user.role) fail(403, 'Choose your account type first');
  const group = req.user.role === 'customer' ? 'customer' : 'retailer'; // 'retailer' means any seller
  if (role && group !== role) return res.status(403).json({ message: 'Your account type cannot do this' });
  next();
};
const session = (u) => ({
  token: jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '7d' }),
  user: { id: u.id, name: u.name, email: u.email, role: u.role },
});
const mail = async (to, subject, text) => {
  if (!SMTP_HOST) return;
  try {
    const port = Number(SMTP_PORT) || 587;
    const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await transport.sendMail({ from: SMTP_USER, to, subject, text });
  } catch (e) { console.error('Email failed:', e.message); }
};
const welcome = (u) => mail(u.email, 'Welcome to TradeDock', `Hi ${u.name}, your ${u.role} account is ready.`);

// Accounts
app.post('/api/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!password || password.length < 8) fail(400, 'Password needs at least 8 characters');
  if (!ROLES.includes(role)) fail(400, 'Choose an account type');
  const user = await User.create({ name, email, role, password: await bcrypt.hash(String(password), 10) });
  welcome(user);
  res.status(201).json(session(user));
});
app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!user?.password || !(await bcrypt.compare(String(req.body.password), user.password))) fail(401, 'Wrong email or password');
  res.json(session(user));
});

// Google and Facebook sign-in
const socialUser = async (name, email) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return User.create({ name, email });
  // Sign-up emails are not verified, so never merge into a password account automatically
  if (user.password) fail(409, 'This email has a password account. Enter it below and log in.');
  return user;
};
app.post('/api/auth/google', async (req, res) => {
  if (!GOOGLE_CLIENT_ID) fail(500, 'Google sign-in is not set up');
  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken: req.body.credential, audience: GOOGLE_CLIENT_ID });
    profile = ticket.getPayload();
  } catch (e) {
    console.error('Google token rejected:', e.message);
    fail(401, 'Google sign-in failed');
  }
  if (!profile.email_verified) fail(401, 'Your Google email is not verified');
  res.json(session(await socialUser(profile.name || profile.email, profile.email)));
});
app.post('/api/auth/facebook', async (req, res) => {
  if (!FACEBOOK_APP_ID || !FACEBOOK_APP_SECRET) fail(500, 'Facebook sign-in is not set up');
  const token = String(req.body.accessToken || '');
  const graph = async (path, params) =>
    (await fetch(`https://graph.facebook.com/${path}?${new URLSearchParams(params)}`)).json();
  // Make sure the token was issued for this app, not someone else's
  const check = await graph('debug_token', { input_token: token, access_token: `${FACEBOOK_APP_ID}|${FACEBOOK_APP_SECRET}` });
  if (!check.data?.is_valid || check.data.app_id !== FACEBOOK_APP_ID) fail(401, 'Facebook sign-in failed');
  const profile = await graph('me', { fields: 'name,email', access_token: token });
  if (!profile.email) fail(400, 'Facebook did not share your email. Use Google or email instead.');
  res.json(session(await socialUser(profile.name || profile.email, profile.email)));
});
app.post('/api/auth/role', async (req, res) => {
  const { id } = readToken(req);
  const { role } = req.body;
  if (!ROLES.includes(role)) fail(400, 'Choose an account type');
  const user = await User.findOneAndUpdate({ _id: id, role: null }, { role }, { new: true });
  if (!user) fail(409, 'Account type is already set. Please sign in again.');
  welcome(user);
  res.json(session(user));
});

// Products
const fields = (req) => ({
  ...Object.fromEntries(['title', 'category', 'description', 'price', 'moq', 'bulkQty', 'bulkPrice', 'stock']
    .filter((k) => req.body[k] !== undefined).map((k) => [k, req.body[k]])),
  ...(req.file && { image: `/uploads/${req.file.filename}` }),
});


const supplierOf = { customer: 'retailer', retailer: 'wholesaler', wholesaler: 'manufacturer' };

app.get('/api/products', async (req, res) => {
  let role = 'customer'; // visitors see what customers see
  try { role = jwt.verify(req.headers.authorization.split(' ')[1], JWT_SECRET).role; } catch {}
  const q = String(req.query.q || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sellers = await User.find({ role: supplierOf[role] || 'manufacturer' }).distinct('_id');
  const filter = { title: new RegExp(q, 'i'), retailer: { $in: sellers } };
  if (req.query.category) filter.category = String(req.query.category);
  res.json(await Product.find(filter).populate('retailer', 'name role').sort('-createdAt').limit(60));
});



app.get('/api/my-products', auth('retailer'), async (req, res) => res.json(await Product.find({ retailer: req.user.id })));
app.post('/api/products', auth('retailer'), upload.single('image'), async (req, res) =>
  res.status(201).json(await Product.create({ ...fields(req), retailer: req.user.id })));
app.put('/api/products/:id', auth('retailer'), upload.single('image'), async (req, res) => {
  const mine = { _id: req.params.id, retailer: req.user.id };
  const old = await Product.findOne(mine);
  if (!old) fail(404, 'Product not found');
  const updated = await Product.findOneAndUpdate(mine, fields(req), { new: true, runValidators: true });
  if (req.file) removeImage(old.image);
  res.json(updated);
});
app.delete('/api/products/:id', auth('retailer'), async (req, res) => {
  const p = await Product.findOneAndDelete({ _id: req.params.id, retailer: req.user.id });
  removeImage(p?.image);
  res.json({ ok: true });
});




// Checkout and orders
const canBuyFrom = async (buyerRole, sellerId) =>
  Boolean(await User.exists({ _id: sellerId, role: supplierOf[buyerRole] || 'none' }));

app.post('/api/checkout', auth(), async (req, res) => {
  if (!STRIPE_API_KEY) fail(500, 'Payments are not set up yet');
  const items = [];
  for (const { id, qty } of req.body.items || []) {
    const p = await Product.findById(String(id));
    if (!p) fail(400, 'A product in your cart no longer exists');
    if (!(await canBuyFrom(req.user.role, p.retailer))) fail(403, `You cannot buy ${p.title}. Remove it from your cart.`);
    if (!Number.isInteger(qty) || qty < p.moq || qty > p.stock) fail(400, `${p.title}: order between ${p.moq} and ${p.stock}`);
    items.push({ product: p._id, retailer: p.retailer, title: p.title, qty, price: qty >= p.bulkQty ? p.bulkPrice : p.price });
  }
  if (!items.length) fail(400, 'Your cart is empty');
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  const order = await Order.create({ customer: req.user.id, items, total, address: req.body.address });
  const checkout = await new Stripe(STRIPE_API_KEY).checkout.sessions.create({
    mode: 'payment',
    line_items: items.map((i) => ({ quantity: i.qty, price_data: { currency: 'usd', unit_amount: Math.round(i.price * 100), product_data: { name: i.title } } })),
    success_url: `${FRONTEND_URL}/success?order=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${FRONTEND_URL}/cart`,
  });
  order.stripeSession = checkout.id;
  await order.save();
  res.json({ url: checkout.url });
});
app.post('/api/orders/confirm', auth(), async (req, res) => {
  const order = await Order.findOne({ _id: String(req.body.order), customer: req.user.id, stripeSession: String(req.body.sessionId) });
  if (!order) fail(404, 'Order not found');
  const s = await new Stripe(STRIPE_API_KEY).checkout.sessions.retrieve(order.stripeSession);
  if (s.payment_status !== 'paid') fail(400, 'Payment not completed');
  const first = await Order.findOneAndUpdate({ _id: order._id, status: 'pending' }, { status: 'paid' });
  if (first) {
    for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.qty } });
    const people = await User.find({ _id: [req.user.id, ...order.items.map((i) => i.retailer)] });
    people.forEach((u) => mail(u.email, `Order ${order.id} paid`, `Order ${order.id} is paid. See: ${FRONTEND_URL}/orders`));
  }
  res.json({ ok: true });
});
app.get('/api/orders', auth(), async (req, res) => {
  const sold = req.user.role !== 'customer' && req.query.view !== 'bought';
  const orders = await Order.find(sold ? { 'items.retailer': req.user.id, status: 'paid' } : { customer: req.user.id })
    .populate('customer', 'name email').sort('-createdAt').lean();
  if (sold) orders.forEach((o) => {
    o.items = o.items.filter((i) => String(i.retailer) === req.user.id);
    o.total = o.items.reduce((s, i) => s + i.qty * i.price, 0);
  });
  res.json(orders);
});
app.patch('/api/orders/:id/ship', auth('retailer'), async (req, res) => {
  await Order.updateOne({ _id: req.params.id, status: 'paid' }, { $set: { 'items.$[i].shipped': true } },
    { arrayFilters: [{ 'i.retailer': new mongoose.Types.ObjectId(req.user.id) }] });
  res.json({ ok: true });
});

// Messages, RFQs and notifications
const visible = (user, type) => {
  if (type === 'message') return { type, $or: [{ buyer: user.id }, { seller: user.id }] };
  if (user.role === 'customer') return { type, buyer: user.id };
  return user.role === 'retailer' ? { type } : { type, _id: null }; // customer requests go to retailers
};
app.get('/api/notifications', auth(), async (req, res) => {
  const me = new mongoose.Types.ObjectId(req.user.id);
  const rows = await Inquiry.aggregate([{ $unwind: '$unread' }, { $match: { unread: me } }, { $group: { _id: '$type', n: { $sum: 1 } } }]);
  res.json({ message: 0, rfq: 0, ...Object.fromEntries(rows.map((r) => [r._id, r.n])) });
});
app.get('/api/inquiries', auth(), async (req, res) => {
  const type = req.query.type === 'rfq' ? 'rfq' : 'message';
  const list = await Inquiry.find(visible(req.user, type)).populate('buyer seller', 'name role').sort('-updatedAt').lean();
  if (type === 'rfq' && req.user.role !== 'customer') {
    list.forEach((i) => { i.replies = i.replies.filter((r) => String(r.from) === req.user.id); });
  }
  res.json(list);
});
app.post('/api/inquiries/read', auth(), async (req, res) => {
  const type = req.body.type === 'rfq' ? 'rfq' : 'message';
  await Inquiry.updateMany({ type }, { $pull: { unread: req.user.id } }, { timestamps: false });
  res.json({ ok: true });
});
app.post('/api/inquiries', auth(), async (req, res) => {
  const type = req.body.type === 'rfq' ? 'rfq' : 'message';
  let { subject, text, productId } = req.body;
  let seller, unread;
  if (type === 'message') {
    const p = await Product.findById(String(productId));
    if (!p) fail(404, 'Product not found');
    if (!(await canBuyFrom(req.user.role, p.retailer))) fail(403, 'You can only message your suppliers');
    seller = p.retailer;
    subject = p.title;
    unread = [seller];
  } else {
    if (req.user.role !== 'customer') fail(403, 'Only customers post requests');
    unread = await User.find({ role: 'retailer' }).distinct('_id');
  }
  res.status(201).json(await Inquiry.create({ type, subject, text, seller, unread, buyer: req.user.id }));
});
app.post('/api/inquiries/:id/reply', auth(), async (req, res) => {
  const i = await Inquiry.findById(req.params.id);
  const me = req.user.id;
  const people = i ? [i.buyer, i.seller].filter(Boolean).map(String) : [];
  const allowed = i && (i.type === 'message' ? people.includes(me) : req.user.role === 'retailer');
  if (!allowed) fail(403, 'You cannot reply to this');
  const user = await User.findById(me);
  await Inquiry.updateOne({ _id: i._id }, { $push: {
    replies: { from: me, name: user.name, text: String(req.body.text) },
    unread: { $each: people.filter((id) => id !== me) },
  } });
  res.json({ ok: true });
});




app.use((err, req, res, next) => {
  if (req.file) removeImage(`/uploads/${req.file.filename}`);
  const status = err.status || (err.code === 11000 || ['ValidationError', 'CastError', 'MulterError'].includes(err.name) ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ message: err.code === 11000 ? 'That email is already registered' : status === 500 && !err.status ? 'Something went wrong' : err.message });
});

await mongoose.connect(DATABASE);
app.listen(5000, () => console.log('API running on http://localhost:5000'));