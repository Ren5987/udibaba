import 'dotenv/config';
import adminRouter from './admin.js';
import payments from './payments.js';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import multer from 'multer';
import { OAuth2Client } from 'google-auth-library';
import { randomUUID, randomInt } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { User, Product, Order, Inquiry, Verification, Category, Review, PendingUser, PasswordReset  } from './models.js';
import { recommend } from './related.js';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { saveDoc, sendDoc, removeDoc, removeMedia } from './storage.js';

const { DATABASE, JWT_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS,
  GOOGLE_CLIENT_ID, FACEBOOK_APP_ID, FACEBOOK_APP_SECRET } = process.env;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
if (!DATABASE || !JWT_SECRET) throw new Error('Set DATABASE and JWT_SECRET in backend/.env');

const SELLER_TYPES = ['retailer', 'manufacturer', 'wholesaler'];
// The buying chain: each role can only see, buy from and contact the seller type on its right
const SELLERS_FOR = { customer: 'retailer', retailer: 'wholesaler', wholesaler: 'manufacturer' };
const DEFAULT_CATEGORIES = ['Electronics', 'Clothing', 'Home', 'Beauty', 'Food', 'Machinery'];
const google = new OAuth2Client();

const app = express();
app.use(cors({ origin: FRONTEND_URL }), express.json());

// Product photos and videos (public)
const uploadDir = fileURLToPath(new URL('./uploads/', import.meta.url));
const imageTypes = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const videoTypes = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };
const MAX_IMAGES = 8;
const MAX_VIDEOS = 2;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, randomUUID() + (imageTypes[file.mimetype] || videoTypes[file.mimetype])),
  }),
  limits: { fileSize: 50 * 1024 * 1024, files: MAX_IMAGES + MAX_VIDEOS },
  fileFilter: (req, file, cb) => {
    const ok = file.fieldname === 'images' ? imageTypes[file.mimetype]
      : file.fieldname === 'videos' ? videoTypes[file.mimetype] : null;
    ok ? cb(null, true)
      : cb(Object.assign(new Error('Use JPG, PNG or WEBP photos and MP4, WEBM or MOV videos'), { status: 400 }));
  },
}).fields([{ name: 'images', maxCount: MAX_IMAGES }, { name: 'videos', maxCount: MAX_VIDEOS }]);
app.use('/uploads', express.static(uploadDir, { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));
// If the file isn't in the uploads folder, look for it in MongoDB
app.get('/uploads/:name', async (req, res, next) => {
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'media' });
  const [file] = await bucket.find({ filename: req.params.name }).toArray();
  if (!file) return res.status(404).send('File not found');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type(file.metadata?.contentType || 'application/octet-stream');
  bucket.openDownloadStream(file._id).on('error', next).pipe(res);
});

const mediaBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'media' });


// Copies new uploads into MongoDB, then removes the temporary copy on disk
const toMongo = async (req, res, next) => {
  for (const f of Object.values(req.files || {}).flat()) {
    await pipeline(createReadStream(f.path), mediaBucket().openUploadStream(f.filename, { metadata: { contentType: f.mimetype } }));
    await unlink(f.path);
  }
  next();
};
const uploadedFiles = (req) => Object.values(req.files || {}).flat().filter((f) => f.destination === uploadDir);

// Seller documents (private: never served statically)
const docTypes = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
const DOC_KEYS = ['citizenship', 'registration', 'pan', 'bank', 'other', 'categoryPrimary', 'categorySecondary'];
const REQUIRED_DOCS = ['citizenship', 'registration', 'pan', 'bank', 'categoryPrimary'];
const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => docTypes[file.mimetype]
    ? cb(null, true)
    : cb(Object.assign(new Error('Use a PDF, JPG or PNG file'), { status: 400 })),
}).fields(DOC_KEYS.map((name) => ({ name, maxCount: 1 })));

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

const checkPassword = (p) => {
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/.test(p))
    fail(400, 'Use 8 to 64 characters with uppercase, lowercase, a number and a symbol');
};

const readToken = (req) => {
  try {
    return jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
  } catch { return fail(401, 'Please log in again'); }
};
const viewer = (req) => { // logged-out visitors count as customers
  try { return jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET); }
  catch { return { role: 'customer' }; }
};

const auth = (role) => async (req, res, next) => {
  req.user = readToken(req);
  if (!(await User.exists({ _id: req.user.id }))) fail(401, 'Please log in again');
  const group = ['customer', 'admin'].includes(req.user.role) ? req.user.role : 'retailer';
  if (role && group !== role) return res.status(403).json({ message: 'Your account type cannot do this' });
  next();
};

// Admin = the user's "admin" field in the database is 1
const adminOnly = async (req, res, next) => {
  req.user = readToken(req);
  const user = await User.findById(req.user.id);
  if (!user || user.admin !== 1) fail(403, 'Admins only');
  next();
};

