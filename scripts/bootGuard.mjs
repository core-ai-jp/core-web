// ============================================================================
// bootGuard — 「静的コンテンツ層（#pre / #pre-corp / #pre-studio）のまま止まる」対策。
//
// 静的層は JS を実行しないクローラー向けの本文。閲覧者の画面は JS が1本でも
// 読み込みに失敗すると組み上がらず、文章だけの画面が残り続けていた。
//   1. 読み込み中は文章を隠して、くるくるを出す
//   2. /assets/ の読み込み失敗を検知したら、1回だけ自動で読み直す
//   3. それでも駄目／時間がかかりすぎる場合は、本文と「再読み込み」ボタンを出す
// JS が動かない相手には何もしない（本文はそのまま見える）。
// ============================================================================

const PRE_IDS = ['pre', 'pre-corp', 'pre-studio'];

/** ブラウザにそのまま埋め込む本体。外の変数を参照しないこと。 */
export function bootGuard(win, doc, preIds) {
  var root = doc.documentElement;
  var RETRY_WINDOW_MS = 60000;
  var SLOW_MS = 8000;
  var key = 'core-boot-retry:' + win.location.pathname;
  var failed = false;
  root.classList.add('core-boot');

  function staticLayer() {
    for (var i = 0; i < preIds.length; i++) {
      var el = doc.getElementById(preIds[i]);
      if (el) return el;
    }
    return null;
  }

  function stillStatic() {
    return staticLayer() !== null;
  }

  function reveal() {
    root.classList.remove('core-boot');
    var layer = staticLayer();
    if (!layer || doc.getElementById('core-boot-reload')) return;
    var button = doc.createElement('button');
    button.id = 'core-boot-reload';
    button.type = 'button';
    button.textContent = '表示が整わないときは、ここを押して再読み込み';
    button.onclick = function () { win.location.reload(); };
    // 静的層の中に置く。遅れて組み上がったときは React が層ごと消すのでボタンも残らない
    layer.appendChild(button);
  }

  // 保存できない環境では自動で読み直さない（無限ループを避ける）
  function reloadOnce() {
    try {
      var last = Number(win.sessionStorage.getItem(key) || 0);
      if (Date.now() - last < RETRY_WINDOW_MS) return false;
      win.sessionStorage.setItem(key, String(Date.now()));
    } catch (e) {
      return false;
    }
    win.location.reload();
    return true;
  }

  win.addEventListener('error', function (event) {
    var el = event && event.target;
    if (!el || !el.tagName || failed) return;
    var url = el.src || el.href || '';
    if (url.indexOf('/assets/') === -1) return;
    var isScript = el.tagName === 'SCRIPT';
    var isStyle = el.tagName === 'LINK' && el.rel === 'stylesheet';
    var isPreload = el.tagName === 'LINK' && el.rel === 'modulepreload';
    if (!isScript && !isStyle && !isPreload) return;
    // 画面が組み上がった後の JS 失敗では読み直さない（入力中の内容を消さない）
    if (!isStyle && !stillStatic()) return;
    failed = true;
    if (!reloadOnce()) {
      if (doc.body) reveal();
      else doc.addEventListener('DOMContentLoaded', reveal);
    }
  }, true);

  win.setTimeout(function () {
    if (stillStatic()) reveal();
  }, SLOW_MS);

  // 画面が組み上がらないまま「戻る」で復元された場合も読み直す
  win.addEventListener('pageshow', function (event) {
    if (event.persisted && stillStatic()) win.location.reload();
  });
}

const hidden = PRE_IDS.map((id) => `html.core-boot #${id}`).join(',');
const spinnerHost = PRE_IDS.map((id) => `html.core-boot #root>#${id}`);

export const BOOT_GUARD_CSS = [
  `${hidden}{visibility:hidden}`,
  `${spinnerHost.map((s) => `${s}::before`).join(',')}{content:"";visibility:visible;position:fixed;top:50%;left:50%;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:3px solid rgba(128,128,128,.25);border-top-color:rgba(128,128,128,.9);animation:core-boot-spin .8s linear infinite}`,
  '@keyframes core-boot-spin{to{transform:rotate(360deg)}}',
  '#core-boot-reload{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;width:max-content;max-width:calc(100vw - 32px);padding:14px 20px;border:0;border-radius:999px;background:#111827;color:#fff;font:700 14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}',
].join('');

export function injectBootGuard(html) {
  if (!PRE_IDS.some((id) => html.includes(`id="${id}"`))) return html;
  const tag = `<style>${BOOT_GUARD_CSS}</style><script>(${bootGuard.toString()})(window,document,${JSON.stringify(PRE_IDS)});</script>`;
  // module script より前に置く（失敗イベントを取り逃がさない）。charset 宣言より後に置く
  const charset = /<meta charset="UTF-8"\s*\/?>/i;
  if (!charset.test(html)) throw new Error('bootGuard: <meta charset="UTF-8"> が見つかりません');
  return html.replace(charset, (meta) => `${meta}\n    ${tag}`);
}

export function bootGuardPlugin() {
  return {
    name: 'core-boot-guard',
    transformIndexHtml: { order: 'post', handler: injectBootGuard },
  };
}
