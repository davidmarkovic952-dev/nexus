/** NEXUS — korpa i checkout logika. Iznosi se računaju u centima da ne bi bilo grešaka zaokruživanja. */

export type Category = 'audio' | 'keyboards' | 'mice' | 'monitors' | 'chairs' | 'accessories';
export interface Product {
  id: number; name: string; category: Category; price: number; originalPrice: number;
  rating: number; reviews: number; badge: string | null; desc: string; specs: string[]; emoji: string;
}
export interface CartLine { id: number; qty: number }
export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export const SHIPPING = { freeFromCents: 100_00, feeCents: 9_90 } as const;
export const VAT_RATE = 0.2;           // PDV uračunat u cenu
export const MAX_QTY = 10;

export const cents = (eur: number) => Math.round(eur * 100);
export const fmtEur = (c: number) => `€${(c / 100).toLocaleString('sr-RS', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const discountPercent = (p: Product) => Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);

export function filterProducts(list: Product[], category: Category | 'all', sort: SortKey, query = ''): Product[] {
  const q = query.trim().toLowerCase();
  const out = list.filter(p => (category === 'all' || p.category === category) && (!q || `${p.name} ${p.desc}`.toLowerCase().includes(q)));
  if (sort === 'price-asc') out.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') out.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') out.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  return out;
}

export function addItem(cart: CartLine[], id: number): CartLine[] {
  const ex = cart.find(l => l.id === id);
  return ex ? cart.map(l => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l)) : [...cart, { id, qty: 1 }];
}
export function changeQty(cart: CartLine[], id: number, delta: number): CartLine[] {
  return cart.map(l => (l.id === id ? { ...l, qty: Math.max(1, Math.min(MAX_QTY, l.qty + delta)) } : l));
}
export const removeItem = (cart: CartLine[], id: number) => cart.filter(l => l.id !== id);
export const itemCount = (cart: CartLine[]) => cart.reduce((s, l) => s + l.qty, 0);

export function totals(cart: CartLine[], products: Product[]) {
  const byId = new Map(products.map(p => [p.id, p]));
  let subtotal = 0, saved = 0;
  for (const l of cart) {
    const p = byId.get(l.id);
    if (!p) continue;                          // proizvod uklonjen iz kataloga → ignoriši
    subtotal += cents(p.price) * l.qty;
    saved += (cents(p.originalPrice) - cents(p.price)) * l.qty;
  }
  const shipping = subtotal === 0 || subtotal >= SHIPPING.freeFromCents ? 0 : SHIPPING.feeCents;
  const total = subtotal + shipping;
  const vat = Math.round(total - total / (1 + VAT_RATE));
  return { subtotal, shipping, total, vat, saved, toFreeShipping: subtotal && shipping ? SHIPPING.freeFromCents - subtotal : 0 };
}

/** Učitaj korpu iz storage-a bezbedno: samo postojeći proizvodi, pozitivne količine. */
export function sanitizeCart(raw: unknown, products: Product[]): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set(products.map(p => p.id));
  return raw
    .filter((l): l is CartLine => !!l && typeof l === 'object' && ids.has((l as CartLine).id) && Number.isInteger((l as CartLine).qty))
    .map(l => ({ id: l.id, qty: Math.max(1, Math.min(MAX_QTY, l.qty)) }));
}

// ---------- checkout validacija ----------
export function luhnValid(num: string): boolean {
  const d = num.replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

export function expiryValid(mmyy: string, now = new Date()): boolean {
  const m = mmyy.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]), year = 2000 + Number(m[2]);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export interface Shipping { name: string; email: string; address: string; city: string; zip: string }
export function validateShipping(s: Shipping): Partial<Record<keyof Shipping, string>> {
  const e: Partial<Record<keyof Shipping, string>> = {};
  if (s.name.trim().split(/\s+/).length < 2) e.name = 'Unesi ime i prezime';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email.trim())) e.email = 'Neispravan email';
  if (s.address.trim().length < 5) e.address = 'Unesi ulicu i broj';
  if (!s.city.trim()) e.city = 'Unesi grad';
  if (!/^\d{5}$/.test(s.zip.trim())) e.zip = 'Poštanski broj ima 5 cifara';
  return e;
}

export function validatePayment(card: string, expiry: string, cvv: string, now = new Date()) {
  const e: Record<string, string> = {};
  if (!luhnValid(card)) e.card = 'Neispravan broj kartice';
  if (!expiryValid(expiry, now)) e.expiry = 'Kartica je istekla ili datum nije MM/GG';
  if (!/^\d{3,4}$/.test(cvv)) e.cvv = 'CVV ima 3 ili 4 cifre';
  return e;
}

export const orderNumber = (now = new Date(), rnd = Math.random()) =>
  `NX-${now.getFullYear().toString().slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(rnd * 9000 + 1000)}`;

export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