const session = (u) => ({
  token: jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '7d' }),
  user: { id: u.id, name: u.name, email: u.email, role: u.role, isAdmin: u.admin === 1, photo: u.photo, facebook: !!u.facebookId },
});

const mail = async (to, subject, text) => {
  if (!SMTP_HOST) return false;
  try {
    const port = Number(SMTP_PORT) || 587;
    const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await transport.sendMail({ from: SMTP_USER, to, subject, text });
    return true;
  } catch (e) { console.error('Email failed:', e.message); return false; }
};
const welcome = (u) => mail(u.email, 'Welcome to TradeDock', `Hi ${u.name}, your account is ready.`);

const passwordChanged = (u) => mail(u.email, 'Your password was changed',
  `Hi ${u.name}, your password was just changed. If this wasn't you, use "Forgot password?" on the sign-in page right away.`);

// Accounts: everyone starts as a customer
app.post('/api/register', async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Enter your name and a valid email');
  checkPassword(password);
  if (await User.exists({ email })) fail(409, 'That email is already registered');
  const old = await PendingUser.findOne({ email });
  if (old && Date.now() - old.sentAt < 60000) fail(429, 'Please wait a minute before asking for a new code');

  const code = String(randomInt(100000, 1000000));
  await PendingUser.findOneAndUpdate({ email }, {
    name, email, attempts: 0, sentAt: new Date(),
    password: await bcrypt.hash(password, 10),
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  }, { upsert: true });

  if (!(await mail(email, 'Your verification code', `Hi ${name}, your code is ${code}. It expires in 10 minutes.`))) {
    await PendingUser.deleteOne({ email });
    fail(500, 'Could not send the email. Please try again later.');
  }
  res.json({ ok: true });
});

app.post('/api/verify-email', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const p = await PendingUser.findOneAndUpdate(
    { email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } });
  if (!p) fail(400, 'Code expired or too many tries. Request a new one.');
  const ok = await bcrypt.compare(String(req.body.code ?? ''), p.codeHash)
    && await bcrypt.compare(String(req.body.password ?? ''), p.password);
  if (!ok) fail(400, 'Wrong code');
  const user = await User.create({ name: p.name, email, role: 'customer', password: p.password });
  await p.deleteOne();
  welcome(user);
  res.status(201).json(session(user));
});

app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!user?.password || !(await bcrypt.compare(String(req.body.password), user.password))) fail(401, 'Wrong email or password');
  res.json(session(user));
});

app.post('/api/forgot-password', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Enter a valid email');
  const old = await PasswordReset.findOne({ email });
  if (old && Date.now() - old.sentAt < 60000) fail(429, 'Please wait a minute before asking for a new code');

  const code = String(randomInt(100000, 1000000));
  await PasswordReset.findOneAndUpdate({ email }, {
    email, attempts: 0, sentAt: new Date(),
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  }, { upsert: true });

  const user = await User.findOne({ email });
  if (user?.password) mail(email, 'Reset your password', `Your password reset code is ${code}. It expires in 10 minutes.`);
  else if (user) mail(email, 'Signing in to your account', 'Your account has no password. Please use Continue with Google or Facebook.');
  res.json({ ok: true }); // same answer either way, so nobody can check who is registered
});

app.post('/api/verify-reset-code', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const r = await PasswordReset.findOneAndUpdate(
    { email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } });
  if (!r) fail(400, 'Code expired or too many tries. Request a new one.');
  if (!(await bcrypt.compare(String(req.body.code ?? ''), r.codeHash))) fail(400, 'Wrong code');
  await PasswordReset.updateOne({ _id: r._id }, { $inc: { attempts: -1 } }); // a correct code is not a failed try
  res.json({ ok: true });
});

app.post('/api/reset-password', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');
  checkPassword(password);
  const r = await PasswordReset.findOneAndUpdate(
    { email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } });
  if (!r) fail(400, 'Code expired or too many tries. Request a new one.');
  const user = await User.findOne({ email });
  if (!user?.password || !(await bcrypt.compare(String(req.body.code ?? ''), r.codeHash))) fail(400, 'Wrong code');
  user.password = await bcrypt.hash(password, 10);
  await user.save();
  passwordChanged(user);
  await r.deleteOne();
  res.json(session(user));
});

app.post('/api/change-password', auth(), async (req, res) => {
  const user = await User.findById(req.user.id);
  const password = String(req.body.password ?? '');
  if (!user?.password) fail(400, 'You sign in with Google or Facebook, so there is no password to change');
  if (!(await bcrypt.compare(String(req.body.current ?? ''), user.password))) fail(400, 'Current password is wrong');
  checkPassword(password);
  user.password = await bcrypt.hash(password, 10);
  await user.save();
  passwordChanged(user);
  res.json({ ok: true });
});


