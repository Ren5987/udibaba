# TradeDock
A wholesale-style marketplace for retailers and customers.

## Run
1. Fill in `backend/.env`.
2. `cd backend && npm install && npm run dev`
3. In a second terminal: `cd frontend && npm install && npm run dev`
4. Open http://localhost:5173

## .env values
- DATABASE: MongoDB connection string (local or Atlas)
- JWT_SECRET: a long random string
- STRIPE_API_KEY: Stripe secret key (use a test key, sk_test_...)
- FRONTEND_URL: http://localhost:5173
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS: your email provider (email is skipped if SMTP_HOST is empty)

Test card: 4242 4242 4242 4242, any future date and any CVC.

## Before going live
- Add a Stripe webhook, so orders are confirmed even if the buyer closes the tab before returning.
- Reserve stock at checkout to prevent overselling.
- In production, serve `/api` from the same domain as the frontend (reverse proxy).
