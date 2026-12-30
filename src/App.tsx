import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccountClient,
  AccountEntry,
  AppData,
  CloseRecord,
  Movement,
  NightArchive,
  OrderItem,
  PaymentMethod,
  PrintData,
  Product,
  Promotion,
  TableData,
} from '@/types';
import { CAJA_METHODS } from '@/types';
import { buildInitialTables } from '@/data/menu';
import {
  isRemoteEnabled,
  loadDataLocal,
  loadDataRemote,
  saveData,
  subscribeRemote,
} from '@/lib/storage';
import {
  activePromosForProduct,
  allCategories,
  defaultTableName,
  effectiveUnitPrice,
  isQtyPromo,
  nextCodigo,
  normalizeClientName,
  nowDateTime,
  nowTime,
  productCategories,
  qtyPromoParams,
  tableTotals,
  todayISO,
  uid,
} from '@/lib/utils';
import BrandHeader from '@/components/BrandHeader';
import TablesScreen from '@/components/TablesScreen';
import TableDetail from '@/components/TableDetail';
import CajaScreen from '@/components/CajaScreen';
import CartaScreen from '@/components/CartaScreen';
import PaymentModal, { type PaymentRowInput } from '@/components/PaymentModal';
import Ticket from '@/components/Ticket';
import AccountScreen from '@/components/AccountScreen';
import PromosScreen from '@/components/PromosScreen';
import { NewProductModal, OtrosModal } from '@/components/ProductModals';

type Screen = 'tables' | 'table' | 'caja' | 'carta' | 'cuentas' | 'promos';
type ModalState =
  | { kind: 'payment' }
  | { kind: 'otros' }
  | { kind: 'newProduct'; product: Product | null }
  | null;

const PAYMENT_METHODS_LIST: PaymentMethod[] = [
  'Efectivo',
  'Mercado Pago',
  'Transferencia',
  'Tarjeta',
  'Cuenta corriente',
];

