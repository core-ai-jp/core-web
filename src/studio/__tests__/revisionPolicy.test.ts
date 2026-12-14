import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { REVISION_POLICY, REVISION_FAQ, REVISION_FEE_SUMMARY } from '../revisionPolicy';
import { FILM_PLANS, MONTHLY_PLANS } from '../film';
import { STUDIO_FAQ } from '../plans';

const read = (name: string) => readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8');

describe('Studio revision policy across customer-facing surfaces', () => {
  it('uses the approved tax-inclusive prices without adding consumption tax again', () => {
    expect(REVISION_POLICY.tiers.map(tier => tier.gross)).toEqual([11000, 22000, 55000]);
    expect(REVISION_POLICY.tiers.map(tier => tier.from)).toEqual([false, false, true]);
    expect(REVISION_FEE_SUMMARY).toContain('¥55,000〜（税込）');
    expect(FILM_PLANS.map(plan => plan.priceYen)).toEqual([98000, 140800, 327800]);
    expect(MONTHLY_PLANS.map(plan => plan.priceYen)).toEqual([110000, 220000, 440000, 660000]);
  });

  it('retains all eight protections including defects and existing contracts', () => {
    expect(REVISION_POLICY.clauses).toHaveLength(8);
    expect(REVISION_POLICY.clauses.find(item => item.id === 'defects')?.body).toContain('無償で対応');
    expect(REVISION_POLICY.clauses.find(item => item.id === 'existingContracts')?.body).toContain('遡及適用しません');
    expect(REVISION_POLICY.clauses.find(item => item.id === 'outOfScope')?.body).toContain('初回であっても');
  });

  it('publishes every clause and every tier in generated HTML and pricing documents', () => {
    for (const name of ['studio-film.html', 'public/pricing-studio.md', 'public/llms-studio.txt']) {
      const text = read(name);
      for (const clause of REVISION_POLICY.clauses) expect(text, `${name}: ${clause.id}`).toContain(clause.body);
      for (const tier of REVISION_POLICY.tiers) expect(text, `${name}: ${tier.id}`).toContain(tier.gross.toLocaleString('ja-JP'));
      expect(text).toContain('30〜50%');
      expect(text).not.toMatch(/5,500|6,050|修正は2回まで無料/);
    }
  });

  it('keeps rendered and structured FAQ answers aligned with the policy', () => {
    for (const faq of REVISION_FAQ) {
      expect(STUDIO_FAQ).not.toContainEqual(faq);
      const html = read('studio-film.html');
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      expect(blocks.some(block => block[1].includes(JSON.stringify(faq.a)))).toBe(true);
    }
  });

  it('keeps the revision section and revision FAQ out of the home page', () => {
    const home = read('studio.html');
    expect(home).not.toContain('id="revision-policy"');
    expect(home).not.toContain('MINOR REVISION');
    for (const faq of REVISION_FAQ) expect(home).not.toContain(faq.q);
  });
});
