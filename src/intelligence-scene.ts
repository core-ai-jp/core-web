// ============================================================
// CORE Intelligence LP — ヒーローの3D空間（2026-11-29）
//
// 実機（intelligence.core-ai.jp）の「球体＋9つのOSが浮かぶ景色」をLP用に再構成。
//  - 球体・縦リング・軌道・台座・床グリッドは WebGL
//  - 9枚のOSパネルは HTML（文字がにじまない・読み上げできる・押せる）
//    3D上の軌道位置を毎フレーム画面座標へ写し、球の奥/手前でレイヤーを入れ替える
//  - スクロールで景色が「広がる」：カメラが引き、軌道が開く
//  - 動きを減らす設定・画面外・タブ非表示では止まる。WebGLが無ければ実機画像のまま
// ============================================================
import * as THREE from 'three';

export interface OsDef { id: string; name: string; ja: string; color: string; knows: string; does: string }

export const OS_LIST: OsDef[] = [
  { id: 'strategy', name: 'Strategy OS', ja: '戦略', color: '#60a5fa', knows: '経営方針・過去の決定・判断待ちの事項', does: '判断に必要な材料と、未確認の点をそろえる' },
  { id: 'sales', name: 'Sales OS', ja: '営業', color: '#38bdf8', knows: '顧客履歴・商談の経緯・提案資料', does: '商談の準備と、次の提案のたたき台をつくる' },
  { id: 'marketing', name: 'Marketing OS', ja: 'マーケティング', color: '#2dd4bf', knows: '発信の記録・反応・告知の予定', does: '反応を振り返り、次の発信案をまとめる' },
  { id: 'finance', name: 'Finance OS', ja: '財務', color: '#a5b4fc', knows: '売上・請求・入金の状況', does: '確認が必要な数字を拾い、承認へ回す' },
  { id: 'development', name: 'Development OS', ja: '開発', color: '#93c5fd', knows: '仕様・課題・リリースの記録', does: '課題を整理し、担当者への引き継ぎをつくる' },
  { id: 'design', name: 'Design OS', ja: 'デザイン', color: '#c084fc', knows: 'ブランド基準・制作物・修正の経緯', does: '過去の判断を踏まえて、制作の指示を整える' },
  { id: 'hr', name: 'HR OS', ja: '人事', color: '#7dd3fc', knows: '社内規程・手順書・よくある質問', does: '根拠を添えた回答案を用意し、判断は管理者へ' },
  { id: 'legal', name: 'Legal OS', ja: '法務', color: '#94a3b8', knows: '契約・規約・確認の記録', does: '確認すべき条項と経緯を、原本つきで並べる' },
  { id: 'nexus', name: 'Nexus OS', ja: '統括', color: '#fbbf24', knows: '部署をまたぐ連絡・資料・会話', does: '会話から仕事へ。各OSをつなぎ、次の一手へ' },
];

type Listener = (id: string) => void;
const listeners: Listener[] = [];
export const onSelect = (f: Listener) => listeners.push(f);
let selectHandler: ((id: string, focus: boolean) => void) | null = null;
export const selectOs = (id: string, focus = true) => selectHandler?.(id, focus);

function glowTexture(inner = 'rgba(190,235,255,1)', outer = 'rgba(40,120,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, inner); r.addColorStop(.25, 'rgba(120,200,255,.45)'); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function glowRing(radius: number, tube: number, color: string, opacity: number) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 200), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(radius, tube * 5, 12, 200), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacity * .16, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(core, halo); return group;
}

function ellipseLine(rx: number, rz: number, color: string, opacity: number, dashed = false) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz)); }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: .05, gapSize: .08, blending: THREE.AdditiveBlending, depthWrite: false })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const line = new THREE.Line(geo, mat); if (dashed) line.computeLineDistances(); return line;
}

const stage = document.querySelector<HTMLElement>('#intel-stage');
const host = document.querySelector<HTMLElement>('#core-scene');
const backLayer = document.querySelector<HTMLElement>('#os-back');
const frontLayer = document.querySelector<HTMLElement>('#os-front');

