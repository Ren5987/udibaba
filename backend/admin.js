import 'dotenv/config';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User, Product, Order, Verification, Category } from './models.js';
import { removeMedia, removeDoc } from './storage.js';

const { JWT_SECRET } = process.env;
const ROLES = ['customer', 'retailer', 'wholesaler', 'manufacturer'];
const productMedia = (p) => [...(p.images || []), ...(p.videos || []), p.image].filter(Boolean);

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const escapeRegex = (s) => String(s || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const router = Router();

// Every route below this line is admin only (admin = 1 in the database)
router.use(wrap(async (req, res, next) => {
  let payload;
  try { payload = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET); }
  catch { fail(401, 'Please log in again'); }
  const user = await User.findById(payload.id);
  if (!user || user.admin !== 1) fail(403, 'Admins only');
  req.admin = user;
  next();
}));

// ---------- Overview ----------
router.get('/stats', wrap(async (req, res) => {
  const [roles, products, paidOrders, unpaidOrders, pending, volume] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    Product.countDocuments(),
    Order.countDocuments({ status: 'paid' }),
    Order.countDocuments({ status: 'pending' }),
    Verification.countDocuments({ status: 'pending' }),
    Order.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
  ]);
  const byRole = Object.fromEntries(roles.map((r) => [r._id, r.n]));
  const users = Object.fromEntries(ROLES.map((r) => [r, byRole[r] || 0]));
  res.json({
    users: { ...users, total: Object.values(users).reduce((a, b) => a + b, 0) },
    products, paidOrders, unpaidOrders, pending,
    volume: volume[0]?.total || 0,
  });
}));

// ---------- Users ----------
router.get('/users', wrap(async (req, res) => {
  const filter = {};
  const q = escapeRegex(req.query.q);
  if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }];
  if (ROLES.includes(req.query.role)) filter.role = req.query.role;
  const users = await User.find(filter).select('-password').sort('-_id').limit(100).lean();
  res.json(users.map((u) => ({
    _id: u._id,
    name: u.name,
    email: u.email,
    photo: u.photo,
    facebookName: u.facebookName,
    role: u.role,
    joined: u._id.getTimestamp(),
    isAdmin: u.admin === 1,
    isSelf: String(u._id) === req.admin.id,
  })));
}));

router.patch('/users/:id/role', wrap(async (req, res) => {
  const role = String(req.body.role);
  if (!ROLES.includes(role)) fail(400, 'Invalid account type');
  const user = await User.findById(req.params.id);
  if (!user) fail(404, 'User not found');
  if (user.id === req.admin.id) fail(400, 'You cannot change your own account type');
  if (user.admin === 1) fail(400, 'Admin accounts cannot be changed here');
  user.role = role;
  await user.save();
  res.json({ ok: true });
}));

router.delete('/users/:id', wrap(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) fail(404, 'User not found');
  if (user.id === req.admin.id) fail(400, 'You cannot delete your own account');
  if (user.admin === 1) fail(400, 'Remove this person\'s admin access first (Admins tab), then delete the account');

  // Remove what the user owns: listings (with their files) and the seller application (with its documents)
  const products = await Product.find({ retailer: user._id });
  await Product.deleteMany({ retailer: user._id });
  products.flatMap(productMedia).forEach(removeMedia);
  const application = await Verification.findOneAndDelete({ user: user._id });
  application?.documents.forEach((d) => removeDoc(d.file));

  await user.deleteOne(); // past orders and messages are kept for the other party's records
  res.json({ ok: true });
}));

// ---------- Admins (who can use this panel) ----------
const person = (u, selfId) => ({
  _id: u._id,
  name: u.name || u.username || u.email,
  email: u.email,
  role: typeof u.role === 'string' ? u.role : 'customer',
  joined: u._id.getTimestamp(),
  isSelf: String(u._id) === selfId,
});

const grantAdmin = (u) => User.updateOne({ _id: u._id },
  { $set: { admin: 1, role: 'admin', previousRole: u.role === 'admin' ? u.previousRole : u.role } });
