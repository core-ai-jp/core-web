// ============================================================
// CORE IMMERSIVE — 価格とサービスの正本（2026-12-14 V2）
//
// このファイルだけが金額を持つ。サービス紹介・料金表・シミュレーター・構造化データ・
// CORE Studio のカードはすべてここから作る（scripts/buildImmersive.mjs が immersive.html を
// 書き出し、src/immersive/main.ts と src/studio/StudioSite.tsx が同じ値を読む）。
// 金額を変える時はここだけ直し、`node scripts/buildImmersive.mjs` を実行する。
//
// 公開してはいけないもの（原価・利益率・売上目標・投資額・未確定の取引先）はここに書かない。
// ============================================================

export const SITE = {
  origin: 'https://studio.core-ai.jp',
  path: '/immersive',
  email: 'info@core-ai.jp',
  lineUrl: 'https://lin.ee/XVR8ySP',
  bookingUrl: 'https://timerex.net/s/core-ai/061de4f3',
  privacyUrl: '/privacy',
  studioUrl: '/studio',
  worksUrl: '/studio/works',
  aboutUrl: '/studio/about',
  corpUrl: 'https://www.core-ai.jp/corp',
};

/** 6つの体験（ページ上の大きな章）。price は税別の参考開始価格（円） */
export const SERVICES = [
  {
    id: 'product', no: '01', en: 'PRODUCT', ja: '商品・ブランド演出', price: 298000, mood: 'BLACK & GOLD',
    lead: '商品そのものを、ブランドの世界観を伝えるキャンバスへ。',
    body: '商品の形に合わせた投影とAI映像で、置いて見せるだけの展示とは違う、記憶に残るブランド体験をつくります。新商品の発表会や展示会のブースで、足を止めてもらう理由になります。',
    targets: ['化粧品', 'ジュエリー', 'ファッション', '自動車', '高級消費財', '新商品発表会', '展示会', 'ブランドイベント'],
    scope: '商品1点〜小型の展示台。映像1演出の企画・制作・投影調整', surface: '商品・台座・背面の壁',
    img: 'svc-product', alt: '黒い大理石の台に置かれた香水瓶と背景の壁に、金色の流れる光が投影されている演出イメージ',
  },
  {
    id: 'space', no: '02', en: 'SPACE', ja: '店舗・ホテル空間演出', price: 498000, mood: 'WARM AMBER & NATURE',
    lead: '内装を変えることなく、空間の印象を変える。',
    body: '壁やテーブル、建築の構造にAI映像を投影し、時間帯や季節、ブランドの考え方に合わせて表情を変える空間に仕立てます。小さな個室や一面の壁からでも始められます。',
    targets: ['高級ホテル', 'レストラン', 'バー', '美容クリニック', 'ショールーム', 'ラウンジ', '商業施設'],
    scope: '室内の壁1面またはテーブル1卓から。映像1演出の企画・制作・投影調整', surface: '壁・テーブル・天井の一部',
    img: 'svc-space', alt: 'レストランの奥の壁と食卓に、桜の枝と花びらが投影されている演出イメージ',
  },
  {
    id: 'live', no: '03', en: 'LIVE', ja: '音楽・イベント演出', price: 398000, mood: 'DEEP BLUE & PARTICLES',
    lead: '音楽を、視覚で体験する。',
    body: '楽曲の構成や演者の動きに合わせ、光と映像でステージ全体の世界観をつくります。クラシックからDJ、式典まで、音の流れに沿った演出を組み立てます。',
    targets: ['クラシックコンサート', 'チェロ演奏', 'DJイベント', 'ウェディング', 'ファッションショー', '企業周年イベント', '舞台芸術'],
    note: 'COREの代表は、チェリストGAUCHEとしても活動しています。演奏と映像を組み合わせた企画のご相談も承ります（出演の可否・条件は日程と内容を伺ってからのご案内です）。',
    scope: 'ステージ背面1面。楽曲に合わせた映像の企画・制作・本番の再生', surface: 'ステージ背面・スクリーン・壁',
    img: 'svc-live', alt: '暗いステージで演奏するチェリストの背後に、宇宙と光の粒子が投影されている演出イメージ',
  },
  {
    id: 'immersive', no: '04', en: 'IMMERSIVE', ja: '没入型アート空間', price: 1500000, mood: 'FLUID SPECTRUM',
    lead: '鑑賞するアートから、体験するアートへ。',
    body: '複数台のプロジェクターと映像制御で、壁と床をつないだ空間全体をひとつのデジタルアート作品に変えます。期間限定の展示やポップアップに向きます。',
    targets: ['デジタルアート展示', '商業施設', '美術館', '体験型イベント', '観光施設', 'ポップアップストア', 'ブランドミュージアム'],
    scope: '壁と床を含む室内空間。複数面の映像制作と複数台の投影設計', surface: '壁・床・柱（複数面）',
    img: 'svc-immersive', alt: '壁と床一面に花と光と水の映像が投影された部屋を、来場者が歩いている演出イメージ',
  },
  {
    id: 'heritage', no: '05', en: 'HERITAGE', ja: '観光・文化財・建築演出', price: 3000000, mood: 'GOLD LEAF & VERMILION',
    lead: '歴史に、新しい光を当てる。',
    body: '地域の歴史・文化・自然・建築が持つ物語をAI映像と光で読み解き直し、夜の観光や集客につながる体験をつくります。業務用の高輝度機材と、専門の施工会社との協力を前提にした個別案件です。',
    targets: ['神社仏閣', '城郭', '歴史的建造物', '観光地', '自治体', '地域文化施設', 'ナイトタイムイベント'],
    note: '施設管理者の許可、文化財の保護、来場者の安全対策が整うことを前提に企画します。',
    scope: '建物の外壁1面からの企画・映像制作。機材・施工・運営体制は案件ごとに設計', surface: '建物の外壁・門・石垣など',
    img: 'svc-heritage', alt: '夜の社殿の正面に、金箔の雲と朱色の文様と紅葉が投影されている演出イメージ',
  },
  {
    id: 'interactive', no: '06', en: 'INTERACTIVE', ja: 'インタラクティブ空間開発', price: 1500000, mood: 'BLUE VIOLET RIPPLES',
    lead: '人が、空間を完成させる。',
    body: '人の動き・声・音楽・センサーと映像をつなぎ、来場した人そのものが体験の一部になる空間をつくります。仕組みは案件ごとの個別開発です。',
    targets: ['体験型展示', 'インタラクティブ広告', 'スマート商業施設', '教育施設', 'アミューズメント', '研究開発', 'AIを活用した空間システム'],
    note: '決まった製品を設置するのではなく、目的と会場に合わせて設計・開発します。',
    scope: '床または壁1面。センサー連動の設計・開発・映像制作', surface: '床・壁',
    img: 'svc-interactive', alt: '来場者の足元から床に光の波紋が広がり、手の動きに壁の映像が反応している演出イメージ',
  },
];