app.post('/api/delete-account', auth(), async (req, res) => {
  const user = await User.findById(req.user.id);
  const id = user._id;
  if (user.admin === 1) fail(403, 'Admin accounts cannot be deleted here');
  if (req.body.confirm !== 'DELETE') fail(400, 'Type DELETE to confirm');
  if (user.password && !(await bcrypt.compare(String(req.body.password ?? ''), user.password))) fail(400, 'Wrong password');
  const waiting = await Order.exists({ status: 'paid', $or: [
    { customer: id, 'items.shipped': false },
    { items: { $elemMatch: { retailer: id, shipped: false } } },
  ] });
  if (waiting) fail(409, 'You have paid orders that are not shipped yet. Delete your account after they are shipped.');

  const products = await Product.find({ retailer: id });
  await Product.deleteMany({ retailer: id });
  products.flatMap((p) => [...p.images, ...p.videos]).forEach((url) => removeMedia(url));

  const v = await Verification.findOne({ user: id });
  if (v) { v.documents.forEach((d) => removeDoc(d.file)); await v.deleteOne(); }

  await Review.deleteMany({ $or: [{ author: id }, { seller: id }] });
  await Inquiry.deleteMany({ $or: [{ buyer: id }, { seller: id }] });
  await Inquiry.updateMany({}, { $pull: { replies: { from: id }, unread: id } }, { timestamps: false });

  for (const c of await Category.find({ createdBy: id })) {
    if (await Product.exists({ category: c.name })) await c.updateOne({ $unset: { createdBy: 1 } });
    else await c.deleteOne();
  }

  await Order.updateMany({ customer: id }, { address: 'Account deleted' });
  await PasswordReset.deleteMany({ email: user.email });
  removeMedia(user.photo);
  await user.deleteOne();
  mail(user.email, 'Your account was deleted', `Hi ${user.name}, your account has been permanently deleted.`);
  res.json({ ok: true });
});


app.get('/api/me', async (req, res) => {
  const user = await User.findById(readToken(req).id);
  if (!user) fail(401, 'Please log in again');
  res.json(session(user));
});


// Profile photo
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => imageTypes[file.mimetype] ? cb(null, true)
    : cb(Object.assign(new Error('Use a JPG, PNG or WEBP photo'), { status: 400 })),
}).single('photo');

const setPhoto = async (id, photo) => {
  const user = await User.findById(id);
  const old = user.photo;
  user.photo = photo;
  await user.save();
  await removeMedia(old);
  return session(user);
};

app.post('/api/profile-photo', auth(), photoUpload, async (req, res) => {
  if (!req.file) fail(400, 'Choose a photo');
  const name = randomUUID() + imageTypes[req.file.mimetype];
  await new Promise((resolve, reject) => mediaBucket()
    .openUploadStream(name, { metadata: { contentType: req.file.mimetype } })
    .on('finish', resolve).on('error', reject).end(req.file.buffer));
  res.json(await setPhoto(req.user.id, `/uploads/${name}`));
});

app.delete('/api/profile-photo', auth(), async (req, res) => res.json(await setPhoto(req.user.id)));


// Google and Facebook sign-in: the provider proves the email, then we ask for the Udibaba password
const SOCIAL_SECRET = `${JWT_SECRET}:social`; // a ticket can never be used as a login token

const socialStep = async (name, email, photo, facebookName) => {
  email = email.toLowerCase();
  const user = await User.findOne({ email });
  const ticket = jwt.sign({ name, email, photo, facebookName }, SOCIAL_SECRET, { expiresIn: '10m' });
  if (user?.password) return { step: 'password', email, ticket };

  // No password yet: email a code, at most once a minute
  const old = await PasswordReset.findOne({ email });
  if (!old || Date.now() - old.sentAt >= 60000) {
    const code = String(randomInt(100000, 1000000));
    await PasswordReset.findOneAndUpdate({ email }, {
      email, attempts: 0, sentAt: new Date(),
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    }, { upsert: true });
    if (!(await mail(email, 'Your verification code', `Hi ${name}, your code is ${code}. It expires in 10 minutes.`))) {
      await PasswordReset.deleteOne({ email });
      fail(500, 'Could not send the email. Please try again later.');
    }
  }
  return { step: 'create', email, ticket };
};

const readTicket = (ticket) => {
  try { return jwt.verify(String(ticket), SOCIAL_SECRET); }
  catch { return fail(400, 'This took too long. Please click Google or Facebook again.'); }
};

const finishSocial = async (user, { photo, facebookName }) => {
  if (facebookName) user.facebookName = facebookName;
  // Facebook only fills a missing or old Facebook photo; uploaded photos are never replaced
  const replace = facebookName
    ? !user.photo || /fbsbx|fbcdn/.test(user.photo)
    : !user.photo?.startsWith('/uploads/');
  if (photo && replace) user.photo = photo;
  if (!user.role) user.role = 'customer';
  await user.save();
  return session(user);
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
  res.json(await socialStep(profile.name || profile.email, profile.email, profile.picture));
});

