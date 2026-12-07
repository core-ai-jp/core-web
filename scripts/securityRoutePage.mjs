import data from '../src/corporate/securityContent.json' with { type: 'json' };
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const p=s=>`<p>${esc(s)}</p>`;
const root='https://www.core-ai.jp';
const paymentUrl=/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(data.payment.url)?data.payment.url:null;
export const securityRoutePage={
 file:'corp-security.html',theme:'corp',url:root+data.seo.path,title:data.seo.title,description:data.seo.description,keywords:'CORE Security,コアセキュリティ,ネットバンキング,PHP,顧客情報,先行相談',og:root+data.seo.og,updatedAt:data.updatedAt,
 ld:[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'CORE',item:root+'/corp'},{'@type':'ListItem',position:2,name:data.name+'（仮称）',item:root+data.seo.path}]},{'@type':'Service',name:data.name+'（仮称）',description:data.hero.note,serviceType:'セキュリティ運用支援（準備中）',provider:{'@id':root+'/#org'},url:root+data.seo.path},{'@type':'FAQPage',mainEntity:data.faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}],
 body:`<p class="k">${data.name}（仮称） / ${data.stage}</p><h1>${data.hero.title.map(esc).join('')}</h1>${p(data.hero.lead)}${p(data.hero.note)}<p><a href="/corp/security#core-security-contact">${data.contact.cta}</a></p>
 <h2>3つの心配</h2>${data.concerns.map(x=>`<h3>${esc(x.title)}</h3>${p(x.body)}`).join('')}
 <h2>準備中の支援内容</h2>${data.services.map(x=>`<h3>${esc(x.title)}（${esc(x.label)}）</h3>${p(x.body)}${p(x.frequency)}`).join('')}
 <h2>${esc(data.realEstate.title)}</h2>${p(data.realEstate.body)}${p(data.realEstate.rule)}
 <h2>${data.pricing.label}</h2>${p(`基本月額${data.pricing.base.toLocaleString('ja-JP')}円（税込）・12回分の合計${data.pricing.annual.toLocaleString('ja-JP')}円（税込）。追加PC1台月${data.pricing.additional.toLocaleString('ja-JP')}円（税込）`)}${p(data.pricing.note)}${p(data.pricing.scope)}<ul>${data.pricing.examples.map(x=>`<li>${x.pcs===3?'1〜3':x.pcs}台：月${x.monthly.toLocaleString('ja-JP')}円（税込）</li>`).join('')}</ul>
 <h2>毎月のお支払い</h2>${p(data.payment.description)}${p(data.payment.note)}${paymentUrl?`<p><a href="${esc(paymentUrl)}">月額決済へ進む</a></p>`:p(data.payment.pending)}
 <h2>基本料金に含まないこと</h2><ul>${data.exclusions.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h2>始め方</h2><ol>${data.flow.map(x=>`<li>${esc(x.title)}：${esc(x.body)}</li>`).join('')}</ol><p>対象所有者の書面同意とサーバー等の利用規約を確認後に診断します。相談は契約や診断の同意になりません。</p>
 <h2>よくある質問</h2>${data.faq.map(([q,a])=>`<h3>${esc(q)}</h3>${p(a)}`).join('')}
 <h2>${esc(data.contact.title)}</h2>${p(data.contact.warning)}<p><a href="mailto:${esc(data.contact.email)}?subject=${encodeURIComponent(data.contact.emailSubject)}">メールで先行相談</a></p><p>参考情報・確認日 ${data.updatedAt}</p><ul>${data.sources.map(x=>`<li><a href="${x.url}">${esc(x.title)}</a></li>`).join('')}</ul>`,
 footer:'<a href="/corp">CORE ホーム</a> · <a href="/corp#services">事業一覧</a>'
};