/** 入口の商品と、常設。章の外で料金表とシミュレーターに出す */
export const ENTRY = [
  {
    id: 'poc', en: 'PROOF OF CONCEPT', ja: '空間演出トライアル', price: 98000,
    lead: '投資判断の前に、効果と費用を見極める。',
    items: ['導入目的と課題のヒアリング', '空間の写真・図面に基づく演出プランの検討', 'コンセプト映像1種の制作', '小規模な投影検証、またはデジタルプレビュー', '本格導入時の概算お見積もり'],
    excludes: '現地訪問・機材レンタル・特殊施工・大型機材は含みません（別途お見積もり）。',
    scope: '目的の整理・コンセプト1種・プレビュー・概算見積もり', surface: '写真・図面上での検討（小規模な実証は条件により）',
  },
  {
    id: 'content', en: 'CONTENT', ja: 'マッピング専用AI映像制作', price: 148000,
    lead: '既存の投影設備を活かし、映像のみを刷新する。',
    items: ['お手持ちのプロジェクター・イベント会社の機材・施設の常設設備に対応', '投影面の形状・解像度・縦横比・再生システムに合わせた個別設計', '再生環境に合わせた形式での映像データ納品'],
    excludes: '機材・設営・当日のオペレーションは含みません（必要に応じて別途お見積もり）。',
    scope: 'マッピング用の映像制作と納品', surface: 'お手持ちの投影環境に合わせる',
  },
];

export const PERMANENT = {
  id: 'permanent', en: 'PERMANENT INSTALLATION', ja: '常設導入', price: 980000,
  scope: '常設用の映像制作・機材構成の設計・設置調整・運用方法の設計', surface: '店舗・施設の壁・テーブル・天井など',
};

/** 料金表の並び（参考開始価格・税別） */
export const PRICE_ROWS = [
  ...ENTRY.map(e => ({ id: e.id, en: e.en, ja: e.ja, price: e.price, scope: e.scope, surface: e.surface })),
  ...SERVICES.slice(0, 3).map(s => ({ id: s.id, en: s.en, ja: s.ja, price: s.price, scope: s.scope, surface: s.surface })),
  { ...PERMANENT },
  ...SERVICES.slice(3).map(s => ({ id: s.id, en: s.en, ja: s.ja, price: s.price, scope: s.scope, surface: s.surface })),
];

