import { useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck, Landmark, FileLock, MonitorCheck, KeyRound, EyeOff, ClipboardCheck, Check, Siren, Building2, Mail, FileText } from 'lucide-react';
import data from './securityContent.json';
import { securityMonthlyTotal, securityBillingLinks } from './securityBillingConfig';
import CorpContactForm from './CorpContactForm';
import SecurityBilling from './SecurityBilling';
import { COMPANY_INFO } from '../data/companyInfo';
import './security.css';

type Status = keyof typeof data.statuses;
const money = (n: number) => n.toLocaleString('ja-JP');
const commitIcons = [ShieldCheck, KeyRound, MonitorCheck, ClipboardCheck];
const targetIcons = [MonitorCheck, FileLock, Landmark];

function Pill({ s }: { s: Status }) {
  return <span className={`sec-pill sec-pill-${s}`}>{data.statuses[s].label}</span>;
}

function ReportSample({ compact = false }: { compact?: boolean }) {
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const rows = compact ? data.report.rows.filter((_, i) => [0, 2, 4, 5, 7].includes(i)) : data.report.rows;
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    data.report.rows.forEach(r => { c[r.status] = (c[r.status] ?? 0) + 1; });
    return c;
  }, []);
  const shown = filter === 'all' ? rows : rows.filter(r => r.status === filter);
  return <div className={`sec-report${compact ? ' sec-report-compact' : ''}`}>
    <div className="sec-report-head">
      <div><p className="sec-report-label"><FileText size={16} aria-hidden="true" />月次報告書 {data.report.month}</p><p className="sec-report-meta">作成：株式会社CORE ／ 報告日 {data.report.date}</p></div>
      <span className="sec-sample">見本・架空データ</span>
    </div>
    <p className="sec-report-summary"><strong>今月の結論</strong>{data.report.summary}</p>
    {!compact && <div className="sec-filter" role="group" aria-label="状態で絞り込む">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>すべて {data.report.rows.length}</button>
      {(Object.keys(data.statuses) as Status[]).map(s => <button type="button" key={s} aria-pressed={filter === s} className={`sec-filter-${s}`} onClick={() => setFilter(s)}>{data.statuses[s].label} {counts[s] ?? 0}</button>)}
    </div>}
    <ul className="sec-report-rows">
      {shown.map(r => <li key={r.item}>
        <span className="sec-area">{r.area}</span>
        <div className="sec-row-main"><strong>{r.item}</strong>{!compact && <small>{r.basis}</small>}</div>
        {!compact && <span className="sec-row-owner">{r.owner}<small>{r.due}</small></span>}
        {!compact && <span className="sec-row-diff">{r.diff}</span>}
        <Pill s={r.status as Status} />
      </li>)}
    </ul>
    {!compact && <div className="sec-report-foot">
      <div><p className="sec-mini-title">持ち越し（優先順）</p><ol>{data.report.carryOver.map(x => <li key={x}>{x}</li>)}</ol></div>
      <div className="sec-decision"><p className="sec-mini-title">経営者のご判断 1件</p><p>{data.report.decision}</p></div>
    </div>}
    {compact && <p className="sec-report-decision"><span>経営者のご判断</span>1件 ― 顧客書類フォルダの共有を停止するか</p>}
  </div>;
}