app.post('/api/auth/facebook', async (req, res) => {
  if (!FACEBOOK_APP_ID || !FACEBOOK_APP_SECRET) fail(500, 'Facebook sign-in is not set up');
  const token = String(req.body.accessToken || '');
  const graph = async (path, params) =>
    (await fetch(`https://graph.facebook.com/${path}?${new URLSearchParams(params)}`)).json();
  const check = await graph('debug_token', { input_token: token, access_token: `${FACEBOOK_APP_ID}|${FACEBOOK_APP_SECRET}` });
  if (!check.data?.is_valid || check.data.app_id !== FACEBOOK_APP_ID) fail(401, 'Facebook sign-in failed');
  const profile = await graph('me', { fields: 'id,name,picture.type(large)', access_token: token });
  if (!profile.id) fail(401, 'Facebook sign-in failed');

  const user = await User.findOne({ facebookId: profile.id })
    || new User({ facebookId: profile.id, name: profile.name, role: 'customer' });
  user.name = user.facebookName = profile.name;
  const picture = profile.picture?.data;
  if (picture?.url && !picture.is_silhouette && !user.photo?.startsWith('/uploads/')) user.photo = picture.url;
  await user.save();
  res.json(session(user));
});

// Returning user: check the Udibaba password
app.post('/api/auth/social-password', async (req, res) => {
  const details = readTicket(req.body.ticket);
  const { email } = details;
  const user = await User.findOne({ email });
  if (!user?.password || !(await bcrypt.compare(String(req.body.password ?? ''), user.password))) fail(400, 'Wrong password');
  res.json(await finishSocial(user, details));
});

// First time: check the emailed code, then save the new password
app.post('/api/auth/social-setup', async (req, res) => {
  const details = readTicket(req.body.ticket);
  const { name, email } = details;
  const password = String(req.body.password ?? '');
  checkPassword(password);
  const r = await PasswordReset.findOneAndUpdate(
    { email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } });
  if (!r) fail(400, 'Code expired or too many tries. Click Google or Facebook again.');
  if (!(await bcrypt.compare(String(req.body.code ?? ''), r.codeHash))) fail(400, 'Wrong code');

  let user = await User.findOne({ email });
  if (user?.password) fail(409, 'This account already has a password. Please sign in again.');
  const isNew = !user;
  user ||= new User({ name, email, role: 'customer' });
  user.password = await bcrypt.hash(password, 10);
  const data = await finishSocial(user, details);
  await r.deleteOne();
  if (isNew) welcome(user);
  res.json(data);
});

// Seller application
const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000; // a submitted application can be edited for 24 hours

app.get('/api/verification', auth(), async (req, res) => {
  const v = await Verification.findOne({ user: req.user.id }).select('-documents.file').lean();
  if (!v) return res.json({ status: 'none', serverNow: Date.now() });
  const editUntil = v.editUntil || new Date(new Date(v.createdAt).getTime() + EDIT_WINDOW_MS);
  res.json({ ...v, editUntil, serverNow: Date.now() });
});


app.get('/api/verification/documents/:key', auth(), async (req, res) => {
  const v = await Verification.findOne({ user: req.user.id });
  const doc = v?.documents.find((d) => d.key === req.params.key);
  if (!doc) fail(404, 'Document not found');
  await sendDoc(res, doc.file);
});


