export type PaymentMethod =
  | 'Efectivo'
  | 'Mercado Pago'
  | 'Transferencia'
  | 'Tarjeta'
  | 'Cuenta corriente';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Mercado Pago',
  'Transferencia',
  'Tarjeta',
  'Cuenta corriente',
];

/** Métodos que cuentan como recaudación de caja (no deuda) */
export const CAJA_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Mercado Pago',
  'Transferencia',
  'Tarjeta',
];

export interface Product {
  id: string;
  codigo: number;
  nombre: string;
  /** Una o más categorías */
  categorias: string[];
  precio: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  codigo: number | null;
  nombre: string;
  /** Precio unitario efectivo */
  precio: number;
  qty: number;
  /** Precio original del catálogo (si se modificó) */
  precioOriginal?: number;
  /** Monto ya abonado de esta línea (pagos parciales por producto) */
  paidAmount?: number;
  /** Legacy: unidad gratis del viejo 2x1 (ya no se generan) */
  esPromoGratis?: boolean;
  /** Nombre de la promo aplicada al ítem */
  nota?: string;
}

export interface PaymentLine {
  itemId: string;
  amount: number;
}

export interface Payment {
  id: string;
  method: PaymentMethod;
  amount: number;
  time: string;
  clientName?: string;
  clientId?: string;
  /** A qué productos se aplicó este pago */
  lines?: PaymentLine[];
}

export interface TableData {
  id: string;
  /** Número fijo de mesa (aparece en el ticket) */
  number: number;
  /** Etiqueta visible en pantalla (se puede renombrar; al cerrar vuelve a Mesa N) */
  name: string;
  items: OrderItem[];
  payments: Payment[];
  /**
   * Ajuste absoluto sobre el subtotal (negativo = descuento del jefe).
   * Ej: subtotal 10000, ajuste -2000 → total 8000.
   */
  ajusteMonto?: number;
}

export interface Movement {
  id: string;
  time: string;
  tableName: string;
  type: 'Pago parcial' | 'Cierre de mesa' | 'Pago deuda CC';
  method: PaymentMethod;
  amount: number;
  clientName?: string;
}

export interface CloseRecord {
  id: string;
  time: string;
  tableName: string;
  tableNumber: number;
  items: OrderItem[];
  payments: Payment[];
  total: number;
}

/** Resumen de una noche cerrada (se guarda al reiniciar turno) */
export interface NightArchive {
  id: string;
  closedAt: string;
  label: string;
  totalsByMethod: Partial<Record<PaymentMethod, number>>;
  grandTotal: number;
  movements: Movement[];
  closeRecords: CloseRecord[];
}

export interface AccountClient {
  id: string;
  name: string;
  createdAt: string;
}

export interface AccountEntry {
  id: string;
  clientId: string;
  clientName: string;
  type: 'cargo' | 'pago';
  amount: number;
  date: string;
  tableName?: string;
  note?: string;
}

/** por_cantidad: a partir de `value` unidades se pagan `paga` (ej. 2→1 = 2x1, 3→2 = 3x2).
 *  Legacy '2x1' se trata igual que por_cantidad con paga=1.
 */
export type PromoType = 'por_cantidad' | 'precio_fijo' | '2x1';

export interface Promotion {
  id: string;
  nombre: string;
  productId?: string;
  categoria?: string;
  type: PromoType;
  /** En por_cantidad / 2x1: unidades del grupo (N). En precio_fijo: precio. */
  value: number;
  /** En por_cantidad: unidades que se pagan por cada grupo (M). Default 1. */
  paga?: number;
  dias?: number[];
  activa: boolean;
}

export interface AppData {
  tables: TableData[];
  products: Product[];
  movements: Movement[];
  closeRecords: CloseRecord[];
  nightArchives: NightArchive[];
  accountClients: AccountClient[];
  accountEntries: AccountEntry[];
  promotions: Promotion[];
}

export interface PrintData {
  /** Siempre el número formal de mesa */
  tableNumber: number;
  tableName: string;
  items: OrderItem[];
  payments: { method: PaymentMethod; amount: number; clientName?: string }[];
  total: number;
  paid: number;
  saldo: number;
  time: string;
  subtotal?: number;
  ajusteMonto?: number;
}
