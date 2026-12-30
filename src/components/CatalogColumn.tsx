import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Product } from '@/types';
import { allCategories, fmt, productCategories } from '@/lib/utils';

interface CatalogColumnProps {
  products: Product[];
  onAddProduct: (p: Product) => void;
  onAddByCode: (codigo: number) => boolean;
  onOpenOtros: () => void;
}

export default function CatalogColumn({
  products,
  onAddProduct,
  onAddByCode,
  onOpenOtros,
}: CatalogColumnProps) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todas');

  const categorias = useMemo(() => ['Todas', ...allCategories(products)], [products]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      const cats = productCategories(p);
      const catOk = cat === 'Todas' || cats.includes(cat);
      const termOk =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        String(p.codigo).includes(term);
      return catOk && termOk;
    });
  }, [products, q, cat]);

  const submit = () => {
    const term = q.trim();
    if (!term) return;
    if (/^\d+$/.test(term)) {
      if (onAddByCode(parseInt(term, 10))) {
        setQ('');
        return;
      }
    }
    if (filtered.length === 1) {
      onAddProduct(filtered[0]);
      setQ('');
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="Buscar nombre o código, Enter agrega"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 py-3 pl-10 pr-4 font-semibold text-white outline-none placeholder:font-normal placeholder:text-zinc-500 focus:border-amber-500"
        />
      </div>

      <div className="category-slider flex gap-2 pb-1">
        {categorias.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
              cat === c
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="product-list min-h-0 flex-1 md:overflow-y-auto">
        <button
          onClick={onOpenOtros}
          className="mb-2 flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-amber-500/60 bg-amber-500/10 px-4 py-3 text-left transition hover:bg-amber-500/20 active:scale-95"
        >
          <span className="flex-1">
            <span className="block text-base font-extrabold text-amber-300">Otros / Varios</span>
            <span className="block text-sm text-amber-400/70">Descripción y precio personalizados</span>
          </span>
          <span className="text-xl font-bold text-amber-400">+</span>
        </button>
        <div className="space-y-2">
          {filtered.map((p) => (
            <button
              key={p.id}
              onClick={() => onAddProduct(p)}
              className="flex w-full items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-left ring-1 ring-zinc-800 transition hover:ring-amber-500 active:scale-[0.99]"
            >
              <span className="w-12 shrink-0 text-sm font-extrabold text-amber-400">#{p.codigo}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-white">{p.nombre}</span>
                <span className="block truncate text-xs text-zinc-500">
                  {productCategories(p).join(' · ')}
                </span>
              </span>
              <span className="shrink-0 text-sm font-extrabold text-amber-400">{fmt(p.precio)}</span>
            </button>
          ))}
        </div>
        {filtered.length === 0 && (
          <p className="py-8 text-center text-zinc-500">No se encontraron productos.</p>
        )}
      </div>
    </div>
  );
}
