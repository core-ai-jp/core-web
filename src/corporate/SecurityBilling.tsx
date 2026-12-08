import { ArrowRight, CreditCard } from 'lucide-react';
import data from './securityContent.json';
import { securityBillingLinks, securityMonthlyTotal } from './securityBillingConfig';

export default function SecurityBilling() {
  const test = import.meta.env.DEV && new URLSearchParams(window.location.search).get('billing_test') === '1';
  const links = securityBillingLinks(test);
  const bankMail = `mailto:${data.contact.email}?subject=${encodeURIComponent('CORE Security 銀行振込・請求書払いのご相談')}`;

  return <div className="sec-payment" id="core-security-payment">
    <div>
      <p className="sec-kicker"><CreditCard size={20} aria-hidden="true" />毎月のお支払い</p>
      <h3>契約内容を確認済みの方へ。</h3>
      <p>{data.payment.description}</p>
      {test && <p role="status">テスト環境：実際の請求は発生しません。</p>}
      <p>基本月額 {data.pricing.base.toLocaleString('ja-JP')}円にPC{data.pricing.included}台分を含みます。2台目以降は追加PC1台につき月額{data.pricing.additional.toLocaleString('ja-JP')}円（お支払総額）。1台の場合は月額{securityMonthlyTotal(1).toLocaleString('ja-JP')}円です。</p>
      <p className="sec-note">{data.payment.note}</p>
      {links.portal && <p className="sec-note">請求書・領収書の確認やカード情報の変更は、お客様用のお支払い管理画面から行えます。</p>}
    </div>
    <div className="sec-payment-action">
      {links.payment
        ? <a className="sec-button" href={links.payment} rel="noopener noreferrer">{test ? 'テスト決済へ進む' : 'カードで月額決済へ進む'}<ArrowRight size={20} aria-hidden="true" /></a>
        : <><p>{data.payment.pending}</p><a href="#core-security-contact">お支払いについて相談する</a></>}
      {links.portal && <a href={links.portal} rel="noopener noreferrer">請求書・カード情報を管理する</a>}
      <a href={bankMail}>銀行振込・請求書払いを相談する</a>
    </div>
  </div>;
}
