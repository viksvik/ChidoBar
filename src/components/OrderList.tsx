import { useState } from 'react';
import { Minus, Percent, Plus, Trash2 } from 'lucide-react';
import type { OrderItem } from '@/types';
import { fmt } from '@/lib/utils';

interface OrderListProps {
  items: OrderItem[];
  onAdd: (id: string) => void;
  onSub: (id: string) => void;
  onRemove: (id: string) => void;
  onEditItem: (
    id: string,
    patch: { precio?: number; descuentoPct?: number; nota?: string; precioOriginal?: number }
  ) => void;
}

export default function OrderList({ items, onAdd, onSub, onRemove, onEditItem }: OrderListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pct, setPct] = useState('');
  const [precio, setPrecio] = useState('');
  const [nota, setNota] = useState('');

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
    setPct(it.descuentoPct != null ? String(it.descuentoPct) : '');
    setPrecio(String(it.precio));
    setNota(it.nota ?? '');
  };

  const applyEdit = (it: OrderItem) => {
    const original = it.precioOriginal ?? it.precio;
    const pctNum = Math.min(100, Math.max(0, parseFloat(pct.replace(',', '.')) || 0));
    let newPrecio = Math.round(parseFloat(precio.replace(',', '.')) || original);
    if (pctNum > 0) {
      newPrecio = Math.round(original * (1 - pctNum / 100));
    }
    onEditItem(it.id, {
      precio: newPrecio,
      descuentoPct: pctNum > 0 ? pctNum : undefined,
      nota: nota.trim() || undefined,
      precioOriginal: original,
    });
    setEditingId(null);
  };

  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li
          key={it.id}
          className="rounded-xl bg-zinc-900 p-3 ring-1 ring-zinc-800"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-white">
                {it.codigo !== null && (
                  <span className="mr-1 text-amber-400">#{it.codigo}</span>
                )}
                {it.nombre}
                {it.esPromoGratis && (
                  <span className="ml-2 rounded bg-emerald-600/30 px-1.5 py-0.5 text-xs font-bold text-emerald-300">
                    2x1
                  </span>
                )}
              </p>
              <p className="text-sm text-zinc-400">
                {it.precioOriginal != null && it.precioOriginal !== it.precio ? (
                  <>
                    <span className="line-through text-zinc-500">{fmt(it.precioOriginal)}</span>{' '}
                    <span className="text-amber-300">{fmt(it.precio)}</span>
                  </>
                ) : (
                  fmt(it.precio)
                )}{' '}
                × {it.qty} = <b className="text-zinc-200">{fmt(it.precio * it.qty)}</b>
                {it.descuentoPct != null && it.descuentoPct > 0 && (
                  <span className="ml-1 text-amber-400">(-{it.descuentoPct}%)</span>
                )}
              </p>
              {it.nota && <p className="text-xs text-zinc-500">{it.nota}</p>}
            </div>
            <div className="flex items-center gap-1.5">
              {!it.esPromoGratis && (
                <button
                  onClick={() => openEdit(it)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-amber-400 transition hover:bg-zinc-700 active:scale-90"
                  title="Descuento / precio"
                >
                  <Percent className="h-4 w-4" />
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
              <p className="text-xs font-semibold uppercase text-amber-400">
                Descuento / precio especial
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">% descuento</label>
                  <input
                    inputMode="decimal"
                    value={pct}
                    onChange={(e) => setPct(e.target.value.replace(/[^0-9.,]/g, ''))}
                    placeholder="0"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Precio unitario $</label>
                  <input
                    inputMode="decimal"
                    value={precio}
                    onChange={(e) => {
                      setPrecio(e.target.value.replace(/[^0-9.,]/g, ''));
                      setPct('');
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nota (opcional)</label>
                <input
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Ej. promo dueño"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-amber-500"
                />
              </div>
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
      ))}
    </ul>
  );
}
