import data from '../src/corporate/securityContent.json' with { type: 'json' };
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const p=s=>`<p>${esc(s)}</p>`;
const root='https://www.core-ai.jp';
const paymentUrl=/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(data.payment.url)?data.payment.url:null;
const portalUrl=/^https:\/\/billing\.stripe\.com\/p\/login\/[A-Za-z0-9]+$/.test(data.payment.portalUrl)?data.payment.portalUrl:null;
export const securityRoutePage={
 file:'corp-security.html',theme:'corp',url:root+data.seo.path,title:data.seo.title,description:data.seo.description,keywords:'CORE Security,コアセキュリティ,中小企業 セキュリティ,情報漏えい対策,AI セキュリティ,設定改善,継続改善',og:root+data.seo.og,updatedAt:data.updatedAt,
 ld:[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'CORE',item:root+'/corp'},{'@type':'ListItem',position:2,name:data.name,item:root+data.seo.path}]},{'@type':'Service',name:data.name,description:data.hero.lead,serviceType:'企業の情報対策・AIを活用した対策実装・継続改善',offers:{'@type':'Offer',price:data.pricing.base+data.pricing.additional*Math.max(data.pricing.minimumPcs-data.pricing.included,0),priceCurrency:'JPY',description:`月額・お支払総額・PC1台込み。基本${data.pricing.base.toLocaleString('ja-JP')}円（PC1台込み）＋追加PC1台につき${data.pricing.additional.toLocaleString('ja-JP')}円`},areaServed:'JP',provider:{'@id':root+'/#org'},url:root+data.seo.path},{'@type':'FAQPage',mainEntity:data.faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}],
 body:`<p class="k">${data.name} / ${esc(data.hero.eyebrow)}</p><h1>${data.hero.title.map(esc).join('')}</h1>${p(data.hero.lead)}${p(`基本月額${data.pricing.base.toLocaleString('ja-JP')}円（PC1台込み）＋追加PC1台につき月額${data.pricing.additional.toLocaleString('ja-JP')}円（お支払総額）。初回点検は基本料金に含みます。${data.hero.promises.join('。')}。`)}<p><a href="/corp/security#core-security-contact">${data.contact.cta}</a></p>${paymentUrl?`<p><a href="${esc(paymentUrl)}">月額33,000円・PC1台込みで申し込む</a></p>`:''}
 <h2>弱点を見つけ、対策を実装し、守り続ける</h2>${data.commitments.map(x=>`<h3>${esc(x.title)}</h3>${p(x.body)}`).join('')}
 <h2>PC・情報共有・業務手順の対策</h2><ul>${data.pricing.targets.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h2>起こりうる場面と最初の対処（例示）</h2>${data.scenes.map(x=>`<h3>${esc(x.title)}</h3>${p('兆候：'+x.sign)}${p('最初の対処：'+x.action)}${p('担当：'+x.owner)}`).join('')}
 <h2>対策と改善の記録（見本・架空データ）</h2>${p(data.report.summary)}<ul>${data.report.rows.map(r=>`<li>${esc(r.area)}・${esc(r.item)}：${esc(data.statuses[r.status].label)}（${esc(r.basis)}／${esc(r.owner)}）</li>`).join('')}</ul>
 <h2>役割分担</h2><ul>${data.roles.map(r=>`<li>${esc(r.task)}：貴社＝${esc(r.client)}／CORE＝${esc(r.core)}</li>`).join('')}</ul>
 <h2>AIを活用した対策の実装と情報の扱い</h2><ul>${data.dataHandling.never.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${p(data.dataHandling.ai)}
 <h2>異常時の連絡表</h2>${data.incidents.map(x=>`<h3>${esc(x.case)}</h3>${p('貴社の最初の行動：'+x.first)}${p('COREの一次相談：'+x.core)}${p('次の連絡先：'+x.next)}`).join('')}
 <h2>導入の流れ（初回60〜90分）</h2><ol>${data.onboarding.map(x=>`<li>${esc(x.title)}（${esc(x.time)}）：${esc(x.body)}</li>`).join('')}</ol>${p(data.acceptance)}
 <h2>${esc(data.pricing.label)}</h2>${p(`基本月額${data.pricing.base.toLocaleString('ja-JP')}円（お支払総額）。PC1台分を含み、2台目以降は追加1台ごとに月額${data.pricing.additional.toLocaleString('ja-JP')}円（お支払総額）。`)}<ul>${data.pricing.includes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><ul>${data.pricing.examples.map(x=>`<li>${x.pcs}台：月${x.monthly.toLocaleString('ja-JP')}円（お支払総額）</li>`).join('')}</ul>${p(data.pricing.note)}
 <h2>追加できる点検（1項目ごとに月額${data.pricing.addonPrice.toLocaleString('ja-JP')}円・お支払総額）</h2>${data.pricing.addons.map(x=>`<h3>${esc(x.title)}</h3>${p(x.body)}`).join('')}${p(data.pricing.addonNote)}
 <h2>基本に含まないこと</h2><ul>${data.pricing.excluded.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h2>毎月のお支払い</h2>${p(data.payment.description)}${p(data.payment.note)}${paymentUrl?`<p><a href="${esc(paymentUrl)}">カードで月額決済へ進む</a></p>`:p(data.payment.pending)}${portalUrl?`<p><a href="${esc(portalUrl)}">請求書・カード情報を管理する</a></p>`:''}<p><a href="mailto:${esc(data.contact.email)}?subject=${encodeURIComponent('CORE Security 銀行振込・請求書払いのご相談')}">銀行振込・請求書払いを相談する</a></p>
 <h2>よくある質問</h2>${data.faq.map(([q,a])=>`<h3>${esc(q)}</h3>${p(a)}`).join('')}
 <h2>${esc(data.contact.title)}</h2>${p(data.contact.body)}${p(data.contact.warning)}<p><a href="mailto:${esc(data.contact.email)}?subject=${encodeURIComponent(data.contact.emailSubject)}">${data.contact.cta}</a></p><p>参考情報・確認日 ${data.updatedAt}</p><ul>${data.sources.map(x=>`<li><a href="${x.url}">${esc(x.title)}</a></li>`).join('')}</ul>`,
 footer:'<a href="/corp">CORE ホーム</a> · <a href="/corp#services">事業一覧</a>'
};