app.post('/api/verification', auth('customer'), docUpload, async (req, res) => {
  const uploaded = Object.values(req.files || {}).flat();
  try {
    const clean = (k) => String(req.body[k] ?? '').trim();
    if (!SELLER_TYPES.includes(clean('role'))) fail(400, 'Choose a seller type');
    if (['businessName', 'registrationNumber', 'address', 'city', 'phone'].some((k) => !clean(k))) fail(400, 'Fill in all required business details');
    if (!/^\d{9}$/.test(clean('pan'))) fail(400, 'PAN must be 9 digits');
    if (clean('vat') && !/^\d{9}$/.test(clean('vat'))) fail(400, 'VAT number must be 9 digits');
    if (clean('agree') !== 'true') fail(400, 'You must accept the seller agreement');

    const old = await Verification.findOne({ user: req.user.id });
    if (old?.status === 'approved') fail(409, 'Your application was already approved');
    const editing = old?.status === 'pending';
    const deadline = editing ? (old.editUntil || new Date(old.createdAt.getTime() + EDIT_WINDOW_MS)) : null;
    if (editing) fail(403, 'Your application is under review and cannot be changed.');

    // Documents already uploaded are kept unless a new file is sent for the same slot
    const have = new Set((old?.documents || []).map((d) => d.key));
    if (REQUIRED_DOCS.some((k) => !req.files?.[k]?.[0] && !have.has(k))) fail(400, 'Upload all required documents');
    const replaced = (old?.documents || []).filter((d) => req.files?.[d.key]?.[0]);
    const kept = (old?.documents || []).filter((d) => !req.files?.[d.key]?.[0])
      .map((d) => ({ key: d.key, file: d.file, originalName: d.originalName }));
    const fresh = [];
    for (const k of DOC_KEYS) {
      const f = req.files?.[k]?.[0];
      if (!f) continue;
      f.filename = randomUUID() + docTypes[f.mimetype];
      await saveDoc(f.filename, f.buffer, f.mimetype);
      fresh.push({ key: k, file: f.filename, originalName: f.originalname });
    }

    const data = {
      role: clean('role'),
      businessName: clean('businessName'),
      registrationNumber: clean('registrationNumber'),
      pan: clean('pan'),
      vat: clean('vat'),
      address: clean('address'),
      city: clean('city'),
      phone: clean('phone'),
      businessEmail: clean('businessEmail'),
      agreedAt: new Date(),
      status: 'pending',
      note: '',
      documents: [...kept, ...fresh],
      // editing keeps the original deadline; a first (or new) application starts a fresh 24 hours
      editUntil: editing ? deadline : new Date(Date.now() + EDIT_WINDOW_MS),
      revisions: editing ? (old.revisions || 0) + 1 : 0,
    };
    if (old) await Object.assign(old, data).save();
    else await Verification.create({ ...data, user: req.user.id });
    replaced.forEach((d) => removeDoc(d.file));
    res.status(201).json({ ok: true });
  } catch (e) {
    uploaded.forEach((f) => removeDoc(f.filename));
    throw e;
  }
});




app.get('/api/admin/verifications', adminOnly, async (req, res) => {
  const status = ['approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  res.json(await Verification.find({ status }).populate('user', 'name email')
    .select('-documents.file').sort(status === 'pending' ? 'createdAt' : '-updatedAt'));
});


app.get('/api/admin/verifications/:id/documents/:key', adminOnly, async (req, res) => {
  const v = await Verification.findById(req.params.id);
  const doc = v?.documents.find((d) => d.key === req.params.key);
  if (!doc) fail(404, 'Document not found');
  await sendDoc(res, doc.file);
});

app.patch('/api/admin/verifications/:id', adminOnly, async (req, res) => {
  const { status, note } = req.body;
  if (!['approved', 'rejected'].includes(status)) fail(400, 'Invalid decision');
  const v = await Verification.findById(req.params.id);
  if (!v) fail(404, 'Not found');
  v.status = status;
  v.note = String(note || '');
  await v.save();
  const user = await User.findById(v.user);
  if (status === 'approved') { user[user.admin === 1 ? 'previousRole' : 'role'] = v.role; await user.save(); }
    mail(user.email,
    status === 'approved' ? 'Your seller application was approved' : 'Your seller application was rejected',
    status === 'approved'
    ? `Hi ${user.name},\n\nGood news! ${v.businessName} is approved, and your account is now a ${v.role} account.\n\nOpen Udibaba: ${FRONTEND_URL}`
    : `Hi ${user.name},\n\nSorry, your ${v.role} application for ${v.businessName} was rejected.\n\nReason: ${v.note || 'No reason given'}\n\nPlease correct it and apply again: ${FRONTEND_URL}`);
  res.json({ ok: true });
});

// Categories: a built-in list plus anything sellers add
// Categories: all stored in the database
// Categories: all stored in the database
const allCategories = async () => (await Category.find().sort('createdAt').lean()).map((c) => c.name);

