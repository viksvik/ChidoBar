import type { OrderItem, Product, Promotion, TableData } from '@/types';

export const fmt = (n: number) =>
  '$ ' + Math.round(n).toLocaleString('es-AR');

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const nowTime = () =>
  new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

export const nowDateTime = () =>
  new Date().toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Categorías de un producto (soporta legacy `categoria: string`) */
export function productCategories(p: Product | { categorias?: string[]; categoria?: string }): string[] {
  const any = p as { categorias?: string[]; categoria?: string };
  if (Array.isArray(any.categorias) && any.categorias.length > 0) {
    return any.categorias.filter(Boolean);
  }
  if (typeof any.categoria === 'string' && any.categoria.trim()) {
    return [any.categoria.trim()];
  }
  return ['Sin categoría'];
}

/** Todas las categorías únicas del catálogo */
export function allCategories(products: Product[]): string[] {
  const set = new Set<string>();
  products.forEach((p) => productCategories(p).forEach((c) => set.add(c)));
  return [...set].sort((a, b) => a.localeCompare(b, 'es'));
}

export function itemsSubtotal(items: OrderItem[]) {
  return items.reduce((s, i) => s + i.precio * i.qty, 0);
}

/** Monto pendiente de una línea de comanda */
export function itemRemaining(it: OrderItem) {
  const line = Math.round(it.precio * it.qty);
  return Math.max(0, line - Math.round(it.paidAmount ?? 0));
}

export function tableTotals(t: TableData) {
  const subtotal = itemsSubtotal(t.items);
  const ajuste = Math.round(t.ajusteMonto ?? 0);
  const total = Math.max(0, subtotal + ajuste);
  const paid = t.payments.reduce((s, p) => s + p.amount, 0);
  return {
    subtotal,
    ajuste,
    total,
    paid,
    saldo: Math.max(total - paid, 0),
  };
}

export const isTableFree = (t: TableData) =>
  t.items.length === 0 && t.payments.length === 0;

export const nextCodigo = (productos: { codigo: number }[]) =>
  productos.reduce((max, p) => Math.max(max, p.codigo), 0) + 1;

export function defaultTableName(number: number) {
  return `Mesa ${number}`;
}

/** Promos activas hoy para un producto */
export function activePromosForProduct(
  product: { id: string; categorias: string[] },
  promotions: Promotion[]
): Promotion[] {
  const day = new Date().getDay();
  const cats = product.categorias;
  return promotions.filter((pr) => {
    if (!pr.activa) return false;
    if (pr.dias && pr.dias.length > 0 && !pr.dias.includes(day)) return false;
    if (pr.productId && pr.productId === product.id) return true;
    if (!pr.productId && pr.categoria && cats.includes(pr.categoria)) return true;
    return false;
  });
}

/** ¿Es promo por cantidad (incluye legacy 2x1)? */
export function isQtyPromo(pr: Promotion): boolean {
  return pr.type === 'por_cantidad' || pr.type === '2x1';
}

/** Unidades a pagar por qty con promo "de N pagás M" */
export function paidUnitsForQty(qty: number, cada: number, paga: number): number {
  if (qty <= 0) return 0;
  if (cada <= 1 || paga < 0 || paga >= cada) return qty;
  const groups = Math.floor(qty / cada);
  const rem = qty % cada;
  return groups * paga + rem;
}

/**
 * Precio unitario efectivo tras promo por cantidad.
 * Mantiene el total de línea = paidUnits * catalogPrice (redondeado).
 */
export function effectiveUnitPrice(
  qty: number,
  catalogPrice: number,
  cada: number,
  paga: number
): number {
  if (qty <= 0) return catalogPrice;
  const paid = paidUnitsForQty(qty, cada, paga);
  if (paid >= qty) return catalogPrice;
  return Math.round((paid * catalogPrice) / qty);
}

/** Params de una promo por cantidad (soporta legacy 2x1) */
export function qtyPromoParams(pr: Promotion): { cada: number; paga: number } {
  const cada = Math.max(1, Math.round(pr.value) || 2);
  const paga =
    pr.type === '2x1'
      ? 1
      : Math.max(0, Math.min(cada - 1, Math.round(pr.paga ?? 1)));
  return { cada, paga };
}

export function normalizeClientName(name: string) {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
}
