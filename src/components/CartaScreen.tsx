import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Product } from '@/types';
import { fmt, nextCodigo } from '@/lib/utils';

interface CartaScreenProps {
  products: Product[];
  onBack: () => void;
  onSave: (p: Omit<Product, 'id'>, id?: string) => boolean;
  onDelete: (id: string) => void;
  onOpenNew: (product: Product | null) => void;
}

export default function CartaScreen({
  products,
  onBack,
  onDelete,
  onOpenNew,
}: CartaScreenProps) {
  const [q, setQ] = useState('');

  const categorias = useMemo(
    () => [...new Set(products.map((p) => p.categoria))],
    [products]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter(
      (p) => !term || p.nombre.toLowerCase().includes(term) || String(p.codigo).includes(term)
    );
  }, [products, q]);

  return (
    <div className="mx-auto max-w-5xl p-4 pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button onClick={onBack} className="mb-1 font-semibold text-amber-400 hover:underline">
            ← Volver a las mesas
          </button>
          <h1 className="text-3xl font-extrabold text-white">Productos / Carta</h1>
          <p className="text-zinc-400">{products.length} productos</p>
        </div>
        <button
          onClick={() => onOpenNew(null)}
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-bold text-zinc-950 transition hover:bg-amber-400 active:scale-95"
        >
          <Plus className="h-5 w-5" /> Nuevo Producto
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre o código"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 py-3 pl-10 pr-4 text-white outline-none focus:border-amber-500"
        />
      </div>

      <div className="overflow-hidden rounded-2xl ring-1 ring-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900 text-zinc-400">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Producto</th>
              <th className="hidden px-4 py-3 sm:table-cell">Categoría</th>
              <th className="px-4 py-3 text-right">Precio</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800 bg-zinc-950">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-bold text-amber-400">#{p.codigo}</td>
                <td className="px-4 py-3 font-semibold text-white">{p.nombre}</td>
                <td className="hidden px-4 py-3 text-zinc-400 sm:table-cell">{p.categoria}</td>
                <td className="px-4 py-3 text-right font-bold text-white">{fmt(p.precio)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => onOpenNew(p)}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDelete(p.id)}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
