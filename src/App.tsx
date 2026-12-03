import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  addItem, changeQty, discountPercent, filterProducts, fmtEur, itemCount, orderNumber, removeItem, sanitizeCart,
  totals, validatePayment, validateShipping, SHIPPING, type CartLine, type Category, type Product, type Shipping, type SortKey
} from './cart';
import { PRODUCTS } from './products';

const CART_KEY = 'nexus_cart';
const byId = (id: number) => PRODUCTS.find(p => p.id === id)!;

/** Svaka kategorija ima svoju boju "kutije" — proizvodi se prikazuju kao pakovanja, ne kao ikonice. */
const CATEGORIES: Record<Category, { label: string; color: string }> = {
  audio: { label: 'Audio', color: '#2f55e4' },
  keyboards: { label: 'Tastature', color: '#e8692a' },
  mice: { label: 'Miševi', color: '#14937c' },
  monitors: { label: 'Monitori', color: '#6a4bd8' },
  chairs: { label: 'Stolice', color: '#c63a55' },
  accessories: { label: 'Dodaci', color: '#4b5563' }
};
const boxStyle = (p: Product) => ({ '--box': CATEGORIES[p.category].color }) as CSSProperties;
/** "VIPER 8K Mouse" → model "VIPER 8K", ostatak je opis tipa proizvoda. */
const splitName = (name: string) => {
  const words = name.split(' ');
  const model = words.filter(w => w === w.toUpperCase() && /[A-Z0-9]/.test(w));
  return { model: model.join(' ') || name, kind: words.filter(w => !model.includes(w)).join(' ') };
};

function loadCart(): CartLine[] {
  try { return sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY) || '[]'), PRODUCTS); } catch { return []; }
}

function Box({ p, large }: { p: Product; large?: boolean }) {
  const { model, kind } = splitName(p.name);
  return (
    <div className={`box ${large ? 'large' : ''}`} style={boxStyle(p)} aria-hidden="true">
      <span className="box-cat">{CATEGORIES[p.category].label}</span>
      <span className="box-model">{model}</span>
      <span className="box-kind">{kind}</span>
    </div>
  );
}

/** 3D kutija proizvoda (CSS): prednja strana, bok i vrh. */
function Cube({ p }: { p: Product }) {
  const { model, kind } = splitName(p.name);
  return (
    <div className="cube-scene" style={boxStyle(p)} aria-hidden="true">
      <div className="cube">
        <div className="face front"><span className="box-cat">NEXUS · {CATEGORIES[p.category].label}</span><span className="box-model">{model}</span><span className="box-kind">{kind}</span></div>
        <div className="face side"><span>{model}</span></div>
        <div className="face lid" />
      </div>
      <div className="cube-shadow" />
    </div>
  );
}

const FEATURED = [3, 1, 2, 4];

