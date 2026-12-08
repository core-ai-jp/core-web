import type { Plugin } from 'vite';
export function bootGuardPlugin(): Plugin;
export function bootGuard(win: unknown, doc: unknown, preIds: string[]): void;
export function injectBootGuard(html: string): string;
