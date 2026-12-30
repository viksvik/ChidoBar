import { useState } from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import type { OrderItem } from '@/types';
import { fmt, itemRemaining } from '@/lib/utils';

interface OrderListProps {
  items: OrderItem[];
  onAdd: (id: string) => void;
  onSub: (id: string) => void;
  onRemove: (id: string) => void;
  onEditPrice: (id: string, precio: number) => void;
}

export default function OrderList({ items, onAdd, onSub, onRemove, onEditPrice }: OrderListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [precio, setPrecio] = useState('');

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 py-10 text-zinc-500">
        <p className="font-semibold">Mesa vacía</p>
        <p className="text-sm">Tocá productos del catálogo para cargar la comanda.</p>
      </div>
    );
  }

  const openEdit = (it: OrderItem) => {
    setEditingId(it.id);
    setPrecio(String(it.precio));
  };

  const applyEdit = (it: OrderItem) => {
    const newPrecio = Math.round(parseFloat(precio.replace(',', '.')) || 0);
    if (newPrecio < 0) return;
    onEditPrice(it.id, newPrecio);
    setEditingId(null);
  };

  return (
    <ul className="space-y-2">
      {items.map((it) => {
        const line = it.precio * it.qty;
        const rem = itemRemaining(it);
        const paid = it.paidAmount ?? 0;
        return (
          <li key={it.id} className="rounded-xl bg-zinc-900 p-3 ring-1 ring-zinc-800">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">
                  {it.codigo !== null && (
                    <span className="mr-1 text-amber-400">#{it.codigo}</span>
                  )}
                  {it.nombre}
                  {(it.esPromoGratis ||
                    (it.precioOriginal != null && it.precioOriginal !== it.precio && it.nota)) && (
                    <span className="ml-2 rounded bg-emerald-600/30 px-1.5 py-0.5 text-xs font-bold text-emerald-300">
                      {it.nota || 'Promo'}
                    </span>
                  )}
                </p>
                <p className="text-sm text-zinc-400">
                  {it.precioOriginal != null && it.precioOriginal !== it.precio ? (
                    <>
                      <span className="text-zinc-500 line-through">{fmt(it.precioOriginal)}</span>{' '}
                      <span className="text-amber-300">{fmt(it.precio)}</span>
                    </>
                  ) : (
                    fmt(it.precio)
                  )}{' '}
                  × {it.qty} = <b className="text-zinc-200">{fmt(line)}</b>
                </p>
                {paid > 0 && (
                  <p className="text-xs text-emerald-400">
                    Abonado {fmt(paid)} · resta {fmt(rem)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {!it.esPromoGratis && (
                  <button
                    onClick={() => openEdit(it)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-amber-400 transition hover:bg-zinc-700 active:scale-90"
                    title="Cambiar precio"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => onSub(it.id)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-white transition hover:bg-zinc-700 active:scale-90"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <span className="w-8 text-center text-xl font-extrabold text-amber-400">{it.qty}</span>
                <button
                  onClick={() => onAdd(it.id)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 transition hover:bg-amber-400 active:scale-90"
                >
                  <Plus className="h-5 w-5" />
                </button>
                <button
                  onClick={() => onRemove(it.id)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-red-400 transition hover:bg-red-500/20 active:scale-90"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>

            {editingId === it.id && (
              <div className="mt-3 space-y-2 rounded-xl bg-zinc-950 p-3 ring-1 ring-amber-500/40">
                <p className="text-xs font-semibold uppercase text-amber-400">Precio unitario</p>
                <input
                  autoFocus
                  inputMode="decimal"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value.replace(/[^0-9.,]/g, ''))}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-amber-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingId(null)}
                    className="flex-1 rounded-lg bg-zinc-800 py-2 font-semibold text-zinc-300"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => applyEdit(it)}
                    className="flex-1 rounded-lg bg-amber-500 py-2 font-bold text-zinc-950"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