export default function App() {
  const [cart, setCart] = useState<CartLine[]>(loadCart);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [product, setProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ } }, [cart]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const list = useMemo(() => filterProducts(PRODUCTS, category, sort), [category, sort]);
  const inCart = useMemo(() => new Set(cart.map(l => l.id)), [cart]);
  const count = itemCount(cart);
  const [fi, setFi] = useState(0);
  const featured = byId(FEATURED[fi]);
  const step = (d: number) => setFi(i => (i + d + FEATURED.length) % FEATURED.length);
  const add = (p: Product) => { setCart(c => addItem(c, p.id)); setToast(`${p.name} je u korpi`); };

  return (
    <>
      <header className="top">
        <span className="logo">NEXUS</span>
        <button className="cart-btn" onClick={() => setCartOpen(true)}>Korpa{count > 0 && <span className="count">{count}</span>}</button>
      </header>

      <section className="hero" style={boxStyle(featured)}>
        <div className="hero-copy">
          <h1>Oprema za sto za kojim provodiš osam sati dnevno.</h1>
          <p>Tastature, miševi, monitori i stolice za rad i igru. Dostava je besplatna preko 100 €, a vraćanje u roku od 30 dana.</p>
          <div className="hero-actions">
            <button className="btn white" onClick={() => add(featured)}>Dodaj {splitName(featured.name).model} u korpu</button>
            <a className="btn glass" href="#katalog">Ceo katalog</a>
          </div>
        </div>
        <button className="hero-product" onClick={() => setProduct(featured)} aria-label={`Detalji: ${featured.name}`}>
          <Cube key={featured.id} p={featured} />
        </button>
        <div className="hero-card">
          <span className="hc-name">{featured.name}</span>
          <span className="hc-price">€{featured.price} <s>€{featured.originalPrice}</s></span>
          <span className="hc-specs">{featured.specs.slice(0, 2).join(' · ')}</span>
        </div>
        <div className="hero-nav">
          <button onClick={() => step(-1)} aria-label="Prethodni proizvod">‹</button>
          <span>{fi + 1} / {FEATURED.length}</span>
          <button onClick={() => step(1)} aria-label="Sledeći proizvod">›</button>
        </div>
      </section>

      <main id="katalog" className="catalog">
        <div className="filters">
          <div className="chips" role="tablist" aria-label="Kategorija">
            {(['all', ...Object.keys(CATEGORIES)] as (Category | 'all')[]).map(c => (
              <button key={c} role="tab" aria-selected={category === c} className={category === c ? 'on' : ''} onClick={() => setCategory(c)}>
                {c === 'all' ? 'Sve' : CATEGORIES[c].label}
              </button>
            ))}
          </div>
          <label className="sort">Redosled
            <select value={sort} onChange={e => setSort(e.target.value as SortKey)}>
              <option value="featured">Preporučeno</option>
              <option value="price-asc">Cena, od najniže</option>
              <option value="price-desc">Cena, od najviše</option>
              <option value="rating">Ocena kupaca</option>
            </select>
          </label>
        </div>

        <div className="grid">
          {list.map(p => (
            <article className="item" key={p.id}>
              <button className="item-open" onClick={() => setProduct(p)} aria-label={`Detalji: ${p.name}`}><Box p={p} /></button>
              <div className="item-body">
                <h3>{p.name}</h3>
                <p className="item-desc">{p.desc}</p>
                <p className="item-rating">{p.rating.toFixed(1)} od 5 ({p.reviews.toLocaleString('sr-RS')} ocena)</p>
                <div className="item-foot">
                  <span className="price">€{p.price} <s>€{p.originalPrice}</s></span>
                  <button className={`add ${inCart.has(p.id) ? 'in' : ''}`} onClick={() => add(p)}>{inCart.has(p.id) ? 'Dodaj još' : 'U korpu'}</button>
                </div>
              </div>
            </article>
          ))}
          {!list.length && <p className="empty">U ovoj kategoriji trenutno nema proizvoda.</p>}
        </div>
      </main>

      {product && (
        <div className="overlay" onClick={() => setProduct(null)}>
          <div className="dialog product" role="dialog" aria-modal="true" aria-label={product.name} onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setProduct(null)} aria-label="Zatvori">×</button>
            <Box p={product} large />
            <div>
              <h2>{product.name}</h2>
              <p>{product.desc}</p>
              <ul className="specs">{product.specs.map(s => <li key={s}>{s}</li>)}</ul>
              <p className="price big">€{product.price} <s>€{product.originalPrice}</s> <span className="save">−{discountPercent(product)}%</span></p>
              <button className="btn" onClick={() => { add(product); setProduct(null); }}>Dodaj u korpu</button>
            </div>
          </div>
        </div>
      )}

      {cartOpen && <div className="overlay" onClick={() => setCartOpen(false)} />}
      <CartPanel open={cartOpen} cart={cart} setCart={setCart} onClose={() => setCartOpen(false)}
        onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }} />
      {checkoutOpen && <Checkout cart={cart} onDone={() => setCart([])} onClose={() => setCheckoutOpen(false)} />}

      <div className={`toast ${toast ? 'show' : ''}`} role="status">{toast}</div>
      <footer className="foot">NEXUS je demo prodavnica — porudžbine se ne naplaćuju i ne šalju.</footer>
    </>
  );
}

