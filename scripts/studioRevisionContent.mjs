import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const policy = JSON.parse(readFileSync(new URL('src/studio/revisionPolicy.json', root), 'utf8'));
const money = tier => `¥${tier.gross.toLocaleString('ja-JP')}${tier.from ? '〜' : ''}`;
const fees = policy.tiers.map(tier => `${tier.name}${money(tier)}（${policy.taxLabel}）`).join('、');
const clause = id => policy.clauses.find(item => item.id === id).body;
export const revisionSummary = `${policy.freeLabel}。追加修正は${fees}。`;
export const estimateNote = policy.estimateNote;
export const revisionFaq = [
  ['修正は何回まで無料ですか', `${clause('free')}${clause('instructions')}${clause('completion')}${clause('newRequests')}`],
  ['追加修正の料金はいくらですか', `${fees}。${policy.remake.description}${policy.remake.majorChangeGuide}${clause('paidApproval')}`],
  ['初回でも別途見積もりになる場合はありますか', `${clause('outOfScope')}${clause('defects')}`],
  ['既存の契約にも新料金が適用されますか', clause('existingContracts')],
];
export const revisionHtml = `<section id="revision-policy"><p>${policy.en}</p><h2>${policy.title}</h2><p>${policy.lead}</p><p><strong>${policy.freeLabel}</strong></p>${policy.tiers.map(tier => `<h3>${tier.en} — ${tier.name}</h3><p><strong>${money(tier)}（${policy.taxLabel}）</strong>：${tier.description}</p>`).join('')}<h3>${policy.remake.title}</h3><p>${policy.remake.description}</p><p>${policy.remake.majorChangeGuide}</p><dl>${policy.clauses.map(item => `<dt>${item.title}</dt><dd>${item.body}</dd>`).join('')}</dl></section>`;

/** Keep crawler-facing pages and downloadable pricing guidance on the same source. */
export function syncStudioRevisionDocuments() {
  const markdown = `<!-- STUDIO_REVISION_START -->\n## ${policy.en} — ${policy.title}\n\n${policy.lead}\n\n${policy.freeLabel}\n\n| 区分 | 料金（税込） | 対応範囲 |\n|---|---|---|\n${policy.tiers.map(tier => `| ${tier.name} | ${money(tier)} | ${tier.description} |`).join('\n')}\n\n${policy.remake.description}${policy.remake.majorChangeGuide}\n\n${policy.clauses.map(item => `- ${item.body}`).join('\n')}\n<!-- STUDIO_REVISION_END -->`;
  for (const name of ['public/pricing-studio.md', 'public/llms-studio.txt']) {
    const path = new URL(name, root);
    let text = readFileSync(path, 'utf8');
    text = text.replace(/修正は全プラン1回（2回目以降は1回 5,500円（税込 6,050円））。/g, `${policy.freeLabel}。`)
      .replace(/追加修正は全プラン共通で2回目以降[^\n]*/g, '')
      .replace(/発生しません。お見積り時点で金額を確定し、以後の追加費用はいただきません。/g, estimateNote)
      .replace(/お見積り時点で金額を確定し、以後の追加費用は発生しません。/g, estimateNote)
      .replace(/以後の追加費用なし。?/g, '追加の修正・制作は事前見積もり・ご了承後に着手。')
      .replace(/以後の追加費用は発生しない/g, '合意範囲の変更・追加は事前見積もりとご了承が必要')
      .replace(/最終更新: 2026-12-02（映像制作の税込表示を更新）/, `最終更新: ${policy.effectiveDate}（AI映像の修正料金・対応規定を更新）`);
    if (text.includes('<!-- STUDIO_REVISION_START -->')) {
      text = text.replace(/<!-- STUDIO_REVISION_START -->[\s\S]*?<!-- STUDIO_REVISION_END -->/, markdown);
    } else {
      const marker = name.endsWith('.md') ? '## ウェブサイト制作' : '## ウェブサイト制作';
      const offset = text.indexOf(marker);
      text = offset >= 0 ? text.slice(0, offset) + markdown + '\n\n' + text.slice(offset) : text + '\n\n' + markdown + '\n';
    }
    writeFileSync(path, text);
  }
  const homePath = new URL('studio.html', root);
  let home = readFileSync(homePath, 'utf8');
  const block = `<!-- STUDIO_REVISION_START -->${revisionHtml}<!-- STUDIO_REVISION_END -->`;
  if (home.includes('<!-- STUDIO_REVISION_START -->')) {
    home = home.replace(/<!-- STUDIO_REVISION_START -->[\s\S]*?<!-- STUDIO_REVISION_END -->/, block);
  } else {
    const legacy = /<p>修正は2回まで無料。3回目以降は1回 ¥5,500 です。<\/p>/;
    if (!legacy.test(home)) throw new Error('Studio home revision insertion point is missing');
    home = home.replace(legacy, block);
  }
  home = home.replace(/発生しません。お見積り時点で金額を確定し、以後の追加費用はいただきません。/g, estimateNote)
    .replace(/お見積り時点で金額を確定し、以後の追加費用はいただきません。/g, estimateNote)
    .replace(/この時点で金額を確定します。以後の追加費用はありません。/g, estimateNote);
  home = home.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, open, json, close) => {
    const data = JSON.parse(json);
    const visit = value => {
      if (!value || typeof value !== 'object') return;
      if (value['@type'] === 'FAQPage') {
        const questions = new Set(revisionFaq.map(([q]) => q));
        value.mainEntity = value.mainEntity.filter(item => !questions.has(item.name));
        value.mainEntity.push(...revisionFaq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })));
      }
      Object.values(value).forEach(visit);
    };
    visit(data);
    return open + JSON.stringify(data) + close;
  });
  writeFileSync(fileURLToPath(homePath), home);
}
