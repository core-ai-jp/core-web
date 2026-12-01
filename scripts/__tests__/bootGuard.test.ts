import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootGuard, injectBootGuard } from '../bootGuard.mjs';

function setup({ mounted = false, storage = new Map<string, string>(), noStorage = false } = {}) {
  const classes = new Set<string>();
  const listeners: Record<string, (e: unknown) => void> = {};
  const appended: { id: string }[] = [];
  const state = { mounted };
  const reload = vi.fn();
  const win = {
    location: { pathname: '/corp', reload },
    sessionStorage: {
      getItem: (k: string) => { if (noStorage) throw new Error('blocked'); return storage.get(k) ?? null; },
      setItem: (k: string, v: string) => { storage.set(k, v); },
    },
    addEventListener: (type: string, fn: (e: unknown) => void) => { listeners[type] = fn; },
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
  };
  const doc = {
    documentElement: { classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) } },
    body: {},
    getElementById: (id: string) => {
      if (state.mounted) return null; // React が静的層を中身ごと消した状態
      if (id === 'pre-corp') return { appendChild: (el: { id: string }) => appended.push(el) };
      return appended.find((e) => e.id === id) ?? null;
    },
    createElement: () => ({ id: '' }),
    addEventListener: () => {},
  };
  bootGuard(win, doc, ['pre', 'pre-corp', 'pre-studio']);
  const fail = (el: object) => listeners.error({ target: el });
  return { classes, appended, reload, state, storage, fail, listeners, getById: doc.getElementById };
}

const script = { tagName: 'SCRIPT', src: 'https://x.test/assets/a.js' };

describe('bootGuard', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('JS の読み込み失敗で1回だけ読み直し、2回目は本文とボタンを出す', () => {
    const first = setup();
    first.fail(script);
    first.fail(script);
    expect(first.reload).toHaveBeenCalledTimes(1);

    const second = setup({ storage: first.storage });
    second.fail(script);
    expect(second.reload).not.toHaveBeenCalled();
    expect(second.classes.has('core-boot')).toBe(false);
    expect(second.appended.map((e) => e.id)).toEqual(['core-boot-reload']);
  });

  it('保存できない環境では自動で読み直さない', () => {
    const t = setup({ noStorage: true });
    t.fail(script);
    expect(t.reload).not.toHaveBeenCalled();
    expect(t.appended).toHaveLength(1);
  });

  it('画面が出た後の JS 失敗や、無関係な失敗では読み直さない', () => {
    const t = setup({ mounted: true });
    t.fail(script);
    const u = setup();
    u.fail({ tagName: 'IMG', src: 'https://x.test/assets/a.png' });
    u.fail({ tagName: 'SCRIPT', src: 'https://x.test/ga.js' });
    expect(t.reload).not.toHaveBeenCalled();
    expect(u.reload).not.toHaveBeenCalled();
  });

  it('CSS の失敗は画面が出た後でも読み直す', () => {
    const t = setup({ mounted: true });
    t.fail({ tagName: 'LINK', rel: 'stylesheet', href: 'https://x.test/assets/a.css' });
    expect(t.reload).toHaveBeenCalledTimes(1);
  });

  it('8秒たっても組み上がらなければ本文を出す。組み上がっていればボタンは出さない', () => {
    const slow = setup();
    const ok = setup();
    ok.state.mounted = true;
    vi.advanceTimersByTime(8000);
    expect(slow.appended).toHaveLength(1);
    expect(slow.reload).not.toHaveBeenCalled();
    expect(ok.appended).toHaveLength(0);
  });

  it('8秒を過ぎてから組み上がったら、ボタンは静的層と一緒に消える', () => {
    const t = setup();
    vi.advanceTimersByTime(8000);
    expect(t.appended).toHaveLength(1);
    expect(t.getById('core-boot-reload')).toBeTruthy();
    t.state.mounted = true;
    expect(t.getById('core-boot-reload')).toBeNull();
  });

  it('静的層を持つ全 HTML に、module script より前で差し込まれる', () => {
    const root = resolve(__dirname, '../..');
    const pages = readdirSync(root).filter((f) => f.endsWith('.html'))
      .map((f) => [f, readFileSync(resolve(root, f), 'utf8')] as const)
      .filter(([, html]) => /id="pre(-corp|-studio)?"/.test(html));
    expect(pages.length).toBeGreaterThan(10);
    for (const [name, html] of pages) {
      const out = injectBootGuard(html);
      expect(out, name).toContain('core-boot-reload');
      expect(out.indexOf('function bootGuard'), name).toBeLessThan(out.indexOf('type="module"'));
    }
  });
});
