import {
  addItem, changeQty, esc, filterProducts, fmtEur, itemCount, orderNumber, removeItem, sanitizeCart, totals,
  validatePayment, validateShipping, discountPercent, SHIPPING, type CartLine, type Category, type Shipping, type SortKey
} from './cart';
import { PRODUCTS } from './products';

const CART_KEY = 'nexus_cart';
const $ = (id: string) => document.getElementById(id)!;
const byId = (id: number) => PRODUCTS.find(p => p.id === id)!;

let cart: CartLine[] = (() => { try { return sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY) || '[]'), PRODUCTS); } catch { return []; } })();
let category: Category | 'all' = 'all';
let sort: SortKey = 'featured';
let step: 1 | 2 | 3 = 1;
let shipping: Shipping = { name: '', email: '', address: '', city: '', zip: '' };
let lastOrder = { number: '', total: 0 };

function setCart(next: CartLine[]) {
  cart = next;
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ }
  updateCartUI(); renderProducts();
}

function toggleTheme() {
  const light = document.body.classList.toggle('light');
  (document.querySelector('.theme-btn') as HTMLElement).textContent = light ? '🌙 Dark' : '☀️ Light';
}

function renderProducts() {
  const list = filterProducts(PRODUCTS, category, sort);
  const inCart = new Set(cart.map(l => l.id));
  $('productGrid').innerHTML = list.length ? list.map(p => `
    <div class="card" onclick="openProduct(${p.id})">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <span class="card-emoji">${p.emoji}</span>
      <div class="card-name">${esc(p.name)}</div>
      <div class="card-desc">${esc(p.desc)}</div>
      <div class="card-meta"><span class="stars">${'★'.repeat(Math.floor(p.rating))} ${p.rating}</span><span class="reviews">(${p.reviews.toLocaleString('sr-RS')})</span></div>
      <div class="price-row"><span class="price">€${p.price}</span><span class="orig-price">€${p.originalPrice}</span><span class="save-tag">-${discountPercent(p)}%</span></div>
      <button class="add-btn ${inCart.has(p.id) ? 'in-cart' : ''}" onclick="event.stopPropagation();addToCart(${p.id})">${inCart.has(p.id) ? '✓ U korpi' : '+ Dodaj u korpu'}</button>
    </div>`).join('') : '<div class="empty-state">Nema proizvoda u ovoj kategoriji.</div>';
}

function setCategory(el: HTMLElement, cat: Category | 'all') {
  category = cat;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderProducts();
}
const setSort = (v: SortKey) => { sort = v; renderProducts(); };

function openProduct(id: number) {
  const p = byId(id);
  const inCart = cart.some(l => l.id === id);
  $('productModalBody').innerHTML = `
    <span class="modal-emoji">${p.emoji}</span>
    ${p.badge ? `<span class="badge" style="position:relative;top:unset;right:unset;display:inline-block;margin-bottom:12px">${esc(p.badge)}</span>` : ''}
    <div class="modal-name">${esc(p.name)}</div>
    <div class="modal-desc">${esc(p.desc)}</div>
    <div class="specs-grid">${p.specs.map(s => `<div class="spec-item">✓ ${esc(s)}</div>`).join('')}</div>
    <div class="modal-price"><span class="modal-price-num">€${p.price}</span><span class="orig-price">€${p.originalPrice}</span><span class="save-tag">Ušteda ${discountPercent(p)}%</span></div>
    <div style="margin-bottom:20px;color:var(--muted);font-size:.82rem">★ ${p.rating} · ${p.reviews.toLocaleString('sr-RS')} recenzija</div>
    <button class="modal-add-btn ${inCart ? 'in-cart' : ''}" onclick="addToCart(${id});closeProductModal()">${inCart ? '✓ Već u korpi — dodaj još' : '+ Dodaj u korpu'}</button>`;
  $('productOverlay').classList.remove('hidden');
}
function closeProductModal(e?: MouseEvent) {
  if (!e || e.target === $('productOverlay') || (e.currentTarget as HTMLElement)?.classList?.contains('close-btn')) $('productOverlay').classList.add('hidden');
}