export default function App() {
  const [data, setData] = useState<AppData>(loadDataLocal);
  const [screen, setScreen] = useState<Screen>('tables');
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [printData, setPrintData] = useState<PrintData | null>(null);
  const [remoteReady, setRemoteReady] = useState(!isRemoteEnabled);
  const printTimer = useRef<number | null>(null);
  const skipNextSave = useRef(false);

  useEffect(() => {
    let cancelled = false;
    if (!isRemoteEnabled) {
      setRemoteReady(true);
      return;
    }
    void (async () => {
      const remote = await loadDataRemote();
      if (cancelled) return;
      if (
        remote &&
        (remote.products.length > 0 ||
          remote.tables.length > 0 ||
          remote.accountClients.length > 0)
      ) {
        skipNextSave.current = true;
        setData(remote);
      } else {
        saveData(loadDataLocal());
      }
      setRemoteReady(true);
    })();
    const unsub = subscribeRemote((remote) => {
      skipNextSave.current = true;
      setData(remote);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!remoteReady) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    saveData(data);
  }, [data, remoteReady]);

  const activeTable = data.tables.find((t) => t.id === activeTableId) ?? null;
  const categorias = useMemo(() => allCategories(data.products), [data.products]);
  const nextCode = useMemo(() => nextCodigo(data.products), [data.products]);

  const debtorsCount = useMemo(() => {
    const bal = new Map<string, number>();
    for (const e of data.accountEntries) {
      const cur = bal.get(e.clientId) ?? 0;
      bal.set(e.clientId, cur + (e.type === 'cargo' ? e.amount : -e.amount));
    }
    let n = 0;
    bal.forEach((v) => {
      if (v > 0.5) n++;
    });
    return n;
  }, [data.accountEntries]);

  const updateTable = (id: string, fn: (t: TableData) => TableData) =>
    setData((d) => ({ ...d, tables: d.tables.map((t) => (t.id === id ? fn(t) : t)) }));

  const addProductToItems = (
    items: OrderItem[],
    p: {
      productId: string;
      codigo: number | null;
      nombre: string;
      precio: number;
      categorias?: string[];
    },
    promotions: Promotion[]
  ): OrderItem[] => {
    const productRef = { id: p.productId, categorias: p.categorias ?? [] };
    const promos = activePromosForProduct(productRef, promotions);

    // Precio de catálogo base (precio fijo si aplica)
    let catalogPrice = p.precio;
    let nota: string | undefined;
    const fixedPromo = promos.find((x) => x.type === 'precio_fijo');
    if (fixedPromo) {
      catalogPrice = fixedPromo.value;
      nota = fixedPromo.nombre;
    }

    const qtyPromo = promos.find(isQtyPromo);

    // Quitar líneas gratis legacy del mismo producto
    let next = items.filter((it) => !(it.productId === p.productId && it.esPromoGratis));

    const found = next.find(
      (it) =>
        it.productId === p.productId &&
        it.nombre === p.nombre &&
        !it.esPromoGratis
    );

    if (found) {
      const newQty = found.qty + 1;
      next = next.map((it) => {
        if (it.id !== found.id) return it;
        if (qtyPromo) {
          const { cada, paga } = qtyPromoParams(qtyPromo);
          const base = it.precioOriginal ?? catalogPrice;
          const eff = effectiveUnitPrice(newQty, base, cada, paga);
          return {
            ...it,
            qty: newQty,
            precio: eff,
            precioOriginal: base,
            nota: qtyPromo.nombre,
          };
        }
        return {
          ...it,
          qty: newQty,
          precio: catalogPrice,
          precioOriginal: fixedPromo ? p.precio : it.precioOriginal,
          nota: nota ?? it.nota,
        };
      });
    } else {
      let unitPrice = catalogPrice;
      let precioOriginal: number | undefined = fixedPromo ? p.precio : undefined;
      let lineNota = nota;
      if (qtyPromo) {
        const { cada, paga } = qtyPromoParams(qtyPromo);
        unitPrice = effectiveUnitPrice(1, catalogPrice, cada, paga);
        if (unitPrice !== catalogPrice) {
          precioOriginal = catalogPrice;
          lineNota = qtyPromo.nombre;
        }
      }
      next = [
        ...next,
        {
          id: uid(),
          qty: 1,
          productId: p.productId,
          codigo: p.codigo,
          nombre: p.nombre,
          precio: unitPrice,
          precioOriginal,
          nota: lineNota,
        },
      ];
    }

    return next;
  };

  const addProduct = (
    tId: string,
    p: {
      productId: string;
      codigo: number | null;
      nombre: string;
      precio: number;
      categorias?: string[];
    }
  ) =>
    updateTable(tId, (t) => ({
      ...t,
      items: addProductToItems(t.items, p, data.promotions),
    }));

  const addCatalogProduct = (p: Product) => {
    if (activeTableId)
      addProduct(activeTableId, {
        productId: p.id,
        codigo: p.codigo,
        nombre: p.nombre,
        precio: p.precio,
        categorias: productCategories(p),
      });
  };

  const addByCode = (codigo: number) => {
    const p = data.products.find((x) => x.codigo === codigo);
    if (!p || !activeTableId) return false;
    addProduct(activeTableId, {
      productId: p.id,
      codigo: p.codigo,
      nombre: p.nombre,
      precio: p.precio,
      categorias: productCategories(p),
    });
    return true;
  };

  const addOtros = (nombre: string, precio: number) => {
    if (activeTableId)
      addProduct(activeTableId, { productId: 'otros', codigo: null, nombre, precio });
    setModal(null);
  };

  const saveProduct = (p: Omit<Product, 'id'>, id?: string) => {
    if (data.products.some((x) => x.codigo === p.codigo && x.id !== id)) return false;
    setData((d) => ({
      ...d,
      products: id
        ? d.products.map((x) => (x.id === id ? { ...p, id } : x))
        : [...d.products, { ...p, id: uid() }],
    }));
    return true;
  };

  const ensureClient = (
    clients: AccountClient[],
    name: string,
    existingId?: string
  ): { clients: AccountClient[]; client: AccountClient } => {
    if (existingId) {
      const c = clients.find((x) => x.id === existingId);
      if (c) return { clients, client: c };
    }
    const normalized = normalizeClientName(name);
    const found = clients.find((c) => c.name.toLowerCase() === normalized.toLowerCase());
    if (found) return { clients, client: found };
    const client: AccountClient = {
      id: uid(),
      name: normalized,
      createdAt: todayISO(),
    };
    return { clients: [...clients, client], client };
  };

  const confirmPayment = (rows: PaymentRowInput[]) => {
    if (!activeTable) return;
    const { total, saldo, subtotal } = tableTotals(activeTable);
    const paidNow = rows.reduce((s, r) => s + r.amount, 0);
    // Cierra solo si se cubre el saldo de la mesa
    const isClose = paidNow >= saldo - 0.001;

    // Líneas de producto (si eligió productos concretos)
    const lineMap = new Map<string, number>();
    rows.forEach((r) => {
      r.lines?.forEach((l) => {
        lineMap.set(l.itemId, (lineMap.get(l.itemId) ?? 0) + l.amount);
      });
    });

    setData((d) => {
      let clients = d.accountClients;
      let entries = d.accountEntries;
      const paymentRecords = rows.map((r) => {
        let clientId = r.clientId;
        let clientName = r.clientName;
        if (r.method === 'Cuenta corriente' && r.clientName) {
          const res = ensureClient(clients, r.clientName, r.clientId);
          clients = res.clients;
          clientId = res.client.id;
          clientName = res.client.name;
          entries = [
            ...entries,
            {
              id: uid(),
              clientId: res.client.id,
              clientName: res.client.name,
              type: 'cargo' as const,
              amount: r.amount,
              date: nowDateTime(),
              tableName: `Mesa ${activeTable.number}`,
            },
          ];
        }
        return {
          id: uid(),
          method: r.method,
          amount: r.amount,
          time: nowTime(),
          clientName,
          clientId,
          lines: r.lines,
        };
      });

      const newMovements: Movement[] = rows.map((r, i) => ({
        id: uid(),
        time: nowTime(),
        tableName: `Mesa ${activeTable.number}`,
        type: (isClose ? 'Cierre de mesa' : 'Pago parcial') as Movement['type'],
        method: r.method,
        amount: r.amount,
        clientName: paymentRecords[i].clientName,
      }));

      const itemsAfter = activeTable.items.map((it) => {
        const add = lineMap.get(it.id) ?? 0;
        if (add <= 0) return it;
        return { ...it, paidAmount: (it.paidAmount ?? 0) + add };
      });

      if (isClose && activeTable.items.length > 0) {
        const allPayments = [...activeTable.payments, ...paymentRecords];
        const grouped = new Map<
          string,
          { method: PaymentMethod; amount: number; clientName?: string }
        >();
        allPayments.forEach((p) => {
          const key = p.method + (p.clientName ?? '');
          const prev = grouped.get(key);
          if (prev) prev.amount += p.amount;
          else grouped.set(key, { method: p.method, amount: p.amount, clientName: p.clientName });
        });
        setPrintData({
          tableNumber: activeTable.number,
          tableName: defaultTableName(activeTable.number),
          items: activeTable.items,
          payments: [...grouped.values()],
          total,
          paid: allPayments.reduce((s, p) => s + p.amount, 0),
          saldo: 0,
          time: nowDateTime(),
          subtotal,
          ajusteMonto: activeTable.ajusteMonto,
        });
        schedulePrint();
      }

      if (!isClose) {
        return {
          ...d,
          accountClients: clients,
          accountEntries: entries,
          tables: d.tables.map((t) =>
            t.id === activeTable.id
              ? {
                  ...t,
                  items: itemsAfter,
                  payments: [...t.payments, ...paymentRecords],
                }
              : t
          ),
          movements: [...d.movements, ...newMovements],
        };
      }

      const record: CloseRecord = {
        id: uid(),
        time: nowDateTime(),
        tableName: defaultTableName(activeTable.number),
        tableNumber: activeTable.number,
        items: activeTable.items,
        payments: [...activeTable.payments, ...paymentRecords],
        total,
      };

      // Reinicia mesa: limpia consumo y vuelve el nombre a "Mesa N"
      return {
        ...d,
        accountClients: clients,
        accountEntries: entries,
        tables: d.tables.map((t) =>
          t.id === activeTable.id
            ? {
                ...t,
                name: defaultTableName(t.number),
                items: [],
                payments: [],
                ajusteMonto: undefined,
              }
            : t
        ),
        movements: [...d.movements, ...newMovements],
        closeRecords: [record, ...d.closeRecords],
      };
    });

    setModal(null);
    if (isClose) {
      setScreen('tables');
      setActiveTableId(null);
    }
  };

  const openPayment = () => {
    if (activeTable) {
      const { saldo } = tableTotals(activeTable);
      if (saldo <= 0) {
        confirmPayment([]);
      } else {
        setModal({ kind: 'payment' });
      }
    }
  };

  const schedulePrint = () => {
    if (printTimer.current) window.clearTimeout(printTimer.current);
    printTimer.current = window.setTimeout(() => window.print(), 150);
  };

  const printTicket = () => {
    if (!activeTable) return;
    const { total, paid, saldo, subtotal } = tableTotals(activeTable);
    const grouped = new Map<
      string,
      { method: PaymentMethod; amount: number; clientName?: string }
    >();
    activeTable.payments.forEach((p) => {
      const key = p.method + (p.clientName ?? '');
      const prev = grouped.get(key);
      if (prev) prev.amount += p.amount;
      else grouped.set(key, { method: p.method, amount: p.amount, clientName: p.clientName });
    });
    setPrintData({
      tableNumber: activeTable.number,
      tableName: defaultTableName(activeTable.number),
      items: activeTable.items,
      payments: [...grouped.values()],
      total,
      paid,
      saldo,
      time: nowDateTime(),
      subtotal,
      ajusteMonto: activeTable.ajusteMonto,
    });
    schedulePrint();
  };

  const payDebt = (clientId: string, amount: number, method: PaymentMethod) => {
    setData((d) => {
      const client = d.accountClients.find((c) => c.id === clientId);
      if (!client) return d;
      const entry: AccountEntry = {
        id: uid(),
        clientId,
        clientName: client.name,
        type: 'pago',
        amount,
        date: nowDateTime(),
        note: `Pago ${method}`,
      };
      const movement: Movement = {
        id: uid(),
        time: nowTime(),
        tableName: 'Cuenta corriente',
        type: 'Pago deuda CC',
        method,
        amount,
        clientName: client.name,
      };
      return {
        ...d,
        accountEntries: [...d.accountEntries, entry],
        movements: [...d.movements, movement],
      };
    });
  };

  const resetTurn = () =>
    setData((current) => {
      const totalsByMethod: NightArchive['totalsByMethod'] = {};
      for (const m of PAYMENT_METHODS_LIST) {
        const sum = current.movements
          .filter((mv) => mv.method === m)
          .reduce((s, mv) => s + mv.amount, 0);
        if (sum > 0) totalsByMethod[m] = sum;
      }
      const grandTotal = CAJA_METHODS.reduce((s, m) => s + (totalsByMethod[m] ?? 0), 0);
      const archive: NightArchive = {
        id: uid(),
        closedAt: new Date().toISOString(),
        label: `Noche ${nowDateTime()}`,
        totalsByMethod,
        grandTotal,
        movements: current.movements,
        closeRecords: current.closeRecords,
      };
      return {
        ...current,
        tables: buildInitialTables(),
        movements: [],
        closeRecords: [],
        nightArchives: [archive, ...current.nightArchives],
      };
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (modal) {
        setModal(null);
        return;
      }
      if (screen === 'table') {
        setScreen('tables');
        setActiveTableId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, screen]);

  useEffect(
    () => () => {
      if (printTimer.current) window.clearTimeout(printTimer.current);
    },
    []
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="screen-root">
        <BrandHeader />
        {screen === 'tables' && (
          <TablesScreen
            tables={data.tables}
            debtorsCount={debtorsCount}
            onOpen={(id) => {
              setActiveTableId(id);
              setScreen('table');
            }}
            onAdd={() =>
              setData((d) => {
                const used = new Set(d.tables.map((t) => t.number));
                let n = 1;
                while (used.has(n)) n++;
                return {
                  ...d,
                  tables: [
                    ...d.tables,
                    {
                      id: uid(),
                      number: n,
                      name: defaultTableName(n),
                      items: [],
                      payments: [],
                    },
                  ],
                };
              })
            }
            onRename={(id, name) => updateTable(id, (t) => ({ ...t, name }))}
            onDelete={(id) => setData((d) => ({ ...d, tables: d.tables.filter((t) => t.id !== id) }))}
            onGoCaja={() => setScreen('caja')}
            onGoCarta={() => setScreen('carta')}
            onGoCuentas={() => setScreen('cuentas')}
            onGoPromos={() => setScreen('promos')}
          />
        )}

        {screen === 'table' && activeTable && (
          <TableDetail
            table={activeTable}
            products={data.products}
            onBack={() => {
              setScreen('tables');
              setActiveTableId(null);
            }}
            onAddProduct={addCatalogProduct}
            onAddByCode={addByCode}
            onOpenOtros={() => setModal({ kind: 'otros' })}
            onInc={(itemId) => {
              const item = activeTable.items.find((i) => i.id === itemId);
              if (!item || item.esPromoGratis) return;
              updateTable(activeTable.id, (t) => {
                const product = data.products.find((p) => p.id === item.productId);
                const promos = activePromosForProduct(
                  {
                    id: item.productId,
                    categorias: product ? productCategories(product) : [],
                  },
                  data.promotions
                );
                const qtyPromo = promos.find(isQtyPromo);
                // Limpiar líneas gratis legacy del mismo producto
                let items = t.items.filter(
                  (it) => !(it.productId === item.productId && it.esPromoGratis)
                );
                items = items.map((it) => {
                  if (it.id !== itemId) return it;
                  const newQty = it.qty + 1;
                  if (qtyPromo) {
                    const { cada, paga } = qtyPromoParams(qtyPromo);
                    const base = it.precioOriginal ?? it.precio;
                    const eff = effectiveUnitPrice(newQty, base, cada, paga);
                    return {
                      ...it,
                      qty: newQty,
                      precio: eff,
                      precioOriginal: base,
                      nota: qtyPromo.nombre,
                    };
                  }
                  return { ...it, qty: newQty };
                });
                return { ...t, items };
              });
            }}
            onDec={(itemId) => {
              const item = activeTable.items.find((i) => i.id === itemId);
              if (!item) return;
              updateTable(activeTable.id, (t) => {
                const product = data.products.find((p) => p.id === item.productId);
                const promos = activePromosForProduct(
                  {
                    id: item.productId,
                    categorias: product ? productCategories(product) : [],
                  },
                  data.promotions
                );
                const qtyPromo = promos.find(isQtyPromo);
                let items = t.items
                  .map((it) => (it.id === itemId ? { ...it, qty: it.qty - 1 } : it))
                  .filter((it) => it.qty > 0);
                // Recalcular precio efectivo si queda el producto
                if (qtyPromo && !item.esPromoGratis) {
                  items = items.map((it) => {
                    if (it.productId !== item.productId || it.esPromoGratis) return it;
                    const { cada, paga } = qtyPromoParams(qtyPromo);
                    const base = it.precioOriginal ?? it.precio;
                    const eff = effectiveUnitPrice(it.qty, base, cada, paga);
                    return {
                      ...it,
                      precio: eff,
                      precioOriginal: base !== eff ? base : it.precioOriginal,
                      nota: eff !== base ? qtyPromo.nombre : it.nota,
                    };
                  });
                }
                return { ...t, items };
              });
            }}
            onRemoveItem={(itemId) =>
              updateTable(activeTable.id, (t) => ({
                ...t,
                items: t.items.filter((it) => it.id !== itemId),
              }))
            }
            onEditPrice={(itemId, precio) =>
              updateTable(activeTable.id, (t) => ({
                ...t,
                items: t.items.map((it) => {
                  if (it.id !== itemId) return it;
                  const original = it.precioOriginal ?? it.precio;
                  return {
                    ...it,
                    precio,
                    precioOriginal: original !== precio ? original : it.precioOriginal,
                  };
                }),
              }))
            }
            onSetAjuste={(monto) =>
              updateTable(activeTable.id, (t) => ({
                ...t,
                ajusteMonto: monto,
              }))
            }
            onOpenPayment={openPayment}
            onPrint={printTicket}
            onRename={(name) => updateTable(activeTable.id, (t) => ({ ...t, name }))}
          />
        )}

        {screen === 'caja' && (
          <CajaScreen data={data} onBack={() => setScreen('tables')} onReset={resetTurn} />
        )}

        {screen === 'carta' && (
          <CartaScreen
            products={data.products}
            onBack={() => setScreen('tables')}
            onSave={saveProduct}
            onDelete={(id) =>
              setData((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) }))
            }
            onOpenNew={(product) => setModal({ kind: 'newProduct', product })}
          />
        )}

        {screen === 'cuentas' && (
          <AccountScreen
            clients={data.accountClients}
            entries={data.accountEntries}
            onBack={() => setScreen('tables')}
            onPayDebt={payDebt}
          />
        )}

        {screen === 'promos' && (
          <PromosScreen
            promotions={data.promotions}
            products={data.products}
            onBack={() => setScreen('tables')}
            onSave={(promos) => setData((d) => ({ ...d, promotions: promos }))}
          />
        )}

        {modal?.kind === 'payment' && activeTable && (
          <PaymentModal
            tableName={activeTable.name}
            tableNumber={activeTable.number}
            items={activeTable.items}
            total={tableTotals(activeTable).total}
            paid={tableTotals(activeTable).paid}
            saldo={tableTotals(activeTable).saldo}
            accountClients={data.accountClients}
            onConfirm={confirmPayment}
            onClose={() => setModal(null)}
          />
        )}

        {modal?.kind === 'otros' && (
          <OtrosModal onAdd={addOtros} onClose={() => setModal(null)} />
        )}

        {modal?.kind === 'newProduct' && (
          <NewProductModal
            product={modal.product}
            categorias={categorias}
            nextCode={nextCode}
            onSave={saveProduct}
            onClose={() => setModal(null)}
          />
        )}
      </div>

      <div className="print-root">{printData && <Ticket data={printData} />}</div>
    </div>
  );
}
