import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  addItem, changeQty, discountPercent, filterProducts, fmtEur, itemCount, orderNumber, removeItem, sanitizeCart,
  totals, validatePayment, validateShipping, SHIPPING, type CartLine, type Category, type Product, type Shipping, type SortKey
} from './cart';
import { PRODUCTS } from './products';

const CART_KEY = 'nexus_cart';
const byId = (id: number) => PRODUCTS.find(p => p.id === id)!;
const CATEGORIES: [Category | 'all', string][] = [
  ['all', 'Sve'], ['audio', 'Audio'], ['keyboards', 'Keyboards'], ['mice', 'Mice'],
  ['monitors', 'Monitors'], ['chairs', 'Chairs'], ['accessories', 'Accessories']
];

function loadCart(): CartLine[] {
  try { return sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY) || '[]'), PRODUCTS); } catch { return []; }
}

export default function App() {
  const [cart, setCart] = useState<CartLine[]>(loadCart);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [light, setLight] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ } }, [cart]);
  useEffect(() => { document.body.classList.toggle('light', light); }, [light]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const list = useMemo(() => filterProducts(PRODUCTS, category, sort), [category, sort]);
  const inCart = useMemo(() => new Set(cart.map(l => l.id)), [cart]);
  const count = itemCount(cart);

  const add = (p: Product) => { setCart(c => addItem(c, p.id)); setToast(`${p.emoji} ${p.name} dodat u korpu`); };

  return (
    <>
      <nav>
        <span className="logo">NEX<span>US</span></span>
        <div className="nav-right">
          <button className="theme-btn" onClick={() => setLight(l => !l)}>{light ? '🌙 Dark' : '☀️ Light'}</button>
          <button className="cart-btn" onClick={() => setCartOpen(true)}>
            🛒 Korpa {count > 0 && <span className="cart-count" style={{ display: 'flex' }}>{count}</span>}
          </button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-bg" />
        <div className="hero-kicker">Premium Tech — Next Level Setup</div>
        <h1>Upgrade your<br /><span>setup.</span></h1>
        <p className="hero-sub">Vrhunska oprema za gaming, rad i kreativnost. Besplatna dostava od €100. Povrat 30 dana.</p>
        <div className="hero-actions">
          <button className="btn-primary" onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}>Istraži katalog →</button>
          <button className="btn-outline" onClick={() => { setSort('rating'); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}>▶ Bestselleri</button>
        </div>
      </section>

      <div className="filter-bar">
        {CATEGORIES.map(([c, label]) => (
          <button key={c} className={`filter-btn ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{label}</button>
        ))}
        <select className="sort-select" value={sort} onChange={e => setSort(e.target.value as SortKey)}>
          <option value="featured">Sortiraj: Istaknuto</option>
          <option value="price-asc">Cena: rastuće</option>
          <option value="price-desc">Cena: opadajuće</option>
          <option value="rating">Ocena</option>
        </select>
      </div>

      <section className="products-section" id="products">
        <div className="grid">
          {list.length ? list.map(p => (
            <div className="card" key={p.id} onClick={() => setProduct(p)}>
              {p.badge && <span className="badge">{p.badge}</span>}
              <span className="card-emoji">{p.emoji}</span>
              <div className="card-name">{p.name}</div>
              <div className="card-desc">{p.desc}</div>
              <div className="card-meta">
                <span className="stars">{'★'.repeat(Math.floor(p.rating))} {p.rating}</span>
                <span className="reviews">({p.reviews.toLocaleString('sr-RS')})</span>
              </div>
              <div className="price-row">
                <span className="price">€{p.price}</span><span className="orig-price">€{p.originalPrice}</span>
                <span className="save-tag">-{discountPercent(p)}%</span>
              </div>
              <button className={`add-btn ${inCart.has(p.id) ? 'in-cart' : ''}`} onClick={e => { e.stopPropagation(); add(p); }}>
                {inCart.has(p.id) ? '✓ U korpi' : '+ Dodaj u korpu'}
              </button>
            </div>
          )) : <div className="empty-state">Nema proizvoda u ovoj kategoriji.</div>}
        </div>
      </section>

      {product && (
        <div className="overlay" onClick={() => setProduct(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span /><button className="close-btn" onClick={() => setProduct(null)}>×</button></div>
            <div className="modal-body">
              <span className="modal-emoji">{product.emoji}</span>
              {product.badge && <span className="badge badge-inline">{product.badge}</span>}
              <div className="modal-name">{product.name}</div>
              <div className="modal-desc">{product.desc}</div>
              <div className="specs-grid">{product.specs.map(s => <div className="spec-item" key={s}>✓ {s}</div>)}</div>
              <div className="modal-price">
                <span className="modal-price-num">€{product.price}</span><span className="orig-price">€{product.originalPrice}</span>
                <span className="save-tag">Ušteda {discountPercent(product)}%</span>
              </div>
              <div className="muted-line">★ {product.rating} · {product.reviews.toLocaleString('sr-RS')} recenzija</div>
              <button className={`modal-add-btn ${inCart.has(product.id) ? 'in-cart' : ''}`} onClick={() => { add(product); setProduct(null); }}>
                {inCart.has(product.id) ? '✓ Već u korpi — dodaj još' : '+ Dodaj u korpu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cartOpen && <div className="cart-backdrop" onClick={() => setCartOpen(false)} />}
      <CartPanel open={cartOpen} cart={cart} setCart={setCart} onClose={() => setCartOpen(false)}
        onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }} />

      {checkoutOpen && <Checkout cart={cart} onDone={() => setCart([])} onClose={() => setCheckoutOpen(false)} />}

      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>

      <footer>
        <span className="logo" style={{ fontSize: '1rem' }}>NEX<span>US</span></span>
        <span>© {new Date().getFullYear()} NEXUS Tech Store — Demo projekat</span>
        <span>React · TypeScript · Vite</span>
      </footer>
    </>
  );
}

function CartPanel({ open, cart, setCart, onClose, onCheckout }: {
  open: boolean; cart: CartLine[]; setCart: (f: (c: CartLine[]) => CartLine[]) => void; onClose: () => void; onCheckout: () => void;
}) {
  const t = totals(cart, PRODUCTS);
  const Row = ({ l, r, accent }: { l: string; r: string; accent?: boolean }) =>
    <div className="row-between" style={accent ? { color: 'var(--accent)' } : undefined}><span>{l}</span><span>{r}</span></div>;
  return (
    <div className={`cart-panel ${open ? 'open' : ''}`}>
      <div className="cart-header">
        <span className="cart-title">KORPA ({itemCount(cart)})</span>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>
      <div className="cart-items">
        {cart.length ? cart.map(l => {
          const p = byId(l.id);
          return (
            <div className="cart-item" key={l.id}>
              <span className="cart-item-emoji">{p.emoji}</span>
              <div className="cart-item-info">
                <div className="cart-item-name">{p.name}</div>
                <div className="cart-item-price">€{p.price} × {l.qty}</div>
                <div className="qty-row">
                  <button className="qty-btn" onClick={() => setCart(c => changeQty(c, p.id, -1))}>−</button>
                  <span className="qty-num">{l.qty}</span>
                  <button className="qty-btn" onClick={() => setCart(c => changeQty(c, p.id, 1))}>+</button>
                </div>
              </div>
              <button className="remove-btn" onClick={() => setCart(c => removeItem(c, p.id))} aria-label="Ukloni">×</button>
            </div>
          );
        }) : <div className="cart-empty"><span style={{ fontSize: '2.5rem' }}>🛒</span><span>Korpa je prazna</span></div>}
      </div>
      {cart.length > 0 && (
        <div className="cart-footer">
          <div className="breakdown">
            <Row l="Međuzbir" r={fmtEur(t.subtotal)} />
            <Row l="Dostava" r={t.shipping ? fmtEur(t.shipping) : 'besplatno'} />
            {t.toFreeShipping > 0 && <div style={{ color: 'var(--accent)', marginTop: 4 }}>Još {fmtEur(t.toFreeShipping)} do besplatne dostave (od {fmtEur(SHIPPING.freeFromCents)})</div>}
            <Row l="Uštedeo si" r={fmtEur(t.saved)} />
            <div style={{ fontSize: '.72rem', marginTop: 4 }}>PDV (20%) uračunat: {fmtEur(t.vat)}</div>
          </div>
          <div className="total-row"><span className="total-label">Ukupno</span><span className="total-amount">{fmtEur(t.total)}</span></div>
          <button className="checkout-btn" onClick={onCheckout}>Nastavi na plaćanje →</button>
        </div>
      )}
    </div>
  );
}

type Errors = Record<string, string | undefined>;

function Input({ name, label, placeholder, errors, ...rest }: { name: string; label: string; placeholder: string; errors: Errors } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <input className="form-input" name={name} placeholder={placeholder} {...rest} />
      <div className="err">{errors[name]}</div>
    </div>
  );
}

function Checkout({ cart, onDone, onClose }: { cart: CartLine[]; onDone: () => void; onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [shipping, setShipping] = useState<Shipping>({ name: '', email: '', address: '', city: '', zip: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [order, setOrder] = useState({ number: '', total: 0 });
  const t = totals(cart, PRODUCTS);

  const next = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const s: Shipping = { name: String(fd.get('name')), email: String(fd.get('email')), address: String(fd.get('address')), city: String(fd.get('city')), zip: String(fd.get('zip')) };
    setShipping(s);
    const errs = validateShipping(s);
    setErrors(errs);
    if (!Object.values(errs).some(Boolean)) setStep(2);
  };
  const complete = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errs = validatePayment(String(fd.get('card')), String(fd.get('expiry')), String(fd.get('cvv')));
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setOrder({ number: orderNumber(), total: t.total });
    setStep(3); onDone();
  };

  let body: ReactNode;
  if (step === 3) {
    body = (
      <div className="success-screen"><span style={{ fontSize: '4rem' }}>✅</span>
        <div className="success-title">Porudžbina {order.number} je potvrđena!</div>
        <div className="success-text">Hvala, {shipping.name.split(' ')[0]}! Potvrda za <strong style={{ color: 'var(--accent)' }}>{fmtEur(order.total)}</strong> stiže na {shipping.email}.<br />
          <small>Demo prodavnica — nijedna transakcija nije izvršena.</small></div>
        <button className="submit-btn" style={{ width: 'auto', padding: '12px 32px' }} onClick={onClose}>Nazad u prodavnicu</button>
      </div>
    );
  } else {
    body = (
      <>
        <div className="checkout-head">
          <div className="checkout-title">{step === 1 ? 'DOSTAVA' : 'PLAĆANJE'}</div>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="progress-bar"><div className="progress-step active" /><div className={`progress-step ${step >= 2 ? 'active' : ''}`} /></div>
        <div className="order-summary">
          {cart.slice(0, 3).map(l => { const p = byId(l.id); return (
            <div className="order-item" key={l.id}><span>{p.emoji} {p.name} ×{l.qty}</span><span className="mono-accent">€{p.price * l.qty}</span></div>
          ); })}
          {cart.length > 3 && <div className="muted-small">…i još {cart.length - 3}</div>}
          <div className="order-item"><span>Dostava</span><span>{t.shipping ? fmtEur(t.shipping) : 'besplatno'}</span></div>
          <div className="order-total"><span>Ukupno</span><span className="mono-accent">{fmtEur(t.total)}</span></div>
        </div>
        {step === 1 ? (
          <form onSubmit={next} noValidate>
            <Input name="name" label="Ime i prezime" placeholder="Marko Marković" defaultValue={shipping.name} errors={errors} />
            <Input name="email" label="Email" placeholder="marko@email.com" type="email" defaultValue={shipping.email} errors={errors} />
            <Input name="address" label="Adresa" placeholder="Ulica i broj" defaultValue={shipping.address} errors={errors} />
            <div className="form-row">
              <Input name="city" label="Grad" placeholder="Beograd" defaultValue={shipping.city} errors={errors} />
              <Input name="zip" label="Poštanski broj" placeholder="11000" inputMode="numeric" maxLength={5} defaultValue={shipping.zip} errors={errors} />
            </div>
            <button type="submit" className="submit-btn">Nastavi na plaćanje →</button>
          </form>
        ) : (
          <form onSubmit={complete} noValidate>
            <Input name="card" label="Broj kartice" placeholder="4242 4242 4242 4242" inputMode="numeric" autoComplete="off" errors={errors} />
            <div className="form-row">
              <Input name="expiry" label="Ističe" placeholder="MM/GG" maxLength={5} errors={errors} />
              <Input name="cvv" label="CVV" placeholder="•••" inputMode="numeric" maxLength={4} errors={errors} />
            </div>
            <div className="muted-small" style={{ margin: '8px 0 16px' }}>🔒 Demo — ne unosi prave podatke. Test kartica: 4242 4242 4242 4242.</div>
            <button type="button" className="submit-btn back-btn" onClick={() => { setErrors({}); setStep(1); }}>← Nazad</button>
            <button type="submit" className="submit-btn">Potvrdi porudžbinu →</button>
          </form>
        )}
      </>
    );
  }

  return <div className="overlay"><div className="checkout-modal">{body}</div></div>;
}