function addToCart(id: number) { setCart(addItem(cart, id)); showToast(`${byId(id).emoji} ${byId(id).name} dodat u korpu`); }
const updateQty = (id: number, d: number) => setCart(changeQty(cart, id, d));
const removeFromCart = (id: number) => setCart(removeItem(cart, id));

function updateCartUI() {
  const t = totals(cart, PRODUCTS);
  const count = itemCount(cart);
  const countEl = $('cartCount');
  countEl.textContent = String(count);
  countEl.style.display = count > 0 ? 'flex' : 'none';
  $('cartHeaderCount').textContent = String(count);
  $('cartTotal').textContent = fmtEur(t.total);
  $('cartBreakdown').innerHTML = `
    <div style="display:flex;justify-content:space-between"><span>Međuzbir</span><span>${fmtEur(t.subtotal)}</span></div>
    <div style="display:flex;justify-content:space-between"><span>Dostava</span><span>${t.shipping ? fmtEur(t.shipping) : 'besplatno'}</span></div>
    ${t.toFreeShipping ? `<div style="color:var(--accent);margin-top:4px">Još ${fmtEur(t.toFreeShipping)} do besplatne dostave (od ${fmtEur(SHIPPING.freeFromCents)})</div>` : ''}
    <div style="display:flex;justify-content:space-between;margin-top:4px"><span>Uštedeo si</span><span>${fmtEur(t.saved)}</span></div>
    <div style="font-size:.72rem;margin-top:4px">PDV (20%) uračunat: ${fmtEur(t.vat)}</div>`;
  $('cartFooter').style.display = cart.length ? 'block' : 'none';
  $('cartItems').innerHTML = cart.length ? cart.map(l => {
    const p = byId(l.id);
    return `<div class="cart-item"><span class="cart-item-emoji">${p.emoji}</span>
      <div class="cart-item-info"><div class="cart-item-name">${esc(p.name)}</div><div class="cart-item-price">€${p.price} × ${l.qty}</div>
        <div class="qty-row"><button class="qty-btn" onclick="updateQty(${p.id},-1)">−</button><span class="qty-num">${l.qty}</span><button class="qty-btn" onclick="updateQty(${p.id},1)">+</button></div></div>
      <button class="remove-btn" onclick="removeFromCart(${p.id})" aria-label="Ukloni">×</button></div>`;
  }).join('') : '<div class="cart-empty"><span style="font-size:2.5rem">🛒</span><span>Korpa je prazna</span></div>';
}

function openCart() { $('cartPanel').classList.add('open'); $('cartBackdrop').classList.remove('hidden'); updateCartUI(); }
function closeCart() { $('cartPanel').classList.remove('open'); $('cartBackdrop').classList.add('hidden'); }

function openCheckout() { if (!cart.length) return; closeCart(); step = 1; renderCheckout(); $('checkoutOverlay').classList.remove('hidden'); }
function closeCheckout() { $('checkoutOverlay').classList.add('hidden'); }

const input = (name: string, label: string, ph: string, value = '', extra = '') =>
  `<div class="form-group"><label class="form-label">${label}</label><input class="form-input" name="${name}" placeholder="${ph}" value="${esc(value)}" ${extra}><div class="err" data-for="${name}" style="color:#ff5c5c;font-size:.75rem;margin-top:4px"></div></div>`;

