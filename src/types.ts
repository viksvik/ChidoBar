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
  categoria: string;
  precio: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  codigo: number | null;
  nombre: string;
  /** Precio unitario efectivo (ya con descuento de ítem si aplica) */
  precio: number;
  qty: number;
  /** Precio original del catálogo (si se modificó) */
  precioOriginal?: number;
  /** % de descuento aplicado al ítem (0–100) */
  descuentoPct?: number;
  /** Nota libre (ej. "promo dueño") */
  nota?: string;
  /** Marca si este ítem entró por promo 2x1 (la unidad gratis) */
  esPromoGratis?: boolean;
}

export interface Payment {
  id: string;
  method: PaymentMethod;
  amount: number;
  time: string;
  /** Solo para cuenta corriente: nombre del cliente */
  clientName?: string;
  clientId?: string;
}

export interface TableData {
  id: string;
  name: string;
  items: OrderItem[];
  payments: Payment[];
  /** Descuento % sobre el subtotal de la mesa (después de ítems) */
  descuentoMesaPct?: number;
  /** Motivo del descuento de mesa */
  descuentoMesaNota?: string;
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
  items: OrderItem[];
  payments: Payment[];
  total: number;
  descuentoMesaPct?: number;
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

/** Cliente de cuenta corriente */
export interface AccountClient {
  id: string;
  name: string;
  createdAt: string;
}

/** Movimiento de deuda / pago de un cliente CC */
export interface AccountEntry {
  id: string;
  clientId: string;
  clientName: string;
  /** 'cargo' = anotó consumo | 'pago' = saldó parcialmente o total */
  type: 'cargo' | 'pago';
  amount: number;
  date: string;
  tableName?: string;
  note?: string;
}

/** Promoción activa */
export type PromoType = '2x1' | 'porcentaje' | 'precio_fijo';

export interface Promotion {
  id: string;
  nombre: string;
  /** productId concreto, o vacío = por categoría */
  productId?: string;
  categoria?: string;
  type: PromoType;
  /** Para 2x1: cada N pagás 1 gratis (N=2 → 2x1). Para %: el descuento. Para precio_fijo: el nuevo precio */
  value: number;
  /** Días de la semana 0=dom … 6=sáb. Vacío = todos los días */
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
  tableName: string;
  items: OrderItem[];
  payments: { method: PaymentMethod; amount: number; clientName?: string }[];
  total: number;
  paid: number;
  saldo: number;
  time: string;
  descuentoMesaPct?: number;
  subtotal?: number;
}