function SelfCheck() {
  const [answers, setAnswers] = useState<Record<number, 'yes' | 'no'>>({});
  const answered = Object.keys(answers).length;
  const gaps = data.selfCheck.filter((_, i) => answers[i] === 'no');
  const done = answered === data.selfCheck.length;
  const body = `${data.contact.emailBody}\n\n【セルフチェックで「いいえ・わからない」だった項目】\n${gaps.length ? gaps.map(g => `・${g}`).join('\n') : '・なし'}`;
  return <div className="sec-check">
    <ol>
      {data.selfCheck.map((q, i) => <li key={q}>
        <p><span>Q{i + 1}</span>{q}</p>
        <div className="sec-check-choice" role="group" aria-label={`Q${i + 1}の答え`}>
          <button type="button" aria-pressed={answers[i] === 'yes'} onClick={() => setAnswers(a => ({ ...a, [i]: 'yes' }))}>はい</button>
          <button type="button" aria-pressed={answers[i] === 'no'} onClick={() => setAnswers(a => ({ ...a, [i]: 'no' }))}>いいえ・わからない</button>
        </div>
      </li>)}
    </ol>
    <div className="sec-check-result" aria-live="polite">
      {!done && <p>{answered} / {data.selfCheck.length} 問に回答済みです。回答内容が自動で送信されることはございません。</p>}
      {done && gaps.length === 0 && <><p className="sec-check-score">すべて「はい」とご回答いただきました。</p><p>この状態を継続して維持し、環境の変化に合わせて対策を改善することが、CORE Securityの役割です。</p></>}
      {done && gaps.length > 0 && <><p className="sec-check-score">確認が必要な項目が {gaps.length} 件ございます。</p><p>初回点検では、これら{gaps.length}項目の状態を優先して確認し、担当者と期限を定めます。</p><p className="sec-note">下のボタンを押すとメールアプリが起動し、該当項目が本文に記載されます。送信前に内容の確認・削除が可能です。</p>
        <a className="sec-button" href={`mailto:${data.contact.email}?subject=${encodeURIComponent(data.contact.emailSubject)}&body=${encodeURIComponent(body)}`}>この結果を添えて相談する<ArrowRight size={18} aria-hidden="true" /></a></>}
    </div>
  </div>;
}

