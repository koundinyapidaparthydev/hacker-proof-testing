# Node account billing

The two supporter products are **$15 USD once** and **$5 USD monthly**. The server sets prices; neither product affects assessments, grades, roles or access. Live payment mode is off by default. The hosted Spark demo has no payment endpoint.

## Integration

- Call `installBilling({ app, db, origin, auth })` from `billing.js` once with Express 5, a persistent Node `DatabaseSync`, the trusted public origin and middleware setting `req.user.id` to a stable account ID.
- Before JSON parsing, use `express.raw({ type: 'application/json' })` on `POST /api/billing/webhook`. Exempt just that route from login, Origin and JSON checks. Keep same-origin and JSON checks on browser POSTs. Do not cache billing routes.
- Render `<Billing api={api} />` (named export from `Billing.jsx`) inside the account modal. `api(path, body?)` should return parsed JSON or throw on errors. Optionally reopen that modal on `/?billing=return` and `/?billing=cancel`. These parameters never confirm a payment.
- `GET /api/billing` returns mode, products and status. POST `{ "mode": "payment" }` or `{ "mode": "subscription" }` to `/api/billing/checkout`; POST `{}` to `/api/billing/portal`. Stripe returns a hosted `url`. Reopening an unfinished checkout reuses the session.

## Modes

With both keys absent, simulations stay in a separate SQLite table. Checkout records `simulated`, never `paid` or `active`. POST `{ "action": "cancel" }` to the portal to cancel a simulated subscription. Webhooks are disabled.

For Stripe testing, configure **server environment only**: `STRIPE_SECRET_KEY` (test secret key) and `STRIPE_WEBHOOK_SECRET` (test endpoint signing secret). Partial credentials, malformed keys and live credentials without explicit live mode disable billing. Use a dedicated database per Stripe sandbox. Enable the test customer portal with subscription cancellation; use test data only.

Configure a Stripe snapshot webhook at `/api/billing/webhook` with these events:

- `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`
- `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`

Refresh billing after returning from Stripe. A scheduled cancellation shows the end date; cancellation takes effect when confirmed. The one-time status records successful checkout, not refunds or disputes.

Run `node --test billing.test.js` on Node 22.24. Tests use loopback Express, in-memory SQLite, generated signatures and mocked Stripe resources. No Stripe account or credentials are needed.

## Live deployment requirements

The server requires an HTTPS origin, an explicit `HP_STRIPE_MODE=live`, a live secret key and a matching endpoint signing secret. Use an isolated database. The payment environment is locked on first configuration. A mismatch disables billing. No secrets belong in source control, Firebase Hosting or the frontend. Configure the webhook event list above and enable the customer portal for subscriptions. Use the [Stripe key guide](https://docs.stripe.com/keys) and [webhook documentation](https://docs.stripe.com/webhooks) to manage credentials and signed delivery.

Local tests intercept the Stripe transport and verify separation of environments, payment amounts, webhook signatures and subscription state changes. Passing tests do not confirm a live merchant connection. No live charges are made by these checks.