function CartPanel({ open, cart, setCart, onClose, onCheckout }: {
  open: boolean; cart: CartLine[]; setCart: (f: (c: CartLine[]) => CartLine[]) => void; onClose: () => void; onCheckout: () => void;
}) {
  const t = totals(cart, PRODUCTS);
  return (
    <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open} aria-label="Korpa">
      <div className="drawer-head"><h2>Korpa</h2><button className="close" onClick={onClose} aria-label="Zatvori">×</button></div>
      {cart.length ? (
        <>
          <ul className="lines">
            {cart.map(l => {
              const p = byId(l.id);
              return (
                <li key={l.id}>
                  <span className="swatch" style={boxStyle(p)} />
                  <div className="line-info"><b>{p.name}</b><span>€{p.price} po komadu</span></div>
                  <div className="qty">
                    <button onClick={() => setCart(c => changeQty(c, p.id, -1))} aria-label="Manje">−</button>
                    <span>{l.qty}</span>
                    <button onClick={() => setCart(c => changeQty(c, p.id, 1))} aria-label="Više">+</button>
                  </div>
                  <button className="text-btn" onClick={() => setCart(c => removeItem(c, p.id))}>Ukloni</button>
                </li>
              );
            })}
          </ul>
          <dl className="sums">
            <div><dt>Proizvodi</dt><dd>{fmtEur(t.subtotal)}</dd></div>
            <div><dt>Dostava</dt><dd>{t.shipping ? fmtEur(t.shipping) : 'besplatna'}</dd></div>
            {t.toFreeShipping > 0 && <p className="hint">Još {fmtEur(t.toFreeShipping)} do besplatne dostave (od {fmtEur(SHIPPING.freeFromCents)}).</p>}
            <div className="total"><dt>Ukupno</dt><dd>{fmtEur(t.total)}</dd></div>
            <p className="hint">U cenu je uračunat PDV od {fmtEur(t.vat)}. Uštedeo si {fmtEur(t.saved)}.</p>
          </dl>
          <button className="btn wide" onClick={onCheckout}>Na plaćanje</button>
        </>
      ) : <p className="empty">Korpa je prazna. Dodaj nešto iz kataloga.</p>}
    </aside>
  );
}

type Errors = Record<string, string | undefined>;
function Input({ name, label, errors, ...rest }: { name: string; label: string; errors: Errors } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">{label}
      <input name={name} aria-invalid={!!errors[name]} {...rest} />
      {errors[name] && <span className="err">{errors[name]}</span>}
    </label>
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
      <div className="done">
        <h2>Porudžbina {order.number} je primljena</h2>
        <p>Hvala, {shipping.name.split(' ')[0]}. Potvrda na {fmtEur(order.total)} bi stigla na {shipping.email} — ovo je demo, pa ništa nije naplaćeno.</p>
        <button className="btn" onClick={onClose}>Nazad u prodavnicu</button>
      </div>
    );
  } else {
    body = (
      <>
        <div className="drawer-head">
          <h2>{step === 1 ? 'Dostava' : 'Plaćanje'} <small>korak {step} od 2</small></h2>
          <button className="close" onClick={onClose} aria-label="Zatvori">×</button>
        </div>
        <p className="summary">{itemCount(cart)} {itemCount(cart) === 1 ? 'proizvod' : 'proizvoda'}, ukupno <b>{fmtEur(t.total)}</b></p>
        {step === 1 ? (
          <form onSubmit={next} noValidate>
            <Input name="name" label="Ime i prezime" defaultValue={shipping.name} autoComplete="name" errors={errors} />
            <Input name="email" label="Email" type="email" defaultValue={shipping.email} autoComplete="email" errors={errors} />
            <Input name="address" label="Ulica i broj" defaultValue={shipping.address} autoComplete="street-address" errors={errors} />
            <div className="row">
              <Input name="city" label="Grad" defaultValue={shipping.city} autoComplete="address-level2" errors={errors} />
              <Input name="zip" label="Poštanski broj" inputMode="numeric" maxLength={5} defaultValue={shipping.zip} autoComplete="postal-code" errors={errors} />
            </div>
            <button type="submit" className="btn wide">Dalje na plaćanje</button>
          </form>
        ) : (
          <form onSubmit={complete} noValidate>
            <p className="hint">Demo plaćanje — upiši test karticu 4242 4242 4242 4242, ne pravu.</p>
            <Input name="card" label="Broj kartice" inputMode="numeric" autoComplete="off" errors={errors} />
            <div className="row">
              <Input name="expiry" label="Važi do (MM/GG)" maxLength={5} errors={errors} />
              <Input name="cvv" label="CVV" inputMode="numeric" maxLength={4} errors={errors} />
            </div>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => { setErrors({}); setStep(1); }}>Nazad</button>
              <button type="submit" className="btn">Potvrdi porudžbinu</button>
            </div>
          </form>
        )}
      </>
    );
  }
  return <div className="overlay center"><div className="dialog checkout" role="dialog" aria-modal="true">{body}</div></div>;
}
