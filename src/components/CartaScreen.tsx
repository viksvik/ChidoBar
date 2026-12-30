import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Product } from '@/types';
import { allCategories, fmt, productCategories } from '@/lib/utils';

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
  const [catFilter, setCatFilter] = useState('Todas');

  const categorias = useMemo(() => allCategories(products), [products]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      const cats = productCategories(p);
      const catOk = catFilter === 'Todas' || cats.includes(catFilter);
      const termOk =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        String(p.codigo).includes(term) ||
        cats.some((c) => c.toLowerCase().includes(term));
      return catOk && termOk;
    });
  }, [products, q, catFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of filtered) {
      const cats = productCategories(p);
      const keys = cats.length ? cats : ['Sin categoría'];
      for (const c of keys) {
        if (catFilter !== 'Todas' && c !== catFilter) continue;
        if (!map.has(c)) map.set(c, []);
        const list = map.get(c)!;
        if (!list.some((x) => x.id === p.id)) list.push(p);
      }
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
  }, [filtered, catFilter]);

  return (
    <div className="mx-auto max-w-5xl p-4 pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button onClick={onBack} className="mb-1 font-semibold text-amber-400 hover:underline">
            ← Volver a las mesas
          </button>
          <h1 className="text-3xl font-extrabold text-white">Productos / Carta</h1>
          <p className="text-zinc-400">
            {products.length} productos · {categorias.length} categorías
          </p>
        </div>
        <button
          onClick={() => onOpenNew(null)}
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-bold text-zinc-950 transition hover:bg-amber-400 active:scale-95"
        >
          <Plus className="h-5 w-5" /> Nuevo Producto
        </button>
      </div>

      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, código o categoría"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 py-3 pl-10 pr-4 text-white outline-none focus:border-amber-500"
        />
      </div>

      <div className="category-slider mb-4 flex gap-2 pb-1">
        {['Todas', ...categorias].map((c) => (
          <button
            key={c}
            onClick={() => setCatFilter(c)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
              catFilter === c
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-800 p-10 text-center text-zinc-500">
          No hay productos.
        </p>
      ) : (
        <div className="space-y-6">
          {grouped.map(([cat, list]) => (
            <div key={cat}>
              <h2 className="mb-2 text-lg font-extrabold text-amber-400">{cat}</h2>
              <div className="overflow-hidden rounded-2xl ring-1 ring-zinc-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-900 text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Código</th>
                      <th className="px-4 py-3">Producto</th>
                      <th className="hidden px-4 py-3 md:table-cell">Categorías</th>
                      <th className="px-4 py-3 text-right">Precio</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {list.map((p) => (
                      <tr key={`${cat}-${p.id}`}>
                        <td className="px-4 py-3 font-bold text-amber-400">#{p.codigo}</td>
                        <td className="px-4 py-3 font-semibold text-white">{p.nombre}</td>
                        <td className="hidden px-4 py-3 text-zinc-400 md:table-cell">
                          {productCategories(p).join(', ')}
                        </td>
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
          ))}
        </div>
      )}
    </div>
  );
}
