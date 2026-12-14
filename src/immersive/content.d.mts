// content.mjs の型（素の ESM をビルドスクリプトと TS の両方から読むため）
export interface ImmService { id: string; no: string; en: string; ja: string; price: number; mood: string; lead: string; body: string; targets: string[]; note?: string; scope: string; surface: string; img: string; alt: string }
export interface ImmOffer { id: string; en: string; ja: string; price: number; scope: string; surface: string; lead?: string; items?: string[]; excludes?: string }
export interface ImmPlan { id: string; name: string; price: number | null; fit: string; items: string[] }
export interface ImmGallery { kind: 'concept' | 'case'; img: string; title: string; alt: string }
export interface ImmSeason { id: string; en: string; ja: string; img: string; alt: string }
export interface ImmCompare { id: string; ja: string; before: string; after: string; altB: string; altA: string }
export interface SimOption { v: string; label: string }
export const SITE: Record<'origin' | 'path' | 'email' | 'lineUrl' | 'bookingUrl' | 'privacyUrl' | 'studioUrl' | 'worksUrl' | 'aboutUrl' | 'corpUrl', string>;
export const SERVICES: ImmService[];
export const ENTRY: ImmOffer[];
export const PERMANENT: ImmOffer;
export const PRICE_ROWS: ImmOffer[];
export const PRICE_TERMS: [string, string][];
export const PLANS: ImmPlan[];
export const PLAN_NOTES: string[];
export const CALENDAR: { m: string; t: string }[];
export const INDUSTRIES: { id: string; ja: string; issue: string; value: string; kpi: string[] }[];
export const ROAI_KPIS: string[];
export const OS_FEATURES: string[];
export const GALLERY: ImmGallery[];
export const SEASONS: ImmSeason[];
export const COMPARE: ImmCompare[];
export const SIM: { purpose: SimOption[]; scale: SimOption[]; usage: SimOption[]; update: SimOption[] };
export function yen(n: number): string;
export function priceText(n: number | null): string;
export function findOffer(id: string): ImmOffer | null;
export function recommend(v: Record<string, string>): { svc: ImmOffer | null; plan: ImmPlan | null; planHint: string | null; custom: string[]; individual: boolean; usage: string; trial: ImmOffer | null };
