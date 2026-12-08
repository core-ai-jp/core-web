import { describe, expect, it } from 'vitest';
import data from '../securityContent.json';
import { securityMonthlyTotal, stripePublicLink, securityBillingLinks } from '../securityBillingConfig';

describe('CORE Security monthly billing', () => {
  it.each([[1, 33000], [2, 36300], [3, 39600], [5, 46200], [10, 62700], [20, 95700]])('%i PCs costs %i JPY total', (pcs, total) => {
    expect(securityMonthlyTotal(pcs)).toBe(total);
    expect(data.pricing.examples.find(x => x.pcs === pcs)?.monthly).toBe(total);
  });
  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])('rejects invalid PC quantity %s', pcs => {
    expect(() => securityMonthlyTotal(pcs)).toThrow(RangeError);
  });
  it('never enables sandbox links through the live configuration', () => {
    expect(stripePublicLink('https://buy.stripe.com/test_abc123', 'payment')).toBeNull();
    expect(stripePublicLink('https://billing.stripe.com/p/login/test_abc123', 'portal')).toBeNull();
    expect(stripePublicLink('https://buy.stripe.com/test_abc123', 'payment', true)).toContain('/test_');
    expect(stripePublicLink('https://buy.stripe.com/abc123', 'payment', true)).toBeNull();
  });
  it.each(['', 'javascript:alert(1)', 'https://buy.stripe.com.evil.test/abc123', 'https://evil.test/abc123', 'https://buy.stripe.com@evil.test/abc123', 'https://buy.stripe.com/abc?key=secret', 'https://buy.stripe.com/abc#secret', 'https://user:pass@buy.stripe.com/abc123', 'http://buy.stripe.com/abc123'])('rejects an unsafe payment link', raw => {
    expect(stripePublicLink(raw, 'payment')).toBeNull();
  });
  it('uses the verified live checkout', () => {
    expect(securityBillingLinks().payment).toBe('https://buy.stripe.com/dRm5kDgDr5z16EF9iS2B200');
  });
});
