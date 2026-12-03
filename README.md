# NEXUS

**Demo e-commerce store for gaming and desk-setup gear** — catalogue, product details, a persistent cart and a two-step checkout with real validation.

![NEXUS](docs/home.png)

| Cart | |
|---|---|
| ![Cart](docs/cart.png) | Subtotal, shipping, savings and VAT are calculated in integer cents (no `0.1 + 0.2` errors). The cart survives a page reload and is sanitized when loaded. |

## Features

- Catalogue with categories, sorting, discount badges and product modal
- Cart: quantities with limits, remove, free-shipping progress (free from €100), savings and VAT (20% included) breakdown
- Checkout: shipping form and payment form with inline errors — name and surname, e-mail, 5-digit postal code, **Luhn check** for card numbers, expiry not in the past, CVV
- Order number on confirmation; dark/light theme
- Clearly marked as a demo: no payment is processed

## Architecture

```
src/cart.ts       cart operations, totals, checkout validation — pure, typed, unit-tested
src/products.ts   catalogue data
src/App.tsx       React UI — catalogue, product modal, cart panel, two-step checkout
```

## Run

```bash
npm install
npm test
npm run dev
```

CI runs tests and deploys `main` to GitHub Pages.

## Stack

React 19 · TypeScript · Vite · Vitest · GitHub Actions / Pages

---

Built by [David Marković](https://github.com/davidmarkovic952-dev).