/** 料金表に必ず添える取り扱い（実際に履行できる条件だけを書く） */
export const PRICE_TERMS = [
  ['基本制作範囲', '各行の「基本制作範囲」が参考開始価格の前提です。投影面や映像の尺が増える場合は加算します。'],
  ['投影対象', '素材・色・周囲の明るさ・投影距離を確かめ、投影できる面を事前にご説明します。'],
  ['機材費', '参考開始価格に含みません。プロジェクターや再生機材は案件ごとに手配し、レンタル・購入・リースの別と金額を見積もりに明記します。'],
  ['施工費', '参考開始価格に含みません。設置工事や高所作業が必要な場合は、専門の施工会社と協力して個別にお見積もりします。'],
  ['当日運営費', '本番当日の操作・立ち会いは、時間と人数に応じて別途お見積もりします。'],
  ['交通費・宿泊費', '神戸・大阪以外の現地調査や設営は、実費を別途ご請求します。'],
  ['修正範囲', '映像の修正回数と範囲は、制作前に見積もりで定めます。範囲を超える変更は、事前にお見積もりとご了承をいただいてから進めます。'],
  ['正式見積もり', 'ヒアリングと、必要に応じた現地調査のあとにご提示します。参考開始価格と大きく離れる場合は、理由を明記します。大型案件は必ず個別見積もりです。'],
];

/** 月額 CONTINUOUS EXPERIENCE（price: null は個別見積もり） */
export const PLANS = [
  {
    id: 'essential', name: 'ESSENTIAL', price: 55000, fit: '小規模な店舗向け',
    items: ['月1回の簡易な映像更新', 'お手持ち・既存の映像素材を活用', '季節・キャンペーンに合わせた調整'],
  },
  {
    id: 'signature', name: 'SIGNATURE', price: 110000, fit: 'ホテル・レストラン・美容施設向け',
    items: ['月1回のオリジナル映像の制作・更新', 'ブランドに合わせた演出', '遠隔での運用支援'],
  },
  {
    id: 'evolution', name: 'EVOLUTION', price: 220000, fit: '商業施設・ラグジュアリーブランド向け',
    items: ['月2回のオリジナル映像の制作・更新', '季節・イベント別の演出', '複数コンテンツの企画', '優先的な運用支援'],
  },
  {
    id: 'enterprise', name: 'ENTERPRISE', price: null, fit: '複数の施設・店舗をお持ちの企業向け',
    items: ['複数施設の映像を一括で企画・更新', '施設ごとの年間演出カレンダー', '運用体制と報告の方法を個別に設計'],
  },
];

export const PLAN_NOTES = [
  '原則12カ月のご契約です。',
  '初期の機材費・施工費・現地への出張費は別途お見積もりです。',
  '映像の尺・投影する面積と箇所・修正回数などにより個別にお見積もりします。',
  '遠隔での更新は、導入先の環境に合わせて構築します。',
];

export const CALENDAR = [
  { m: '1月', t: '新年' }, { m: '2月', t: 'バレンタイン' }, { m: '3〜4月', t: '桜' }, { m: '5〜6月', t: '新緑' },
  { m: '7〜8月', t: '海・夏' }, { m: '9〜11月', t: '紅葉・秋' }, { m: '12月', t: 'クリスマス・冬' },
];

