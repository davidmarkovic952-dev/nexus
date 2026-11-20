import { describe, it, expect } from 'vitest';
import { addItem, changeQty, removeItem, totals, sanitizeCart, luhnValid, expiryValid, validateShipping, validatePayment, filterProducts, fmtEur, MAX_QTY, type Product } from '../src/cart';
import { PRODUCTS } from '../src/products';

const P = (id: number, price: number, originalPrice = price): Product => ({ id, name: `P${id}`, category: 'audio', price, originalPrice, rating: 4, reviews: 1, badge: null, desc: '', specs: [], emoji: '🎧' });

describe('korpa', () => {
  it('dodavanje istog proizvoda povećava količinu, sa gornjom granicom', () => {
    let c = addItem([], 1); c = addItem(c, 1);
    expect(c).toEqual([{ id: 1, qty: 2 }]);
    for (let i = 0; i < 20; i++) c = addItem(c, 1);
    expect(c[0].qty).toBe(MAX_QTY);
  });
  it('količina ne ide ispod 1; uklanjanje briše stavku; funkcije ne menjaju original', () => {
    const c = [{ id: 1, qty: 1 }];
    expect(changeQty(c, 1, -5)[0].qty).toBe(1);
    expect(removeItem(c, 1)).toEqual([]);
    expect(c).toEqual([{ id: 1, qty: 1 }]);
  });
});

describe('obračun', () => {
  const prods = [P(1, 0.1), P(2, 0.2), P(3, 80, 96)];
  it('računa u centima (0.1 + 0.2 = 0.30 tačno)', () => {
    expect(totals([{ id: 1, qty: 1 }, { id: 2, qty: 1 }], prods).subtotal).toBe(30);
  });
  it('dostava se naplaćuje ispod €100, besplatna od €100', () => {
    const t1 = totals([{ id: 3, qty: 1 }], prods);
    expect(t1).toMatchObject({ subtotal: 8000, shipping: 990, total: 8990, toFreeShipping: 2000, saved: 1600 });
    expect(totals([{ id: 3, qty: 2 }], prods)).toMatchObject({ shipping: 0, total: 16000, toFreeShipping: 0 });
  });
  it('PDV 20% je uračunat (izdvojen iz ukupne cene)', () => {
    expect(totals([{ id: 3, qty: 3 }], prods).vat).toBe(4000);
  });
  it('prazna korpa nema dostavu', () => {
    expect(totals([], prods)).toMatchObject({ total: 0, shipping: 0 });
  });
  it('fmtEur', () => {
    expect(fmtEur(8990)).toBe(`€${(89.9).toLocaleString('sr-RS', { minimumFractionDigits: 2 })}`);
    expect(fmtEur(16000)).toBe('€160');
  });
});

it('sanitizeCart odbacuje nepostojeće proizvode i loše količine iz storage-a', () => {
  expect(sanitizeCart([{ id: 1, qty: 3 }, { id: 999, qty: 1 }, { id: 2, qty: 50 }, 'x', null], PRODUCTS)).toEqual([{ id: 1, qty: 3 }, { id: 2, qty: MAX_QTY }]);
  expect(sanitizeCart('{"broken"', PRODUCTS)).toEqual([]);
});

describe('checkout validacija', () => {
  it('Luhn', () => {
    expect(luhnValid('4242 4242 4242 4242')).toBe(true);
    expect(luhnValid('4242 4242 4242 4241')).toBe(false);
    expect(luhnValid('1234')).toBe(false);
  });
  it('datum isteka: tekući mesec važi, prošli ne', () => {
    const now = new Date(2026, 10, 20);
    expect(expiryValid('11/26', now)).toBe(true);
    expect(expiryValid('10/26', now)).toBe(false);
    expect(expiryValid('13/27', now)).toBe(false);
  });
  it('dostava i plaćanje', () => {
    expect(validateShipping({ name: 'Marko', email: 'x@y', address: 'Ul', city: '', zip: '110' })).toEqual({
      name: 'Unesi ime i prezime', email: 'Neispravan email', address: 'Unesi ulicu i broj', city: 'Unesi grad', zip: 'Poštanski broj ima 5 cifara'
    });
    expect(validateShipping({ name: 'Marko Marković', email: 'marko@mail.rs', address: 'Knez Mihailova 1', city: 'Beograd', zip: '11000' })).toEqual({});
    expect(Object.keys(validatePayment('4242424242424242', '01/20', '12', new Date(2026, 0, 1)))).toEqual(['expiry', 'cvv']);
  });
});

it('filtriranje i pretraga', () => {
  const r = filterProducts(PRODUCTS, 'audio', 'price-asc', '');
  expect(r.every(p => p.category === 'audio')).toBe(true);
  expect(r.map(p => p.price)).toEqual([...r.map(p => p.price)].sort((a, b) => a - b));
  expect(filterProducts(PRODUCTS, 'all', 'featured', 'anc').length).toBeGreaterThan(0);
});