const revokeAdmin = (u) => User.updateOne({ _id: u._id },
  { $set: { admin: 0, role: u.previousRole || 'customer' }, $unset: { previousRole: 1 } });

router.get('/team', wrap(async (req, res) => {
  const admins = await User.find({ admin: 1 }).select('-password').sort('_id').lean();
  res.json(admins.map((u) => person(u, req.admin.id)));
}));

// Find registered people who are not admins yet
router.get('/team/search', wrap(async (req, res) => {
  const q = escapeRegex(req.query.q);
  if (q.length < 2) return res.json([]);
  const rx = new RegExp(q, 'i');
  const users = await User.find({ admin: { $ne: 1 }, $or: [{ name: rx }, { username: rx }, { email: rx }] })
    .select('-password').sort('email').limit(8).lean();
  res.json(users.map((u) => person(u, req.admin.id)));
}));

// Give someone admin access
router.post('/team', wrap(async (req, res) => {
  const user = await User.findById(String(req.body.userId));
  if (!user) fail(404, 'User not found');
  if (user.admin === 1) fail(409, 'This person is already an admin');
  await grantAdmin(user);
  res.json({ ok: true });
}));

// Hand your admin access over to someone else (they are added first, then you are removed)
router.post('/team/transfer', wrap(async (req, res) => {
  const user = await User.findById(String(req.body.userId));
  if (!user) fail(404, 'User not found');
  if (user.id === req.admin.id) fail(400, 'Choose someone other than yourself');
  await grantAdmin(user);
  await revokeAdmin(req.admin);
  res.json({ ok: true });
}));

// Take admin access away from someone else
router.delete('/team/:id', wrap(async (req, res) => {
  if (req.params.id === req.admin.id) fail(400, 'You cannot remove your own admin access. Hand it over to someone else instead.');
  const user = await User.findById(req.params.id);
  if (!user || user.admin !== 1) fail(404, 'This person is not an admin');
  if ((await User.countDocuments({ admin: 1 })) < 2) fail(400, 'There must always be at least one admin');
  await revokeAdmin(user);
  res.json({ ok: true });
}));

// ---------- Products ----------
router.get('/products', wrap(async (req, res) => {
  const q = escapeRegex(req.query.q);
  const filter = q ? { title: new RegExp(q, 'i') } : {};
  res.json(await Product.find(filter).populate('retailer', 'name email role').sort('-createdAt').limit(100).lean());
}));

router.delete('/products/:id', wrap(async (req, res) => {
  const p = await Product.findByIdAndDelete(req.params.id);
  if (!p) fail(404, 'Product not found');
  productMedia(p).forEach(removeMedia);
  res.json({ ok: true });
}));

// ---------- Orders ----------
router.get('/orders', wrap(async (req, res) => {
  const filter = ['pending', 'paid'].includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await Order.find(filter).populate('customer', 'name email role').sort('-createdAt').limit(100).lean());
}));

router.delete('/orders/:id', wrap(async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) fail(404, 'Order not found');
  res.json({ ok: true });
}));

// ---------- Categories added by sellers (the built-in ones live in server.js) ----------
router.get('/categories', wrap(async (req, res) => {
  const list = await Category.find().sort('key').populate('createdBy', 'name').lean();
  res.json(await Promise.all(list.map(async (c) => ({
    _id: c._id,
    name: c.name,
    createdBy: c.createdBy?.name || '',
    count: await Product.countDocuments({ category: c.name }),
  }))));
}));

router.delete('/categories/:id', wrap(async (req, res) => {
  const c = await Category.findById(req.params.id);
  if (!c) fail(404, 'Category not found');
  const count = await Product.countDocuments({ category: c.name });
  if (count) fail(409, `"${c.name}" is used by ${count} product(s). Move or delete them first.`);
  await c.deleteOne();
  res.json({ ok: true });
}));

export default router;