function renderCheckout() {
  const t = totals(cart, PRODUCTS);
  if (step === 3) {
    $('checkoutModal').innerHTML = `
      <div class="success-screen"><span style="font-size:4rem">✅</span>
        <div style="font-family:var(--mono);font-weight:700;font-size:1.5rem">Porudžbina ${esc(lastOrder.number)} je potvrđena!</div>
        <div style="color:var(--muted);line-height:1.6">Hvala, ${esc(shipping.name.split(' ')[0])}! Potvrda za <strong style="color:var(--accent)">${fmtEur(lastOrder.total)}</strong> stiže na ${esc(shipping.email)}.<br><small>Demo prodavnica — nijedna transakcija nije izvršena.</small></div>
        <button class="submit-btn" style="width:auto;padding:12px 32px" onclick="closeCheckout()">Nazad u prodavnicu</button></div>`;
    return;
  }
  const summary = cart.slice(0, 3).map(l => { const p = byId(l.id); return `<div class="order-item"><span>${p.emoji} ${esc(p.name)} ×${l.qty}</span><span style="color:var(--accent);font-family:var(--mono)">€${p.price * l.qty}</span></div>`; }).join('')
    + (cart.length > 3 ? `<div style="font-size:.78rem;color:var(--muted)">…i još ${cart.length - 3}</div>` : '');
  $('checkoutModal').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:28px">
      <div style="font-family:var(--mono);font-weight:700;font-size:1.1rem">${step === 1 ? 'DOSTAVA' : 'PLAĆANJE'}</div>
      <button class="close-btn" onclick="closeCheckout()">×</button></div>
    <div class="progress-bar"><div class="progress-step active"></div><div class="progress-step ${step >= 2 ? 'active' : ''}"></div></div>
    <div class="order-summary">${summary}
      <div class="order-item"><span>Dostava</span><span>${t.shipping ? fmtEur(t.shipping) : 'besplatno'}</span></div>
      <div class="order-total"><span>Ukupno</span><span style="font-family:var(--mono);color:var(--accent)">${fmtEur(t.total)}</span></div></div>
    ${step === 1 ? `<form onsubmit="nextStep(event)" novalidate>
      ${input('name', 'Ime i prezime', 'Marko Marković', shipping.name)}${input('email', 'Email', 'marko@email.com', shipping.email, 'type="email"')}
      ${input('address', 'Adresa', 'Ulica i broj', shipping.address)}
      <div class="form-row">${input('city', 'Grad', 'Beograd', shipping.city)}${input('zip', 'Poštanski broj', '11000', shipping.zip, 'inputmode="numeric" maxlength="5"')}</div>
      <button type="submit" class="submit-btn">Nastavi na plaćanje →</button></form>`
    : `<form onsubmit="completeOrder(event)" novalidate>
      ${input('card', 'Broj kartice', '4242 4242 4242 4242', '', 'inputmode="numeric" autocomplete="off"')}
      <div class="form-row">${input('expiry', 'Ističe', 'MM/GG', '', 'maxlength="5"')}${input('cvv', 'CVV', '•••', '', 'inputmode="numeric" maxlength="4"')}</div>
      <div style="font-size:.78rem;color:var(--muted);margin:8px 0 16px">🔒 Demo — ne unosi prave podatke. Test kartica: 4242 4242 4242 4242.</div>
      <button type="button" class="submit-btn" style="background:transparent;border:1px solid var(--border);margin-bottom:8px" onclick="backStep()">← Nazad</button>
      <button type="submit" class="submit-btn">Potvrdi porudžbinu →</button></form>`}`;
}

function showErrors(form: HTMLFormElement, errors: Record<string, string | undefined>) {
  form.querySelectorAll<HTMLElement>('.err').forEach(el => { el.textContent = errors[el.dataset.for!] || ''; });
  return Object.values(errors).some(Boolean);
}
function nextStep(e: SubmitEvent) {
  e.preventDefault();
  const f = e.target as HTMLFormElement, fd = new FormData(f);
  shipping = { name: String(fd.get('name')), email: String(fd.get('email')), address: String(fd.get('address')), city: String(fd.get('city')), zip: String(fd.get('zip')) };
  if (showErrors(f, validateShipping(shipping))) return;
  step = 2; renderCheckout();
}
const backStep = () => { step = 1; renderCheckout(); };
function completeOrder(e: SubmitEvent) {
  e.preventDefault();
  const f = e.target as HTMLFormElement, fd = new FormData(f);
  if (showErrors(f, validatePayment(String(fd.get('card')), String(fd.get('expiry')), String(fd.get('cvv'))))) return;
  lastOrder = { number: orderNumber(), total: totals(cart, PRODUCTS).total };
  step = 3; setCart([]); renderCheckout();
}

function showToast(msg: string) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }

Object.assign(window, { toggleTheme, setCategory, setSort, openProduct, closeProductModal, addToCart, updateQty, removeFromCart, openCart, closeCart, openCheckout, closeCheckout, nextStep, backStep, completeOrder });
updateCartUI(); renderProducts();