app.get('/api/categories', async (req, res) => res.json(await allCategories()));
app.post('/api/categories', auth('retailer'), async (req, res) => {
  const name = String(req.body.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 30) fail(400, 'Category name must be 2 to 30 characters');
  if (!/^[\p{L}\p{N} &'\-,.]+$/u.test(name)) fail(400, 'Use only letters, numbers and simple punctuation');
  const key = name.toLowerCase();
  if ((await allCategories()).some((c) => c.toLowerCase() === key)) fail(409, 'That category already exists');
  const created = await Category.create({ name, key, createdBy: req.user.id });
  res.status(201).json({ name: created.name });
});

// Sellers can delete their own categories and the built-in ones (which have no creator)
app.get('/api/my-categories', auth('retailer'), async (req, res) =>
  res.json((await Category.find({ createdBy: req.user.id }).lean()).map((c) => c.name)));

app.delete('/api/categories/:name', auth('retailer'), async (req, res) => {
   const c = await Category.findOne({ key: req.params.name.toLowerCase(), createdBy: req.user.id });
  if (!c) fail(404, 'You cannot delete this category');
  if (await Product.exists({ category: c.name })) fail(409, 'Products are still using this category');
  if (await Product.exists({ category: c.name, retailer: req.user.id })) fail(409, 'Your products are still using this category');
  await c.deleteOne();
  res.json({ ok: true });
});

// Products
const fields = (req) => Object.fromEntries(
  ['title', 'category', 'description', 'price', 'moq', 'bulkQty', 'bulkPrice', 'stock']
    .filter((k) => req.body[k] !== undefined).map((k) => [k, req.body[k]]));
const checkCategory = async (category) => {
  if (category !== undefined && !(await allCategories()).includes(String(category))) fail(400, 'Choose a valid category');
};
const parseList = (value) => {
  try { const list = JSON.parse(value); return Array.isArray(list) ? list.map(String) : []; } catch { return []; }
};
// Works out the final photo and video lists: what the seller kept plus what they just uploaded
const buildMedia = (req, old) => {
  const files = req.files || {};
  const oldImages = old ? (old.images?.length ? old.images : old.image ? [old.image] : []) : [];
  const oldVideos = old?.videos || [];
  const keptImages = parseList(req.body.keepImages).filter((u) => oldImages.includes(u));
  const keptVideos = parseList(req.body.keepVideos).filter((u) => oldVideos.includes(u));
  const images = [...keptImages, ...(files.images || []).map((f) => `/uploads/${f.filename}`)];
  const videos = [...keptVideos, ...(files.videos || []).map((f) => `/uploads/${f.filename}`)];
  if (images.length > MAX_IMAGES) fail(400, `Up to ${MAX_IMAGES} photos per product`);
  if (videos.length > MAX_VIDEOS) fail(400, `Up to ${MAX_VIDEOS} videos per product`);
  if ((files.images || []).some((f) => f.size > MAX_IMAGE_BYTES)) fail(400, 'Each photo must be 5 MB or smaller');
  return {
    set: { images, videos, image: images[0] || '' },
    removed: [...oldImages.filter((u) => !images.includes(u)), ...oldVideos.filter((u) => !videos.includes(u))],
  };
};

// Buyers see only the seller's type, never the name
const typeName = (role) => (role ? role[0].toUpperCase() + role.slice(1) : 'Seller');
const hideSeller = (p, me) => (!p.retailer || String(p.retailer._id) === me
  ? p
  : { ...p, retailer: { ...p.retailer, name: typeName(p.retailer.role) } });


app.get('/api/products', async (req, res) => {
  const sellerType = SELLERS_FOR[viewer(req).role];
  if (!sellerType) return res.json([]); // manufacturers have no one to buy from
  const sellers = await User.find({ role: sellerType }).distinct('_id');
  const q = String(req.query.q || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = { title: new RegExp(q, 'i'), retailer: { $in: sellers } };
  if (req.query.category) filter.category = String(req.query.category);
  const list = await Product.find(filter).populate('retailer', 'name role').sort('-createdAt').limit(60).lean();
  res.json(list.map((p) => hideSeller(p, viewer(req).id)));
});
app.get('/api/my-products', auth('retailer'), async (req, res) => res.json(await Product.find({ retailer: req.user.id }).sort('-createdAt')));
app.post('/api/products', auth('retailer'), upload, toMongo, async (req, res) => {
  await checkCategory(req.body.category);
  const { set } = buildMedia(req);
  res.status(201).json(await Product.create({ ...fields(req), ...set, retailer: req.user.id }));
});
app.put('/api/products/:id', auth('retailer'), upload, toMongo, async (req, res) => {
  const mine = { _id: req.params.id, retailer: req.user.id };
  const old = await Product.findOne(mine);
  if (!old) fail(404, 'Product not found');
  await checkCategory(req.body.category);
  const { set, removed } = buildMedia(req, old);
  const updated = await Product.findOneAndUpdate(mine, { ...fields(req), ...set }, { new: true, runValidators: true });
  removed.forEach(removeMedia);
  res.json(updated);
});
app.delete('/api/products/:id', auth('retailer'), async (req, res) => {
  const p = await Product.findOneAndDelete({ _id: req.params.id, retailer: req.user.id });
  if (p) [...(p.images || []), ...(p.videos || []), p.image].filter(Boolean).forEach(removeMedia);
  res.json({ ok: true });
});

// Product page: one product, similar products, reviews
const findVisible = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) fail(404, 'Product not found');
  const me = viewer(req);
  const p = await Product.findById(req.params.id).populate('retailer', 'name role');
  if (!p?.retailer) fail(404, 'Product not found');
  const mine = String(p.retailer._id) === me.id;
  if (!mine && p.retailer.role !== SELLERS_FOR[me.role]) fail(404, 'Product not found'); // same buying-chain rule as the product list
  return { p, me };
};
const average = (rows) => (rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0);
const summary = (rows, me) => ({
  count: rows.length,
  avg: average(rows),
  breakdown: [5, 4, 3, 2, 1].map((n) => rows.filter((r) => r.rating === n).length),
  list: rows.slice(0, 50).map((r) => ({
    _id: r._id, rating: r.rating, text: r.text, authorName: r.authorName,
    createdAt: r.createdAt, mine: String(r.author) === me.id,
  })),
});

app.get('/api/products/:id', async (req, res) => {
  const { p } = await findVisible(req);
  const [sold] = await Order.aggregate([
    { $match: { status: 'paid', 'items.product': p._id } },
    { $unwind: '$items' },
    { $match: { 'items.product': p._id } },
    { $group: { _id: null, qty: { $sum: '$items.qty' } } },
  ]);
  const rows = await Review.find({ kind: 'product', product: p._id }).select('rating').lean();
  res.json({ ...hideSeller(p.toObject(), viewer(req).id), sold: sold?.qty || 0, rating: { count: rows.length, avg: average(rows) } });
});


app.get('/api/products/:id/similar', async (req, res) => {
  const { p } = await findVisible(req);
  const sellers = await User.find({ role: p.retailer.role }).distinct('_id');
  const [pool, buyers] = await Promise.all([
    Product.find({ _id: { $ne: p._id }, retailer: { $in: sellers } })
      .select('-description').populate('retailer', 'name role').sort('-createdAt').limit(600).lean(),
    Order.distinct('customer', { status: 'paid', 'items.product': p._id }),
  ]);
  // everything those buyers have paid for, in any order
  const orders = await Order.find({ status: 'paid', customer: { $in: buyers } })
    .select('customer items.product').sort('-createdAt').limit(2000).lean();

  // count different buyers per product, so one person ordering twice counts once
  const who = new Map();
  for (const o of orders) {
    for (const i of o.items) {
      const key = String(i.product);
      if (key === String(p._id)) continue;
      if (!who.has(key)) who.set(key, new Set());
      who.get(key).add(String(o.customer));
    }
  }
  const bought = new Map([...who].map(([key, people]) => [key, people.size]));
  res.json(recommend(p, pool.map((x) => hideSeller(x, viewer(req).id)), bought));
});

app.get('/api/products/:id/similar', async (req, res) => {
  const { p } = await findVisible(req);
  const sellers = await User.find({ role: p.retailer.role }).distinct('_id');
  const pool = await Product.find({ _id: { $ne: p._id }, retailer: { $in: sellers } })
    .populate('retailer', 'name role').sort('-createdAt').limit(400).lean();

  const mine = words(p.title);
  const found = pool.map((c) => {
    const theirs = words(c.title);
    const shared = mine.filter((w) => theirs.includes(w)).length;
    // same product type: the last word of one title (e.g. "shoes") appears in the other
    const sameType = mine.length > 0 && theirs.length > 0 && (theirs.includes(mine.at(-1)) || mine.includes(theirs.at(-1)));
    return { c, ok: sameType || shared >= 3, score: shared * 2 + (sameType ? 5 : 0) + (c.category === p.category ? 1 : 0) };
  }).filter((x) => x.ok).sort((a, b) => b.score - a.score).slice(0, 12).map((x) => x.c);

  res.json(found); // nothing similar = empty list = the page shows no recommendation section
});

app.get('/api/products/:id/reviews', async (req, res) => {
  const { p, me } = await findVisible(req);
  const [product, store] = await Promise.all([
    Review.find({ kind: 'product', product: p._id }).sort('-createdAt').lean(),
    Review.find({ kind: 'store', seller: p.retailer._id }).sort('-createdAt').lean(),
  ]);
  const bought = async (filter) => !!me.id && !!(await Order.exists({ customer: me.id, status: 'paid', ...filter }));
  res.json({
    product: summary(product, me),
    store: summary(store, me),
    canReview: {
      product: await bought({ 'items.product': p._id }),
      store: await bought({ 'items.retailer': p.retailer._id }),
    },
  });
});

app.post('/api/products/:id/reviews', auth(), async (req, res) => {
  const { p } = await findVisible(req);
  const kind = req.body.kind === 'store' ? 'store' : 'product';
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Choose 1 to 5 stars');
  const text = String(req.body.text ?? '').trim().slice(0, 1000);
  const bought = await Order.exists({
    customer: req.user.id, status: 'paid',
    ...(kind === 'store' ? { 'items.retailer': p.retailer._id } : { 'items.product': p._id }),
  });
  if (!bought) fail(403, 'Only buyers with a paid order can leave a review');
  const user = await User.findById(req.user.id);
  const filter = kind === 'store'
    ? { kind, author: req.user.id, seller: p.retailer._id }
    : { kind, author: req.user.id, product: p._id };
  // one review per buyer: writing again updates the old one
  await Review.findOneAndUpdate(filter, { ...filter, seller: p.retailer._id, authorName: user.name, rating, text },
    { upsert: true, runValidators: true });
  res.status(201).json({ ok: true });
});



// Checkout and orders (customers buy from retailers, retailers from wholesalers, wholesalers from manufacturers)
payments(app, { auth, adminOnly, SELLERS_FOR, FRONTEND_URL, mail, fail });
app.get('/api/orders', auth(), async (req, res) => {
  // Anything I bought (customers always, sellers with ?view=bought) versus orders I sell
  const mine = req.user.role === 'customer' || req.query.view === 'bought';
  const orders = await Order.find(mine ? { customer: req.user.id } : { 'items.retailer': req.user.id, status: 'paid' })
    .populate('customer', 'name email').sort('-createdAt').lean();
  if (!mine) orders.forEach((o) => {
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
  return user.role === 'retailer' ? { type } : { type, _id: null }; // only retailers see customer RFQs
};
app.get('/api/notifications', auth(), async (req, res) => {
  const me = new mongoose.Types.ObjectId(req.user.id);
  const rows = await Inquiry.aggregate([{ $unwind: '$unread' }, { $match: { unread: me } }, { $group: { _id: '$type', n: { $sum: 1 } } }]);
  res.json({ message: 0, rfq: 0, ...Object.fromEntries(rows.map((r) => [r._id, r.n])) });
});
app.get('/api/inquiries', auth(), async (req, res) => {
  const type = req.query.type === 'rfq' ? 'rfq' : 'message';
  const list = await Inquiry.find({ ...visible(req.user, type), hiddenFor: { $ne: req.user.id } }).populate('buyer seller', 'name role').sort('-updatedAt').lean();
  if (type === 'rfq' && req.user.role !== 'customer') {
    list.forEach((i) => { i.replies = i.replies.filter((r) => String(r.from) === req.user.id); });
  }
    list.forEach((i) => {
    if (i.seller && String(i.seller._id) !== req.user.id) {
      const sellerId = String(i.seller._id);
      const name = typeName(i.seller.role);
      i.seller = { ...i.seller, name };
      i.replies = i.replies.map((r) => (String(r.from) === sellerId ? { ...r, name } : r));
    }
    if (type === 'rfq' && req.user.role === 'customer') i.replies = i.replies.map((r) => ({ ...r, name: 'Retailer' }));
  });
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
    const owner = await User.findById(p.retailer);
    if (owner?.role !== SELLERS_FOR[req.user.role]) fail(403, 'You cannot contact this seller');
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
  await Inquiry.updateOne({ _id: i._id }, { 
    $set: { hiddenFor: [] }, 
    $push: {
    replies: { from: me, name: user.name, text: String(req.body.text) },
    unread: { $each: people.filter((id) => id !== me) },
  } });
  res.json({ ok: true });
});

app.delete('/api/inquiries/:id', auth(), async (req, res) => {
  const me = req.user.id;
  const result = await Inquiry.updateOne(
    { _id: req.params.id, type: 'message', $or: [{ buyer: me }, { seller: me }] },
    { $addToSet: { hiddenFor: me }, $pull: { unread: me } },
    { timestamps: false });
  if (!result.matchedCount) fail(404, 'Chat not found');
  res.json({ ok: true });
});

app.use('/api/admin', adminRouter);
app.use((err, req, res, next) => {
  uploadedFiles(req).forEach((f) => removeMedia(`/uploads/${f.filename}`)); // a failed save never leaves files behind
  const status = err.status || (err.code === 11000 || ['ValidationError', 'CastError', 'MulterError'].includes(err.name) ? 400 : 500);
  if (status === 500) console.error(err);
  const dupField = Object.keys(err.keyPattern || {})[0];
  const duplicate = dupField === 'email' ? 'That email is already registered'
    : dupField === 'key' ? 'That category already exists'
    : `Duplicate value in database field "${dupField}"`;
  res.status(status).json({ message: err.code === 11000 ? duplicate : status === 500 && !err.status ? 'Something went wrong' : err.message });
});

await mongoose.connect(DATABASE);
await User.syncIndexes();
await User.collection.updateMany({ admin: 1, role: { $ne: 'admin' } },
  [{ $set: { previousRole: '$role', role: 'admin' } }]);

// Save the built-in categories once, so deleted ones don't come back after a restart
const settings = mongoose.connection.collection('settings');
if (!(await settings.findOne({ name: 'categoriesSeeded' }))) {
  for (const name of DEFAULT_CATEGORIES) {
    const key = name.toLowerCase();
    await Category.updateOne({ key }, { $setOnInsert: { name, key } }, { upsert: true });
  }
  await settings.insertOne({ name: 'categoriesSeeded' });
}

app.listen(5000, () => console.log('API running on http://localhost:5000'));