export const INDUSTRIES = [
  { id: 'hotel', ja: 'ホテル', issue: '客室や設備だけでは、他のホテルとの違いが伝わりにくい。', value: 'ロビーやラウンジに、そのホテルだけの景色を。宿泊体験の差別化とブランドの印象づくりに。', kpi: ['宿泊客の満足度', 'SNS投稿数', '再訪率'] },
  { id: 'restaurant', ja: '飲食店', issue: '料理の質が高くても、記念日に選ばれる「特別さ」を伝えにくい。', value: '季節のコースに合わせて壁と卓の景色を替え、特別な食事体験に。客単価の向上につながる可能性があります。', kpi: ['客単価', 'コース・記念日予約数', '再来店率'] },
  { id: 'clinic', ja: '美容クリニック', issue: '待合の時間が、ただの待ち時間になっている。', value: '待合空間を、ブランドの世界観を感じる時間に。顧客体験とブランドイメージの向上に。', kpi: ['顧客満足度', '口コミ・SNS投稿数', '再来院率'] },
  { id: 'maker', ja: '商品メーカー', issue: '展示会で、ブースの前を素通りされてしまう。', value: '商品そのものに光を当て、足を止める理由をつくる。商品の認知と商談の機会づくりに。', kpi: ['ブース来訪者数', '名刺交換・商談数', '問い合わせ数'] },
  { id: 'mall', ja: '商業施設', issue: '季節ごとのイベントが、毎年同じ印象になっている。', value: '内装工事なしで季節の景色を入れ替え、来館の動機と館内の回遊、滞在時間づくりに。', kpi: ['来館者数', '滞在時間', '回遊率'] },
  { id: 'tourism', ja: '観光施設', issue: '日が暮れると、見どころが閉じてしまう。', value: '地域の物語を光で語り、夜の観光と文化資産の体験価値をつくる。', kpi: ['夜間の来場者数', '滞在時間', '周辺での消費'] },
  { id: 'wedding', ja: '結婚式場', issue: '演出の選択肢が、他の式場と似通っている。', value: 'お二人だけのオリジナル演出を、式場のオプション商品として提案できる形に。', kpi: ['オプション採用率', '成約率', '口コミ評価'] },
  { id: 'music', ja: '音楽イベント', issue: '演奏の良さが、会場の外まで伝わりにくい。', value: '演奏と映像を一体にした舞台で、観客の印象に残る体験と、伝わる写真・映像を。', kpi: ['来場者数', '満足度', 'SNS投稿数'] },
];

export const ROAI_KPIS = ['来場者数', '来館者数', '滞在時間', '客単価', 'SNS投稿数', '顧客満足度', '商品認知', '問い合わせ数', '商談数', '再来店率'];

export const OS_FEATURES = ['遠隔コンテンツ配信', 'スケジュール管理', '複数施設管理', 'プロジェクター稼働監視', '自動再生', '季節コンテンツ更新', 'AI映像生成', '音楽との連動', 'センサー連動', '導入効果の分析'];

export const yen = (n) => `${n.toLocaleString('ja-JP')}円`;
export const priceText = (n) => (n == null ? '個別見積もり' : `${yen(n)}〜`);

// ------------------------------------------------------------
// 導入シミュレーター — 選択肢と、そこから出す「推奨サービス」
// 金額は上の値だけを出す。条件を掛け合わせた独自の金額は作らない。
// ------------------------------------------------------------
export const SIM = {
  purpose: [
    { v: 'product', label: '商品演出' },
    { v: 'space', label: '店舗・ホテル' },
    { v: 'live', label: '音楽・イベント' },
    { v: 'immersive', label: '没入型空間' },
    { v: 'heritage', label: '観光・建築' },
    { v: 'interactive', label: 'インタラクティブ' },
    { v: 'content', label: '映像制作だけ' },
    { v: 'poc', label: 'まず試したい' },
  ],
  scale: [
    { v: 'object', label: '商品・小型オブジェ' },
    { v: 'small', label: '小規模な室内' },
    { v: 'medium', label: '中規模な室内' },
    { v: 'large', label: '大規模な施設' },
    { v: 'outdoor', label: '屋外・建築物' },
  ],
  usage: [
    { v: 'once', label: '単発イベント' },
    { v: 'period', label: '期間限定の展示' },
    { v: 'permanent', label: '常設で導入' },
  ],
  update: [
    { v: 'none', label: '不要' },
    { v: 'monthly', label: '月1回' },
    { v: 'twice', label: '月2回以上' },
  ],
};

const ALL = [...SERVICES, ...ENTRY, PERMANENT];
export const findOffer = (id) => ALL.find(s => s.id === id) || null;

/**
 * 選択内容から推奨と注意書きを返す。金額は正本の値をそのまま返すだけ。
 * 大型・屋外・複数台・インタラクティブは「個別見積もり」を必ず添える。
 */
