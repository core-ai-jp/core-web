# CORE Security billing integration

The monthly total is a fixed 33,000 JPY base plus 3,300 JPY for each PC, including Japanese consumption tax. PCs are counted from the first device, with a minimum of one. Additional inspection services are agreed separately and are not included in this checkout.

## Public site configuration

`src/corporate/securityContent.json` is the source for amounts and durable public Stripe links. `payment.url` and `payment.portalUrl` are intentionally empty until the live account, catalog, taxes, invoice issuer and deployment are verified and the billing change is approved. Never put Stripe keys or temporary Checkout/Portal session URLs in this file.

Local development supports `?billing_test=1`. This enables only `payment.testUrl` and `payment.testPortalUrl` and displays a test notice. Vite production builds ignore this switch. Live links reject test paths, arbitrary hosts, credentials, query parameters and fragments. The static route also rejects test links.

## Stripe catalog and checkout

- Reuse an existing compatible product/price/link in the correct company account. Compare currency, monthly interval, inclusive tax behavior and unit amounts before creating anything.
- Base: recurring JPY 33,000, quantity 1, quantity adjustment disabled.
- PCs: recurring JPY 3,300, initial quantity 1, adjustment allowed from 1 to 99. Larger orders require consultation; this is a checkout quantity limit, not a different price.
- Collect required business name, email and billing address. Use card payments and eligible card wallets; bank-transfer requests go to the company consultation address.
- Do not enable Managed Payments or an additional paid service by default. Automatic Stripe Tax was exercised in the sandbox only. A live tax registration and an appropriate product tax code require verification before enabling it in live mode. Setting inclusive tax behavior alone does not create a tax breakdown on invoices.
- Verify invoice/receipt download and payment-method updates in the customer portal. The test portal currently offers cancellation at period end and does not allow plan or quantity changes. Live cancellation settings must match the agreed contract.

## Release and operations gate

Before live release, confirm the account's invoice issuer details, registration number/status, tax settings and Stripe fees; agree the contract and cancellation terms; verify the live catalog/link; populate only verified live URLs; run build, billing checks and desktop/mobile QA; then release and verify the public page and the hosted checkout. Do not charge a real customer as a test.

No API keys or customer records are stored by this static site. Existing application Stripe endpoints are not automatically connected to this service. Subscription operations must include verified, signed lifecycle/risk event delivery (`checkout.session.completed`, subscription changes, `invoice.paid`, `invoice.payment_failed`, refunds, disputes and fraud warnings) and an operational response before calling automatic fulfillment complete. Neither the return page nor a successful front-end redirect authorizes service activation. Live event delivery and customer email receipt are still unverified.

Sandbox subscriptions may be cancelled after Stripe's test-data retention window. This is not a production contract term.
