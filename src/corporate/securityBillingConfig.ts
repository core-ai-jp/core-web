import data from './securityContent.json';

export function securityMonthlyTotal(pcs: number): number {
  if (!Number.isSafeInteger(pcs) || pcs < data.pricing.minimumPcs) {
    throw new RangeError('PC台数は1以上の整数で指定してください。');
  }
  const total = data.pricing.base + Math.max(pcs - data.pricing.included, 0) * data.pricing.additional;
  if (!Number.isSafeInteger(total)) throw new RangeError('PC台数が多すぎます。');
  return total;
}

// Only durable Stripe public links belong in this config. Session URLs and keys do not.
export function stripePublicLink(raw: string, kind: 'payment' | 'portal', test = false): string | null {
  try {
    const url = new URL(raw);
    const host = kind === 'payment' ? 'buy.stripe.com' : 'billing.stripe.com';
    const prefix = kind === 'payment' ? '/' : '/p/login/';
    const pattern = new RegExp(`^${prefix}${test ? 'test_' : ''}[A-Za-z0-9]+$`);
    if (url.protocol !== 'https:' || url.host !== host || url.username || url.password
      || url.search || url.hash || !pattern.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function securityBillingLinks(test = false) {
  return {
    payment: stripePublicLink(test ? data.payment.testUrl : data.payment.url, 'payment', test),
    portal: stripePublicLink(test ? data.payment.testPortalUrl : data.payment.portalUrl, 'portal', test),
  };
}