export function recommend({ purpose, scale, usage, update }) {
  let svc = findOffer(purpose);
  // 店舗・ホテルを常設で → 常設導入を推す
  if (purpose === 'space' && usage === 'permanent') svc = PERMANENT;
  const custom = [];
  if (scale === 'large') custom.push('大規模な施設は、投影する面の数とプロジェクターの台数で費用が大きく変わります。');
  if (scale === 'outdoor') custom.push('屋外・建築物への投影は、周囲の明るさ・天候・電源・許可の条件を現地で確かめてからのお見積もりです。');
  if (purpose === 'immersive' || scale === 'large') custom.push('複数台のプロジェクターを使う構成は、機材と設営の内容で個別にお見積もりします。');
  if (purpose === 'interactive') custom.push('センサーや映像の連動は個別開発のため、内容を伺ってからお見積もりします。');
  if (purpose === 'heritage') custom.push('業務用の高輝度機材と専門の施工会社との協力が前提の個別案件です。');
  let plan = null;
  if (update === 'monthly') plan = (purpose === 'space' && scale !== 'small') ? PLANS[1] : PLANS[0];
  if (update === 'twice') plan = PLANS[2];
  const planHint = update === 'monthly' ? '月1回の更新は ESSENTIAL か SIGNATURE が目安です（素材の作り方で分かれます）。' : null;
  const individual = custom.length > 0;
  const trial = !['poc', 'content'].includes(purpose) ? ENTRY[0] : null;
  return { svc, plan, planHint, custom, individual, usage, trial };
}

// ------------------------------------------------------------
// ギャラリー — kind: 'concept'（AI生成による演出イメージ）| 'case'（実際の施工事例）
// 施工事例が増えたら kind:'case' で足すだけで、ページ上は別の列として出る。
// 他社の施工写真を自社の実績として載せない。
// ------------------------------------------------------------
export const GALLERY = [
  { kind: 'concept', img: 'svc-product', title: 'ラグジュアリー商品演出', alt: '香水瓶と壁に金色の光が投影された商品演出のイメージ' },
  { kind: 'concept', img: 'season-autumn', title: '高級レストランの季節演出', alt: 'レストランの壁と食卓に紅葉が投影された季節演出のイメージ' },
  { kind: 'concept', img: 'gal-lobby', title: 'ホテルロビーのデジタルアート', alt: 'ホテルロビーの高い壁に墨と金箔の風景が投影されたイメージ' },
  { kind: 'concept', img: 'svc-live', title: 'チェロコンサートの没入型演出', alt: 'チェリストの背後に宇宙の映像が広がるコンサート演出のイメージ' },
  { kind: 'concept', img: 'gal-wedding', title: 'ウェディング空間演出', alt: '披露宴会場の壁と天井に白い花が投影されたイメージ' },
  { kind: 'concept', img: 'gal-exhibit', title: '商業施設の体験型展示', alt: '商業施設の吹き抜けで水中の光が投影された展示を家族が見ているイメージ' },
  { kind: 'concept', img: 'svc-heritage', title: '歴史的建造物への投影', alt: '夜の社殿の正面に金箔と朱色の文様が投影されたイメージ' },
  { kind: 'concept', img: 'svc-interactive', title: '人の動きに反応する空間', alt: '歩く人の足元から光の波紋が広がるインタラクティブ空間のイメージ' },
];

export const SEASONS = [
  { id: 'spring', en: 'SPRING', ja: '桜', img: 'season-spring', alt: '同じレストランの壁と食卓に桜が投影された春の演出イメージ' },
  { id: 'summer', en: 'SUMMER', ja: '海・水', img: 'season-summer', alt: '同じレストランの壁と食卓に海と水面の光が投影された夏の演出イメージ' },
  { id: 'autumn', en: 'AUTUMN', ja: '紅葉', img: 'season-autumn', alt: '同じレストランの壁と食卓に紅葉が投影された秋の演出イメージ' },
  { id: 'winter', en: 'WINTER', ja: '雪・光', img: 'season-winter', alt: '同じレストランの壁と食卓に雪と光が投影された冬の演出イメージ' },
];

/** BEFORE / AFTER — 同じ空間・同じ視点で、投影の有無だけが違う組 */
export const COMPARE = [
  { id: 'lobby', ja: 'ホテルロビー', before: 'ba-lobby-before', after: 'gal-lobby', altB: '投影する前のホテルロビー。石の壁は無地のまま', altA: '投影した後のホテルロビー。石の壁に墨と金箔の風景が映る' },
  { id: 'restaurant', ja: 'レストラン', before: 'ba-restaurant-before', after: 'season-spring', altB: '投影する前のレストランの個室。壁と食卓は無地', altA: '投影した後のレストランの個室。壁と食卓に桜が映る' },
  { id: 'clinic', ja: '美容クリニック', before: 'ba-clinic-before', after: 'ba-clinic-after', altB: '投影する前のクリニックの待合。石の壁は無地', altA: '投影した後のクリニックの待合。石の壁に金と白の光の流れが映る' },
  { id: 'booth', ja: '商品展示ブース', before: 'ba-booth-before', after: 'ba-booth-after', altB: '投影する前の黒い展示ブースと商品', altA: '投影した後の展示ブース。台座と壁に金色の光の線が走る' },
];
