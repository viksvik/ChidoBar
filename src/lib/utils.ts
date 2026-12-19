import type { OrderItem, Promotion, TableData } from '@/types';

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

/** Subtotal de ítems (sin descuento de mesa) */
export function itemsSubtotal(items: OrderItem[]) {
  return items.reduce((s, i) => s + i.precio * i.qty, 0);
}

export function tableTotals(t: TableData) {
  const subtotal = itemsSubtotal(t.items);
  const pct = Math.min(100, Math.max(0, t.descuentoMesaPct ?? 0));
  const descuento = Math.round(subtotal * (pct / 100));
  const total = Math.max(0, subtotal - descuento);
  const paid = t.payments.reduce((s, p) => s + p.amount, 0);
  return { subtotal, descuento, total, paid, saldo: Math.max(total - paid, 0) };
}

export const isTableFree = (t: TableData) =>
  t.items.length === 0 && t.payments.length === 0;

export const nextCodigo = (productos: { codigo: number }[]) =>
  productos.reduce((max, p) => Math.max(max, p.codigo), 0) + 1;

/** Promos activas hoy para un producto */
export function activePromosForProduct(
  product: { id: string; categoria: string },
  promotions: Promotion[]
): Promotion[] {
  const day = new Date().getDay();
  return promotions.filter((pr) => {
    if (!pr.activa) return false;
    if (pr.dias && pr.dias.length > 0 && !pr.dias.includes(day)) return false;
    if (pr.productId && pr.productId === product.id) return true;
    if (!pr.productId && pr.categoria && pr.categoria === product.categoria) return true;
    return false;
  });
}

/**
 * Aplica lógica 2x1 sobre la cantidad actual de un ítem:
 * cada `value` unidades, 1 es gratis → el precio efectivo promedio baja.
 * Más simple y transparente: al agregar, si qty es múltiplo de value, se agrega 1 gratis.
 */
export function apply2x1OnAdd(
  items: OrderItem[],
  productId: string,
  promoValue: number
): OrderItem[] {
  // Contar cuántas unidades "pagables" hay de ese producto (no gratis)
  const same = items.filter((i) => i.productId === productId && !i.esPromoGratis);
  const totalPaidQty = same.reduce((s, i) => s + i.qty, 0);
  // Si al sumar 1 llegamos a múltiplo de promoValue, la unidad que se agrega es la normal
  // y además insertamos una gratis
  const nextPaid = totalPaidQty + 1;
  if (nextPaid > 0 && nextPaid % promoValue === 0) {
    // Se agregará 1 de pago + 1 gratis (lo hace el caller)
    return items;
  }
  return items;
}

export function shouldAddFreeOn2x1(
  items: OrderItem[],
  productId: string,
  promoValue: number
): boolean {
  const paidQty = items
    .filter((i) => i.productId === productId && !i.esPromoGratis)
    .reduce((s, i) => s + i.qty, 0);
  // Después de agregar 1 de pago, ¿corresponde gratis?
  return (paidQty + 1) % promoValue === 0;
}

/** Normaliza nombre de cliente (trim + capitalizar simple) */
export function normalizeClientName(name: string) {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
}
