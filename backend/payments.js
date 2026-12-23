import multer from 'multer';
import { createHmac, createSign, randomUUID, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import Stripe from 'stripe';
import { User, Product, Order } from './models.js';
import { saveDoc, sendDoc, removeDoc } from './storage.js';

const env = process.env;
const live = env.PAYMENT_MODE === 'live';
const KHALTI = live ? 'https://khalti.com/api/v2' : 'https://dev.khalti.com/api/v2';
const ESEWA_FORM = live ? 'https://epay.esewa.com.np/api/epay/main/v2/form' : 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';
const ESEWA_STATUS = live ? 'https://epay.esewa.com.np/api/epay/transaction/status/' : 'https://rc.esewa.com.np/api/epay/transaction/status/';
const CIPS = live ? 'https://login.connectips.com' : 'https://uat.connectips.com'; // confirm the live address with NCHL

const ready = () => ({
  khalti: !!env.KHALTI_SECRET_KEY,
  esewa: !!(env.ESEWA_PRODUCT_CODE && env.ESEWA_SECRET_KEY),
  connectips: !!(env.CONNECTIPS_MERCHANT_ID && env.CONNECTIPS_APP_ID && env.CONNECTIPS_APP_PASSWORD && env.CONNECTIPS_KEY_PATH),
  bank: !!env.BANK_ACCOUNT_NUMBER,
});

const sign = (text) => createSign('RSA-SHA256').update(text).sign(readFileSync(env.CONNECTIPS_KEY_PATH), 'base64');
const paisa = (order) => Math.round(order.total * 100);
const rupees = (order) => String(paisa(order) / 100);

export default function payments(app, { auth, adminOnly, SELLERS_FOR, FRONTEND_URL, mail, fail }) {
  const khalti = async (path, body) => {
    const r = await fetch(KHALTI + path, {
      method: 'POST',
      headers: { Authorization: `Key ${env.KHALTI_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('Khalti:', data); fail(400, 'Khalti could not process this payment (minimum is Rs. 10)'); }
    return data;
  };

  // Each gateway returns where to send the buyer
  const start = {
    async stripe(order) {
      const s = await new Stripe(env.STRIPE_API_KEY).checkout.sessions.create({
        mode: 'payment',
        line_items: order.items.map((i) => ({ quantity: i.qty, price_data: { currency: 'usd', unit_amount: Math.round(i.price * 100), product_data: { name: i.title } } })),
        success_url: `${FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${FRONTEND_URL}/cart`,
      });
      order.txnId = s.id;
      return { url: s.url };
    },
    async khalti(order) {
      const data = await khalti('/epayment/initiate/', {
        return_url: `${FRONTEND_URL}/success`,
        website_url: FRONTEND_URL,
        amount: paisa(order),
        purchase_order_id: order.id,
        purchase_order_name: `Order ${order.id}`,
      });
      order.txnId = data.pidx;
      return { url: data.payment_url };
    },
    async esewa(order) {
      order.txnId = `${order.id}-${Date.now()}`;
      const total = rupees(order);
      const message = `total_amount=${total},transaction_uuid=${order.txnId},product_code=${env.ESEWA_PRODUCT_CODE}`;
      return { url: ESEWA_FORM, fields: {
        amount: total, tax_amount: '0', total_amount: total, product_service_charge: '0', product_delivery_charge: '0',
        transaction_uuid: order.txnId, product_code: env.ESEWA_PRODUCT_CODE,
        success_url: `${FRONTEND_URL}/success`, failure_url: `${FRONTEND_URL}/cart`,
        signed_field_names: 'total_amount,transaction_uuid,product_code',
        signature: createHmac('sha256', env.ESEWA_SECRET_KEY).update(message).digest('base64'),
      } };
    },
    async connectips(order) {
      order.txnId = 'T' + randomBytes(8).toString('hex');
      const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu' }).format(new Date()).replaceAll('/', '-');
      const fields = {
        MERCHANTID: env.CONNECTIPS_MERCHANT_ID, APPID: env.CONNECTIPS_APP_ID, APPNAME: env.CONNECTIPS_APP_NAME,
        TXNID: order.txnId, TXNDATE: date, TXNCRNCY: 'NPR', TXNAMT: String(paisa(order)),
        REFERENCEID: order.txnId, REMARKS: 'TradeDock order', PARTICULARS: 'TradeDock order',
      };
      const text = Object.entries(fields).map(([k, v]) => `${k}=${v}`).join(',') + ',TOKEN=TOKEN';
      return { url: `${CIPS}/connectipswebgw/loginpage`, fields: { ...fields, TOKEN: sign(text) } };
    },
    async bank() { return { bank: true }; },
  };

  // Ask the gateway itself whether the money arrived; never trust the redirect
  const verify = {
    async khalti(o) {
      const d = await khalti('/epayment/lookup/', { pidx: o.txnId });
      return d.status === 'Completed' && Number(d.total_amount) === paisa(o);
    },
    async esewa(o) {
      const q = new URLSearchParams({ product_code: env.ESEWA_PRODUCT_CODE, total_amount: rupees(o), transaction_uuid: o.txnId });
      const d = await (await fetch(`${ESEWA_STATUS}?${q}`)).json();
      return d.status === 'COMPLETE';
    },
    async connectips(o) {
      const { CONNECTIPS_MERCHANT_ID: merchantId, CONNECTIPS_APP_ID: appId, CONNECTIPS_APP_PASSWORD: password } = env;
      const token = sign(`MERCHANTID=${merchantId},APPID=${appId},REFERENCEID=${o.txnId},TXNAMT=${paisa(o)}`);
      const r = await fetch(`${CIPS}/connectipswebws/api/creditor/validatetxn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${appId}:${password}`).toString('base64') },
        body: JSON.stringify({ merchantId: Number(merchantId), appId, referenceId: o.txnId, txnAmt: paisa(o), token }),
      });
      return (await r.json()).status === 'SUCCESS';
    },
  };

  const markPaid = async (order) => {
    const first = await Order.findOneAndUpdate({ _id: order._id, status: { $ne: 'paid' } }, { status: 'paid' });
    if (!first) return;
    for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.qty } });
    const people = await User.find({ _id: [order.customer, ...order.items.map((i) => i.retailer)] });
    people.forEach((u) => mail(u.email, `Order ${order.id} paid`, `Order ${order.id} is paid. See: ${FRONTEND_URL}/orders`));
  };

  app.get('/api/payment-methods', (req, res) => res.json({
    methods: ready(),
    bank: { name: env.BANK_NAME, holder: env.BANK_ACCOUNT_NAME, number: env.BANK_ACCOUNT_NUMBER },
  }));

  app.post('/api/checkout', auth(), async (req, res) => {
    const method = String(req.body.method || '');
    if (!ready()[method]) fail(400, 'This payment method is not set up yet');
    const sellerType = SELLERS_FOR[req.user.role];
    if (!sellerType) fail(403, 'Your account type cannot buy products');
    const items = [];
    for (const { id, qty } of req.body.items || []) {
      const p = await Product.findById(String(id));
      if (!p) fail(400, 'A product in your cart no longer exists');
      const seller = await User.findById(p.retailer);
      if (seller?.role !== sellerType) fail(403, `${p.title} is not available to your account type`);
      if (!Number.isInteger(qty) || qty < p.moq || qty > p.stock) fail(400, `${p.title}: order between ${p.moq} and ${p.stock}`);
      items.push({ product: p._id, retailer: p.retailer, title: p.title, qty, price: qty >= p.bulkQty ? p.bulkPrice : p.price });
    }
    if (!items.length) fail(400, 'Your cart is empty');
    const total = items.reduce((s, i) => s + i.qty * i.price, 0);
    const order = await Order.create({ customer: req.user.id, items, total, address: req.body.address, method });
    try {
      const next = await start[method](order);
      await order.save();
      res.json(next);
    } catch (e) {
      await order.deleteOne();
      throw e;
    }
  });

  app.post('/api/orders/confirm', auth(), async (req, res) => {
    const { session_id, pidx, TXNID, data } = req.body;
    let ref = session_id || pidx || TXNID;
    if (data) {
      try { ref = JSON.parse(Buffer.from(String(data), 'base64').toString()).transaction_uuid; }
      catch { fail(400, 'Invalid payment response'); }
    }
    if (!ref) fail(400, 'Missing payment reference');
    const order = await Order.findOne({ txnId: String(ref), customer: req.user.id });
    if (!order) fail(404, 'Order not found');
    if (order.status !== 'paid') {
      if (!(await verify[order.method]?.(order))) fail(400, 'Payment not completed');
      await markPaid(order);
    }
    res.json({ ok: true });
  });

  // Bank transfer: the buyer uploads a receipt, an admin checks the bank and approves
  const types = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
  const receipt = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => types[file.mimetype] ? cb(null, true)
      : cb(Object.assign(new Error('Use a PDF, JPG or PNG file'), { status: 400 })),
  }).single('receipt');

  app.post('/api/orders/:id/receipt', auth(), receipt, async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user.id, method: 'bank', status: { $ne: 'paid' } });
    if (!order) fail(404, 'Order not found');
    if (!req.file) fail(400, 'Choose your receipt file');
    const name = randomUUID() + types[req.file.mimetype];
    await saveDoc(name, req.file.buffer, req.file.mimetype);
    await removeDoc(order.receipt);
    Object.assign(order, { receipt: name, status: 'review', note: '' });
    await order.save();
    res.json({ ok: true });
  });

  app.get('/api/payments/bank', adminOnly, async (req, res) => {
    res.json(await Order.find({ method: 'bank', status: 'review' }).populate('customer', 'name email').sort('updatedAt'));
  });
  app.get('/api/payments/:id/receipt', adminOnly, async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order?.receipt) fail(404, 'Receipt not found');
    await sendDoc(res, order.receipt);
  });
  app.patch('/api/payments/:id', adminOnly, async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, method: 'bank', status: 'review' });
    if (!order) fail(404, 'Payment not found');
    if (req.body.approve === true) await markPaid(order);
    else await Order.updateOne({ _id: order._id }, { status: 'pending', note: 'Receipt rejected. Please upload a correct one.' });
    res.json({ ok: true });
  });

    // Unpaid orders only; first make sure the gateway hasn't already taken the money
  const unpaid = async (req) => {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user.id, status: 'pending' });
    if (!order) fail(404, 'This order can no longer be changed');
    if (order.txnId && await verify[order.method]?.(order).catch(() => false)) {
      await markPaid(order);
      fail(400, 'This order is already paid');
    }
    return order;
  };

  app.delete('/api/orders/:id', auth(), async (req, res) => {
    const order = await unpaid(req);
    await removeDoc(order.receipt);
    await order.deleteOne();
    res.json({ ok: true });
  });

  app.post('/api/orders/:id/pay', auth(), async (req, res) => {
    const method = String(req.body.method || '');
    if (!ready()[method]) fail(400, 'This payment method is not set up yet');
    const order = await unpaid(req);
    for (const i of order.items) {
      const p = await Product.findById(i.product);
      if (!p || p.stock < i.qty) fail(400, `${i.title} no longer has enough stock`);
    }
    Object.assign(order, { method, txnId: undefined, note: '' });
    const next = await start[method](order);
    await order.save();
    res.json(next);
  });
}