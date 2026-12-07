import { ArrowRight, CreditCard } from 'lucide-react';
import data from './securityContent.json';

export default function SecurityBilling() {
  const paymentUrl = /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(data.payment.url)
    ? data.payment.url
    : null;

  return <div className="sec-payment" id="core-security-payment">
    <div>
      <p className="sec-kicker"><CreditCard size={20} aria-hidden="true" />毎月のお支払い</p>
      <h3>契約内容を確認済みの方へ。</h3>
      <p>{data.payment.description}</p>
      <p>基本月額 {data.pricing.base.toLocaleString('ja-JP')}円（税込・PC3台まで）。追加PCは1台あたり月額{data.pricing.additional.toLocaleString('ja-JP')}円（税込）です。</p>
      <p className="sec-note">{data.payment.note}</p>
    </div>
    <div className="sec-payment-action">
      {paymentUrl
        ? <a className="sec-button" href={paymentUrl} rel="noopener noreferrer">月額決済へ進む<ArrowRight size={20} aria-hidden="true" /></a>
        : <><p>{data.payment.pending}</p><a href="#core-security-contact">お支払いについて相談する</a></>}
    </div>
  </div>;
}
