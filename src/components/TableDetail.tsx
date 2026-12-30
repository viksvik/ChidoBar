import { useState } from 'react';
import { ArrowLeft, Check, CreditCard, Pencil, Printer, X } from 'lucide-react';
import type { TableData, Product } from '@/types';
import { defaultTableName, fmt, tableTotals } from '@/lib/utils';
import OrderList from './OrderList';
import CatalogColumn from './CatalogColumn';

interface TableDetailProps {
  table: TableData;
  products: Product[];
  onBack: () => void;
  onAddProduct: (p: Product) => void;
  onAddByCode: (codigo: number) => boolean;
  onOpenOtros: () => void;
  onInc: (itemId: string) => void;
  onDec: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onEditPrice: (itemId: string, precio: number) => void;
  onSetAjuste: (monto: number | undefined) => void;
  onOpenPayment: () => void;
  onPrint: () => void;
  onRename: (name: string) => void;
}

export default function TableDetail({
  table,
  products,
  onBack,
  onAddProduct,
  onAddByCode,
  onOpenOtros,
  onInc,
  onDec,
  onRemoveItem,
  onEditPrice,
  onSetAjuste,
  onOpenPayment,
  onPrint,
  onRename,
}: TableDetailProps) {
  const { subtotal, ajuste, total, paid, saldo } = tableTotals(table);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(table.name);
  const [ajusteOpen, setAjusteOpen] = useState(false);
  const [ajusteDraft, setAjusteDraft] = useState(
    table.ajusteMonto != null ? String(table.ajusteMonto) : ''
  );

  return (
    <div className="mx-auto flex min-h-[calc(100vh-96px)] max-w-[1600px] flex-col gap-5 px-3 py-4 sm:px-5 md:h-[calc(100vh-96px)] md:flex-row md:gap-6 md:overflow-hidden md:p-6">
      <div className="order-2 min-w-0 flex-1 md:order-1 md:h-full md:min-h-0">
        <CatalogColumn
          products={products}
          onAddProduct={onAddProduct}
          onAddByCode={onAddByCode}
          onOpenOtros={onOpenOtros}
        />
      </div>

      <div className="order-1 flex min-w-0 flex-col md:order-2 md:h-full md:w-[min(32rem,40%)] md:min-w-[26rem]">
        <div className="mb-3 flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-white transition hover:bg-zinc-700 active:scale-90"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          {editingName ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' && nameDraft.trim()) {
                    onRename(nameDraft.trim());
                    setEditingName(false);
                  }
                  if (e.key === 'Escape') {
                    setNameDraft(table.name);
                    setEditingName(false);
                  }
                }}
                className="min-w-0 flex-1 rounded-xl border border-amber-500 bg-zinc-800 px-3 py-2 text-xl font-extrabold text-white outline-none"
              />
              <button
                onClick={() => {
                  if (nameDraft.trim()) onRename(nameDraft.trim());
                  setEditingName(false);
                }}
                className="rounded-xl bg-emerald-600 p-3 text-white hover:bg-emerald-500"
              >
                <Check className="h-5 w-5" />
              </button>
              <button
                onClick={() => {
                  setNameDraft(table.name);
                  setEditingName(false);
                }}
                className="rounded-xl bg-zinc-800 p-3 text-zinc-300 hover:bg-zinc-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-extrabold text-white">{table.name}</h1>
                <p className="text-xs font-semibold text-zinc-500">
                  Mesa {table.number}
                  {table.name !== defaultTableName(table.number) ? ' · en ticket sale el número' : ''}
                </p>
              </div>
              <button
                onClick={() => {
                  setNameDraft(table.name);
                  setEditingName(true);
                }}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                title="Renombrar (solo pantalla)"
              >
                <Pencil className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        <div className="mb-3 rounded-2xl bg-zinc-900 p-4 ring-1 ring-zinc-800">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[11px] font-semibold uppercase text-zinc-400">Consumido</div>
              <div className="text-lg font-bold text-white">{fmt(total)}</div>
              {ajuste !== 0 && (
                <div className="text-[10px] text-amber-400">
                  sub {fmt(subtotal)} {ajuste > 0 ? '+' : ''}
                  {fmt(ajuste)}
                </div>
              )}
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-zinc-400">Pagado</div>
              <div className="text-lg font-bold text-emerald-400">{fmt(paid)}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-amber-400">Saldo</div>
              <div className="text-2xl font-extrabold text-amber-300">{fmt(saldo)}</div>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={onOpenPayment}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-bold text-white transition hover:bg-emerald-500 active:scale-95"
            >
              <CreditCard className="h-5 w-5" /> Cobrar
            </button>
            <button
              onClick={onPrint}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-700 py-3.5 font-bold text-white transition hover:bg-zinc-600 active:scale-95"
            >
              <Printer className="h-5 w-5" /> Ticket
            </button>
          </div>
          <button
            onClick={() => {
              setAjusteDraft(table.ajusteMonto != null ? String(table.ajusteMonto) : '');
              setAjusteOpen((o) => !o);
            }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-2 text-sm font-semibold text-zinc-300 hover:border-amber-500 hover:text-amber-400"
          >
            {ajuste !== 0
              ? `Ajuste mesa: ${ajuste > 0 ? '+' : ''}${fmt(ajuste)}`
              : 'Modificar total de la mesa'}
          </button>
          {ajusteOpen && (
            <div className="mt-2 space-y-2 rounded-xl bg-zinc-950 p-3 ring-1 ring-amber-500/30">
              <p className="text-xs text-zinc-400">
                Número negativo = descuento (ej. -2000). Positivo suma al total.
              </p>
              <input
                inputMode="decimal"
                value={ajusteDraft}
                onChange={(e) => setAjusteDraft(e.target.value.replace(/[^0-9.,-]/g, ''))}
                placeholder="0"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onSetAjuste(undefined);
                    setAjusteOpen(false);
                  }}
                  className="flex-1 rounded-lg bg-zinc-800 py-2 text-sm font-semibold text-zinc-300"
                >
                  Quitar
                </button>
                <button
                  onClick={() => {
                    const n = Math.round(parseFloat(ajusteDraft.replace(',', '.')) || 0);
                    onSetAjuste(n === 0 ? undefined : n);
                    setAjusteOpen(false);
                  }}
                  className="flex-1 rounded-lg bg-amber-500 py-2 text-sm font-bold text-zinc-950"
                >
                  Aplicar
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="max-h-[42vh] min-h-[150px] overflow-y-auto pb-1 md:min-h-0 md:max-h-none md:flex-1 md:pb-4">
          <OrderList
            items={table.items}
            onAdd={onInc}
            onSub={onDec}
            onRemove={onRemoveItem}
            onEditPrice={onEditPrice}
          />
        </div>
      </div>
    </div>
  );
}