export default function SecurityPage() {
  const checkout = securityBillingLinks().payment;
  const mail = `mailto:${data.contact.email}?subject=${encodeURIComponent(data.contact.emailSubject)}&body=${encodeURIComponent(data.contact.emailBody)}`;
  return <main className="sec-page" id="core-security-top">
    <section className="sec-hero-band" aria-labelledby="sec-title"><div className="sec-hero sec-wrap">
      <div className="sec-hero-copy">
        <p className="sec-kicker">CORE Security <span>{data.hero.eyebrow}</span></p>
        <h1 id="sec-title">{data.hero.title.map(line => <span key={line}>{line}</span>)}</h1>
        <p className="sec-lead">{data.hero.lead}</p>
        <div className="sec-cta-row">
          <a className="sec-button" href={checkout ?? "#core-security-contact"}>{checkout ? `月額${money(data.pricing.base)}円で申し込む` : data.contact.cta}<ArrowRight size={20} aria-hidden="true" /></a>
          <a className="sec-button-ghost" href="#core-security-pricing">プラン・支援内容を見る</a>
        </div>
        <p className="sec-hero-price"><strong>基本月額{money(data.pricing.base)}円</strong><span> ／ 追加PC1台につき{money(data.pricing.additional)}円／月</span><span>（PC1台込み／初回点検を含む）</span></p>
        <ul className="sec-promises">{data.hero.promises.map(p => <li key={p}><Check size={18} aria-hidden="true" />{p}</li>)}</ul>
      </div>
      <figure className="sec-hero-visual sec-protection" aria-label={data.protection.subtitle}>
        <div className="sec-protection-head"><ShieldCheck size={36} aria-hidden="true" /><div><p>{data.protection.subtitle}</p><h2>{data.protection.title}</h2></div></div>
        <ol>{data.protection.steps.map((step,i)=><li key={step.title}><span className="sec-protection-number">0{i+1}</span><div><h3>{step.title}</h3><p>{step.body}</p></div></li>)}</ol>
        <figcaption>{data.protection.note}</figcaption>
      </figure>
    </div></section>

    <div className="sec-nav"><nav className="sec-wrap" aria-label="CORE Securityのページ内案内">
      <a href="#core-security-support">支援内容</a><a href="#core-security-data">AIと実装</a><a href="#core-security-report">改善の記録</a><a href="#core-security-roles">役割分担</a><a href="#core-security-data">情報の扱い</a><a href="#core-security-pricing">プラン・お申し込み</a><a href="#core-security-check">セルフチェック</a><a href="#core-security-faq">よくある質問</a>
    </nav></div>

    <section className="sec-section sec-wrap" id="core-security-support" aria-labelledby="sec-commit-title">
      <p className="sec-kicker">WHAT CORE DOES</p>
      <h2 id="sec-commit-title">情報対策の穴を、<br className="sec-br" />実装と継続改善で塞いでいく。</h2>
      <p className="sec-lead">守るべき情報と現場の環境を確認し、対策を具体化。設定や業務手順へ落とし込み、対策が機能する状態を継続的に支えます。</p>
      <div className="sec-commit">{data.commitments.map((c, i) => { const Icon = commitIcons[i]; return <article key={c.title}><Icon size={26} aria-hidden="true" /><h3>{c.title}</h3><p>{c.body}</p></article>; })}</div>
    </section>

    <section className="sec-tint" aria-labelledby="sec-scope-title"><div className="sec-section sec-wrap">
      <div className="sec-split">
        <div><p className="sec-kicker">PROTECT YOUR BUSINESS</p><h2 id="sec-scope-title">PC・情報共有・業務手順。<br />身近な弱点から、対策を進める。</h2><p className="sec-lead">保護や更新が止まったPC、開いたままの共有リンク、残った退職者の権限。日々の変化で生まれる穴を確認し、合意範囲で対策を実装します。月次の再点検で設定や運用の抜けを追いかけ、リスクを減らし続けます。</p></div>
        <ul className="sec-targets">{data.pricing.targets.map((t, i) => { const Icon = targetIcons[i]; return <li key={t}><Icon size={24} aria-hidden="true" /><span>{t}</span><small>{['端末一覧・最終通信・保護・警告・更新・暗号化', '外部共有・退職者の権限・バックアップと復元', '通知・上限・二名承認・振込先変更の確認手順'][i]}</small></li>; })}</ul>
      </div>
      <h3 className="sec-sub">事後の対応では、業務の停止を招きかねません。<span>不動産・士業・小売業など、顧客情報と送金を扱う企業で想定される事例（例示）</span></h3>
      <div className="sec-scenes">{data.scenes.map((s, i) => <article key={s.title}>
        <span className="sec-index">0{i + 1}</span><h4>{s.title}</h4>
        <dl><dt>兆候</dt><dd>{s.sign}</dd><dt>最初の対処</dt><dd>{s.action}</dd><dt>担当</dt><dd>{s.owner}</dd></dl>
      </article>)}</div>
    </div></section>

    <section className="sec-section sec-wrap" id="core-security-data" aria-labelledby="sec-data-title">
      <div className="sec-split">
        <div><p className="sec-kicker">DATA HANDLING</p><h2 id="sec-data-title">AIを、対策の実装と<br />継続改善に活かす。</h2><p className="sec-lead">{data.dataHandling.screen}</p>
          <ul className="sec-never">{data.dataHandling.never.map(x => <li key={x}><EyeOff size={18} aria-hidden="true" />{x}</li>)}</ul></div>
        <div className="sec-ai"><ShieldCheck size={28} aria-hidden="true" /><h3>AIで具体化し、COREが検証して実装する。</h3><p>{data.dataHandling.ai}</p>
          <ol className="sec-ai-flow"><li>弱点を整理<small>承認済み・非機密</small></li><li>AIで対策作成<small>設定案・手順・コード</small></li><li>COREが検証<small>影響・実行範囲を確認</small></li><li>承認後に実装<small>適用後の状態を再確認</small></li></ol></div>
      </div>
    </section>


    <section className="sec-section sec-wrap" id="core-security-report" aria-labelledby="sec-report-title">
      <div className="sec-section-head"><div><p className="sec-kicker">MONTHLY REPORT</p><h2 id="sec-report-title">何を直し、何が残ったか。<br />改善の進捗を、見える形に。</h2></div>
        <p>実施した対策とその結果、次に塞ぐべき穴を報告します。状態・根拠・担当者・期限を整理し、対策が完了するまで追跡。報告書は、セキュリティを維持するための改善記録です。</p></div>
      <ReportSample />
      <dl className="sec-legend">{(Object.keys(data.statuses) as Status[]).map(s => <div key={s}><dt><Pill s={s} /></dt><dd>{data.statuses[s].meaning}</dd></div>)}</dl>
    </section>

    <section className="sec-tint" id="core-security-roles" aria-labelledby="sec-roles-title"><div className="sec-section sec-wrap">
      <p className="sec-kicker">RESPONSIBILITY</p>
      <h2 id="sec-roles-title">COREが対策を進め、<br />貴社が実施範囲を承認する。</h2>
      <p className="sec-lead">対策を進める担当と承認する担当を明確にします。COREはAIを使った対策の具体化・検証・実装支援を担い、権限や範囲を超える変更は行いません。</p>
      <div className="sec-roles" role="table" aria-label="貴社とCOREの役割分担">
        <div className="sec-roles-row sec-roles-head" role="row"><span role="columnheader">項目</span><span role="columnheader">貴社</span><span role="columnheader">CORE</span></div>
        {data.roles.map(r => <div className="sec-roles-row" role="row" key={r.task}><span role="rowheader">{r.task}</span><span role="cell"><b className="sec-cell-label">貴社：</b>{r.client}</span><span role="cell"><b className="sec-cell-label">CORE：</b>{r.core}</span></div>)}
      </div>
    </div></section>

    <section className="sec-dark" aria-labelledby="sec-incident-title"><div className="sec-section sec-wrap">
      <p className="sec-kicker"><Siren size={18} aria-hidden="true" /> IF SOMETHING HAPPENS</p>
      <h2 id="sec-incident-title">異常発生時は、会議を待たず、<br className="sec-br" />事前に定めた手順で対応いたします。</h2>
      <div className="sec-incidents">{data.incidents.map(x => <article key={x.case}><h3>{x.case}</h3><dl><dt>貴社の初動</dt><dd>{x.first}</dd><dt>当社の一次相談</dt><dd>{x.core}</dd><dt>次の連絡先</dt><dd>{x.next}</dd></dl></article>)}</div>
      <p className="sec-note">当社の一次相談は営業時間内の対応となります。受付時間および時間外の連絡先は契約締結前に合意し、応答時間の保証は設けておりません。感染の調査・駆除および復旧は含まれません。</p>
    </div></section>

    <section className="sec-section sec-wrap" id="core-security-flow" aria-labelledby="sec-flow-title">
      <p className="sec-kicker">ONBOARDING</p>
      <h2 id="sec-flow-title">現状を確認し、優先する対策から始める。</h2>
      <ol className="sec-flow">{data.onboarding.map((x, i) => <li key={x.title}><span>STEP {i + 1}・{x.time}</span><h3>{x.title}</h3><p>{x.body}</p></li>)}</ol>
      <div className="sec-accept">
        <div><p className="sec-mini-title">導入完了の条件</p><p>{data.acceptance}</p></div>
        <div><p className="sec-mini-title">開始後30日以内に確認いただける事項</p><ul>{data.first30.map(x => <li key={x}><Check size={16} aria-hidden="true" />{x}</li>)}</ul></div>
      </div>
      <p className="sec-note">貴社管理者のご承認を得る前に、導入の確定や本番環境の設定変更を行うことはございません。初回点検の段階で、購入や契約が発生することはございません。</p>
    </section>

    <section className="sec-tint" id="core-security-pricing" aria-labelledby="sec-price-title"><div className="sec-section sec-wrap">
      <p className="sec-kicker">{data.pricing.label}</p>
      <h2 id="sec-price-title">PC1台込み、月額33,000円。<br />このプランから、対策を始める。</h2>
      <div className="sec-price-grid">
        <div className="sec-plan">
          <p className="sec-plan-name">基本プラン</p>
          <p className="sec-price"><span>月額</span><strong>{money(data.pricing.base)}</strong><span>円（お支払総額）</span></p>
          <p><strong>PC1台の場合：月額{money(securityMonthlyTotal(1))}円（お支払総額）</strong></p>
          <p className="sec-plan-sub">基本料金にはPC1台分を含みます。2台目以降は1台ごとに月額{money(data.pricing.additional)}円を加算します。ホームページなど追加の点検は1項目ごとに月額{money(data.pricing.addonPrice)}円（お支払総額）。初回点検を含みます。</p>
          <p className="sec-mini-title">対象</p><ul className="sec-checks">{data.pricing.targets.map(x => <li key={x}><Check size={16} aria-hidden="true" />{x}</li>)}</ul>
          <p className="sec-mini-title">含まれるもの</p><ul className="sec-checks">{data.pricing.includes.map(x => <li key={x}><Check size={16} aria-hidden="true" />{x}</li>)}</ul>
          <a className="sec-button sec-button-block" href={checkout ?? "#core-security-contact"}>{checkout ? "このプランで申し込む" : data.contact.cta}<ArrowRight size={20} aria-hidden="true" /></a><p className="sec-checkout-note">PC1台分を含みます。追加PCはStripeの決済画面で1台ずつ追加できます。お支払い内容を確認してから確定します。</p>
        </div>
        <div className="sec-price-side">
          <div className="sec-table-wrap"><table><caption>台数ごとの月額（お支払総額）</caption><thead><tr><th scope="col">業務PC</th><th scope="col">月額</th></tr></thead><tbody>{data.pricing.examples.map(x => <tr key={x.pcs}><th scope="row">{x.pcs}台</th><td>{money(x.monthly)}円</td></tr>)}</tbody></table></div>
          <div className="sec-bounds"><div><p className="sec-mini-title">事前にご説明のうえ別途お見積もり</p><ul>{data.pricing.quoted.map(x => <li key={x}>{x}</li>)}</ul></div><div><p className="sec-mini-title">基本料金に含まれないもの</p><ul>{data.pricing.excluded.map(x => <li key={x}>{x}</li>)}</ul></div></div>
        </div>
      </div>
      <p className="sec-note">{data.pricing.note}</p>
      <h3 className="sec-sub">追加点検<span>必要な項目のみ、1項目単位で追加いただけます</span></h3>
      <div className="sec-addons">{data.pricing.addons.map(a => <article key={a.title}><h4>{a.title}</h4><p>{a.body}</p><p className="sec-addon-price"><span>月額</span><strong>+{money(data.pricing.addonPrice)}</strong><span>円（お支払総額）</span></p></article>)}</div>
      <p className="sec-note">{data.pricing.addonNote}</p>
      <h3 className="sec-sub">専門サービスとの使い分け</h3>
      <div className="sec-compare">{data.compare.map(c => <div key={c.need} className={c.fit === 'CORE Security' ? 'is-core' : undefined}><p>{c.need}</p><strong>{c.fit}</strong></div>)}</div>
      <SecurityBilling />
    </div></section>

    <section className="sec-section sec-wrap" id="core-security-check" aria-labelledby="sec-check-title">
      <div className="sec-section-head"><div><p className="sec-kicker">SELF CHECK / 1分</p><h2 id="sec-check-title">現在の管理状況を、<br />6つの設問で確認いただけます。</h2></div><p>「いいえ・わからない」に該当する項目は、初回点検で優先的に確認いたします。回答結果が自動で送信されることはございません。</p></div>
      <SelfCheck />
    </section>

    <section className="sec-tint" id="core-security-faq" aria-labelledby="sec-faq-title"><div className="sec-section sec-wrap">
      <p className="sec-kicker">QUESTIONS</p><h2 id="sec-faq-title">ご契約前によくいただくご質問</h2>
      <div className="sec-faq">{data.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </div></section>

    <section className="sec-section sec-wrap" id="core-security-contact" aria-labelledby="sec-contact-title">
      <div className="sec-contact">
        <div>
          <p className="sec-kicker">{data.stage}</p><h2 id="sec-contact-title">{data.contact.title}</h2><p className="sec-lead">{data.contact.body}</p>
          <p className="sec-warning">{data.contact.warning}</p>
          {data.contact.formEnabled ? <CorpContactForm security /> : <div className="sec-cta-row"><a className="sec-button" href={mail}><Mail size={20} aria-hidden="true" />{data.contact.cta}</a><p className="sec-note sec-mailto">送信先：{data.contact.email}</p></div>}
        </div>
        <aside className="sec-company" aria-label="運営会社">
          <p className="sec-mini-title"><Building2 size={16} aria-hidden="true" /> 運営会社</p>
          <dl>
            <div><dt>会社名</dt><dd>{COMPANY_INFO.name}</dd></div>
            <div><dt>代表</dt><dd>{COMPANY_INFO.representative}</dd></div>
            <div><dt>設立</dt><dd>{COMPANY_INFO.founded}</dd></div>
            <div><dt>所在地</dt><dd>{COMPANY_INFO.addressJa}</dd></div>
            <div><dt>連絡先</dt><dd>{COMPANY_INFO.email}</dd></div>
          </dl>
          <p className="sec-company-note">点検は確認できた範囲の状態をご報告するものであり、事故や被害が発生しないことを保証するものではございません。</p>
        </aside>
      </div>
    </section>

    <aside className="sec-wrap sec-sources"><p>参考にした公的情報・公式手順 ／ 確認日 {data.updatedAt}</p><ul>{data.sources.map(x => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a></li>)}</ul><p>{COMPANY_INFO.philosophy} {COMPANY_INFO.name}</p></aside>
    {checkout && <aside className="sec-sticky-checkout" aria-label="CORE Securityのお申し込み"><div><strong>月額{money(data.pricing.base)}円</strong><span>PC1台込み／追加PCは決済画面で</span></div><a href={checkout}>このプランで申し込む<ArrowRight size={18} aria-hidden="true" /></a></aside>}
  </main>;
}