if (stage && host && backLayer && frontLayer) {
  // パネル（HTML）。WebGLが無くても押せる
  const cards = OS_LIST.map((os, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'os-card'; b.dataset.os = os.id; b.tabIndex = -1; // キーボードは下の一覧から選ぶ（回るパネルはフォーカスが飛ぶため）
    b.style.setProperty('--c', os.color);
    b.setAttribute('aria-label', `${os.name}（${os.ja}）を表示`);
    b.innerHTML = `<span class="os-head"><i>${os.name[0]}</i><b>${os.name}</b>${os.id === 'nexus' ? '<em>CORE</em>' : ''}<small>STANDBY</small></span><span class="os-ja">${os.ja}</span><span class="os-sub">${os.knows}</span><span class="os-foot">OSを選択して表示</span>`;
    b.addEventListener('click', () => select(os.id, true));
    backLayer.append(b);
    return { el: b, os, i, inFront: false, base: i / OS_LIST.length * Math.PI * 2, y: [1.55, .35, 2.05, .9, 1.35, -.05, 1.85, .2, .75][i] };
  });
  let selected = '';
  let orbitOffset = 0, orbitTarget = 0;
  function select(id: string, focus = true) {
    const c = cards.find(k => k.os.id === id); if (!c) return;
    listeners.forEach(f => f(id));
    if (!focus) return;
    selected = id;
    cards.forEach(k => k.el.classList.toggle('on', k.os.id === id));
    // 選んだパネルが正面（カメラ側）に来るように軌道を回す
    // 正面よりやや左（球体の中心を隠さない位置）
    const want = Math.PI / 2 + .62 - c.base - autoAngle;
    const cur = orbitTarget; let d = want - cur; d = Math.atan2(Math.sin(d), Math.cos(d)); orbitTarget = cur + d;
  }
  selectHandler = select;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let autoAngle = 0;

  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050c1d, .045);
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
    const world = new THREE.Group(); scene.add(world);

    // 床のグリッド
    const grid = new THREE.GridHelper(80, 80, 0x2a5ea8, 0x173a6e);
    (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = .55;
    grid.position.y = -1.25; world.add(grid);
    for (const r of [5, 8.5, 13]) { const l = ellipseLine(r, r, '#1e4a86', .45); l.position.y = -1.24; world.add(l); }

    // 台座
    const podium = new THREE.Group(); podium.position.y = -1.05; world.add(podium);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, .42, 96, 1, true), new THREE.MeshBasicMaterial({ color: 0x0b1a33, side: THREE.DoubleSide }));
    const lid = new THREE.Mesh(new THREE.CircleGeometry(2.55, 96), new THREE.MeshBasicMaterial({ color: 0x0f2242 }));
    lid.rotation.x = -Math.PI / 2; lid.position.y = .21; podium.add(base, lid);
    const podiumRings: THREE.Group[] = [];
    [[2.5, '#67e8f9', .95], [1.95, '#38bdf8', .7], [1.4, '#a5f3fc', .55], [.9, '#c084fc', .5]].forEach(([r, c, o], i) => {
      const ring = glowRing(r as number, i ? .016 : .028, c as string, o as number);
      ring.rotation.x = Math.PI / 2; ring.position.y = .23 + i * .012; podium.add(ring); podiumRings.push(ring);
    });
    const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(120,220,255,.9)'), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = .25; podium.add(floorGlow);

    // 球体
    const core = new THREE.Group(); core.position.y = 1.0; world.add(core);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.32, 64, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color('#7dd3fc') } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uColor; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.-abs(dot(vN,vV)),2.4); gl_FragColor = vec4(uColor*(.08+f*1.1), .05+f*.75); }',
    }));
    core.add(shell);
    const ico = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(.72, 2)), new THREE.LineBasicMaterial({ color: '#dff6ff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.add(ico);
    const dustGeo = new THREE.BufferGeometry(); const N = 900; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(.4 + Math.random() * .88); pos.set([v.x, v.y, v.z], i * 3); }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#bfe9ff', size: .022, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.add(dust);
    const heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, opacity: .9 }));
    heart.scale.setScalar(2.2); core.add(heart);
    const vRing = glowRing(1.78, .03, '#f1fbff', 1); core.add(vRing);
    const vRing2 = glowRing(1.62, .012, '#bae6fd', .7); core.add(vRing2);
    const orbitA = ellipseLine(2.5, 1.25, '#a78bfa', .55); orbitA.rotation.set(.12, 0, -.22); core.add(orbitA);
    const orbitB = ellipseLine(2.25, 1.05, '#60a5fa', .5); orbitB.rotation.set(-.2, .4, .3); core.add(orbitB);
    const dashRing = ellipseLine(2.05, 2.05, '#7dd3fc', .55, true); dashRing.rotation.x = Math.PI / 2 - .25; core.add(dashRing);

    // 星くず
    const starGeo = new THREE.BufferGeometry(); const S = 500; const sp = new Float32Array(S * 3);
    for (let i = 0; i < S; i++) sp.set([(Math.random() - .5) * 40, Math.random() * 14 - 1, -Math.random() * 30 - 2], i * 3);
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    world.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#6ea8ff', size: .04, transparent: true, opacity: .55, depthWrite: false })));

    // 状態
    let W = 1, H = 1, mobile = false;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let progress = 0, firstFrame = true;
    const tmp = new THREE.Vector3(), camPos = new THREE.Vector3(), look = new THREE.Vector3(0, .75, 0);
    const resize = () => {
      const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); mobile = W < 760;
      renderer.setSize(W, H); camera.aspect = W / H;
      // PCでは景色を右へ寄せ、左に文字の場所を空ける
      // 実際の位置合わせは毎フレーム（スクロールに合わせて動かす）
      camera.fov = mobile ? 52 : 38; camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(host); resize();
    addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth - .5; pointer.ty = e.clientY / innerHeight - .5; }, { passive: true });

    const readProgress = () => {
      const r = stage.getBoundingClientRect(); const span = r.height - innerHeight;
      progress = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      stage.style.setProperty('--p', progress.toFixed(3));
      stage.classList.toggle('expanded', progress > .38);
    };
    addEventListener('scroll', readProgress, { passive: true }); readProgress();

    function frame(t: number) {
      const s = t / 1000;
      const ease = progress * progress * (3 - 2 * progress);
      pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
      // カメラ：スクロールで引いて上から見下ろす＝景色が広がる
      const dist = (mobile ? 12.6 : 11.2) + ease * (mobile ? 3.4 : 4.4);
      camPos.set(pointer.x * 1.4, 1.5 + ease * 3.2 - pointer.y * .6, dist);
      // 広がるにつれて、右寄せの景色を中央へ戻す
      // 広がった状態では下に操作盤が出るので、景色を少し上へ
      if (!mobile) camera.setViewOffset(W, H, -W * .17 * (1 - ease), H * .1 * ease, W, H);
      else camera.setViewOffset(W, H, 0, -H * .2 * (1 - ease) + H * .17 * ease, W, H);
      if (firstFrame) { camera.position.copy(camPos); firstFrame = false; } else camera.position.lerp(camPos, .08);
      camera.lookAt(look);

      autoAngle = (reduced.matches || selected) ? autoAngle : autoAngle + .0016;
      orbitOffset += (orbitTarget - orbitOffset) * .06;
      vRing.rotation.y = s * .45; vRing2.rotation.y = -s * .3 + 1; ico.rotation.y = s * .18; ico.rotation.x = s * .07; dust.rotation.y = -s * .05;
      orbitA.rotation.y = s * .12; orbitB.rotation.y = -s * .09; dashRing.rotation.z = s * .2;
      podiumRings.forEach((r, i) => { r.rotation.z = s * (i % 2 ? -.2 : .14); });
      heart.material.opacity = .75 + Math.sin(s * 2.1) * .15;

      // パネル：軌道の位置→画面座標
      const spread = 1 + ease * .62;
      const rx = (mobile ? 3.0 : 3.4) * spread, rz = (mobile ? 2.1 : 2.5) * spread;
      for (const c of cards) {
        const a = c.base + autoAngle + orbitOffset;
        tmp.set(Math.cos(a) * rx, c.y * (1 + ease * .5) + .2, Math.sin(a) * rz);
        const depth = Math.sin(a); // 1=手前 -1=奥
        tmp.project(camera);
        const x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H;
        const front = depth > -.05;
        if (front !== c.inFront) { (front ? frontLayer! : backLayer!).append(c.el); c.inFront = front; }
        const on = c.os.id === selected;
        const scale = (mobile ? .6 : .62) + (depth + 1) * (mobile ? .1 : .14) + (on ? .14 : 0);
        const turn = -Math.cos(a) * 28;
        c.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) perspective(900px) rotateY(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        c.el.style.opacity = String(Math.min(1, .38 + (depth + 1) * .36 + (on ? .3 : 0)));
        c.el.style.zIndex = String(Math.round((depth + 1) * 100));
      }
      renderer.render(scene, camera);
    }

    let raf = 0, visible = true, paused = reduced.matches;
    const toggle = document.querySelector<HTMLButtonElement>('#motion-toggle');
    const loop = (t: number) => { raf = 0; frame(t); if (visible && !paused && !document.hidden) raf = requestAnimationFrame(loop); };
    const sync = () => { cancelAnimationFrame(raf); raf = 0; if (visible && !paused && !document.hidden) raf = requestAnimationFrame(loop); else frame(performance.now()); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(stage);
    document.addEventListener('visibilitychange', sync);
    addEventListener('scroll', () => { if (paused) frame(performance.now()); }, { passive: true });
    const label = () => { if (toggle) { toggle.textContent = paused ? '動きを再生' : '動きを止める'; toggle.setAttribute('aria-pressed', String(paused)); } };
    toggle?.addEventListener('click', () => { paused = !paused; document.documentElement.classList.toggle('motion-paused', paused); label(); sync(); });
    reduced.addEventListener('change', () => { paused = reduced.matches; label(); sync(); });
    if (toggle) toggle.hidden = false;
    label();
    frame(performance.now());
    stage.classList.add('ready');
    sync();
  } catch {
    stage.classList.add('fallback');
    // WebGLが無い時はパネルを並べて置く（押せる・読める）
    cards.forEach(c => frontLayer.append(c.el));
  }
}
