import policy from './revisionPolicy.json';

export const REVISION_POLICY = policy;
export const revisionPrice = (tier: typeof policy.tiers[number]) =>
  `¥${tier.gross.toLocaleString('ja-JP')}${tier.from ? '〜' : ''}`;
export const REVISION_FEE_SUMMARY = policy.tiers
  .map(tier => `${tier.name}${revisionPrice(tier)}（${policy.taxLabel}）`).join('、');
export const REVISION_SUMMARY = `${policy.freeLabel}。追加修正は${REVISION_FEE_SUMMARY}。`;
const clause = (id: string) => policy.clauses.find(item => item.id === id)!.body;

export const REVISION_FAQ = [
  { q: '修正は何回まで無料ですか', a: `${clause('free')}${clause('instructions')}${clause('completion')}${clause('newRequests')}` },
  { q: '追加修正の料金はいくらですか', a: `${REVISION_FEE_SUMMARY}。${policy.remake.description}${policy.remake.majorChangeGuide}${clause('paidApproval')}` },
  { q: '初回でも別途見積もりになる場合はありますか', a: `${clause('outOfScope')}${clause('defects')}` },
  { q: '既存の契約にも新料金が適用されますか', a: clause('existingContracts') },
];
