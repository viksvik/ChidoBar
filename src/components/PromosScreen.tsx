import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { Product, Promotion, PromoType } from '@/types';
import { allCategories, isQtyPromo, qtyPromoParams, uid } from '@/lib/utils';
import Modal from './Modal';

interface PromosScreenProps {
  promotions: Promotion[];
  products: Product[];
  onBack: () => void;
  onSave: (promos: Promotion[]) => void;
}

const DIAS = [
  { v: 0, l: 'Dom' },
  { v: 1, l: 'Lun' },
  { v: 2, l: 'Mar' },
  { v: 3, l: 'Mié' },
  { v: 4, l: 'Jue' },
  { v: 5, l: 'Vie' },
  { v: 6, l: 'Sáb' },
];

type FormState = Omit<Promotion, 'id'>;

const emptyForm = (): FormState => ({
  nombre: '',
  type: 'por_cantidad',
  value: 2,
  paga: 1,
  activa: true,
  productId: undefined,
  categoria: undefined,
  dias: [],
});

/** Select con búsqueda por texto */
function SearchSelect({
  label,
  placeholder,
  value,
  displayValue,
  options,
  onChange,
  allowEmpty,
  emptyLabel,
}: {
  label: string;
  placeholder: string;
  value: string;
  displayValue: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return options;
    return options.filter((o) => o.label.toLowerCase().includes(term));
  }, [options, q]);

  const close = () => {
    setOpen(false);
    setQ('');
  };

  return (
    <div>
      <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">{label}</label>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-between rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-left text-white outline-none hover:border-zinc-600"
        >
          <span className={value ? 'text-white' : 'text-zinc-500'}>
            {value ? displayValue : emptyLabel || placeholder}
          </span>
          <span className="text-xs text-zinc-500">Buscar…</span>
        </button>
      ) : (
        <div className="rounded-xl border border-amber-500/50 bg-zinc-800 p-2">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="mb-2 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white outline-none focus:border-amber-500"
          />
          <ul className="max-h-48 overflow-y-auto">
            {allowEmpty && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    close();
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-zinc-400 hover:bg-zinc-700"
                >
                  {emptyLabel || '— Ninguno —'}
                </button>
              </li>
            )}
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-zinc-500">Sin resultados</li>
            ) : (
              filtered.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(o.id);
                      close();
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-700 ${
                      o.id === value ? 'bg-amber-500/20 font-semibold text-amber-300' : 'text-white'
                    }`}
                  >
                    {o.label}
                  </button>
                </li>
              ))
            )}
          </ul>
          <button
            type="button"
            onClick={close}
            className="mt-1 w-full rounded-lg py-1.5 text-xs text-zinc-400 hover:text-white"
          >
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}

export default function PromosScreen({ promotions, products, onBack, onSave }: PromosScreenProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editId, setEditId] = useState<string | null>(null);
  const categorias = allCategories(products);

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        label: `#${p.codigo} ${p.nombre}`,
      })),
    [products]
  );

  const categoryOptions = useMemo(
    () => categorias.map((c) => ({ id: c, label: c })),
    [categorias]
  );

  const openNew = () => {
    setEditId(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (p: Promotion) => {
    setEditId(p.id);
    const type: PromoType =
      p.type === '2x1' ? 'por_cantidad' : p.type === 'por_cantidad' ? 'por_cantidad' : 'precio_fijo';
    const { cada, paga } = isQtyPromo(p) ? qtyPromoParams(p) : { cada: p.value, paga: p.paga ?? 1 };
    setForm({
      nombre: p.nombre,
      type,
      value: type === 'por_cantidad' ? cada : p.value,
      paga: type === 'por_cantidad' ? paga : undefined,
      activa: p.activa,
      productId: p.productId,
      categoria: p.categoria,
      dias: p.dias ?? [],
    });
    setFormOpen(true);
  };

  const save = () => {
    if (!form.nombre.trim()) return;
    if (form.type === 'por_cantidad') {
      const cada = Math.round(form.value) || 0;
      const paga = Math.round(form.paga ?? 1);
      if (cada < 2 || paga < 0 || paga >= cada) return;
    }
    const item: Promotion = {
      id: editId ?? uid(),
      nombre: form.nombre.trim(),
      type: form.type,
      value: form.value,
      paga: form.type === 'por_cantidad' ? Math.round(form.paga ?? 1) : undefined,
      activa: form.activa,
      productId: form.productId || undefined,
      categoria: form.productId ? undefined : form.categoria || undefined,
      dias: form.dias && form.dias.length > 0 ? form.dias : undefined,
    };
    if (editId) {
      onSave(promotions.map((p) => (p.id === editId ? item : p)));
    } else {
      onSave([...promotions, item]);
    }
    setFormOpen(false);
  };

  const toggle = (id: string) =>
    onSave(promotions.map((p) => (p.id === id ? { ...p, activa: !p.activa } : p)));

  const remove = (id: string) => onSave(promotions.filter((p) => p.id !== id));

  const toggleDia = (d: number) => {
    const set = new Set(form.dias ?? []);
    if (set.has(d)) set.delete(d);
    else set.add(d);
    setForm({ ...form, dias: [...set].sort() });
  };

  const descTipo = (p: Promotion) => {
    if (isQtyPromo(p)) {
      const { cada, paga } = qtyPromoParams(p);
      return `Por cantidad: de ${cada} pagás ${paga}`;
    }
    if (p.type === 'precio_fijo') return `Precio fijo $${p.value}`;
    return `Precio fijo $${p.value}`;
  };

  const selectedProductLabel = form.productId
    ? productOptions.find((o) => o.id === form.productId)?.label ?? 'Producto'
    : '';

  const formValid =
    form.nombre.trim().length > 0 &&
    (form.type !== 'por_cantidad' ||
      (Math.round(form.value) >= 2 &&
        Math.round(form.paga ?? 1) >= 0 &&
        Math.round(form.paga ?? 1) < Math.round(form.value)));

  return (
    <div className="mx-auto max-w-3xl p-4 pb-24">
      <button onClick={onBack} className="mb-2 flex items-center gap-2 font-semibold text-amber-400 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Volver
      </button>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Promociones</h1>
          <p className="text-zinc-400">Por cantidad o precio fijo, por producto o categoría</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-3 font-bold text-zinc-950 hover:bg-amber-400"
        >
          <Plus className="h-5 w-5" /> Nueva promo
        </button>
      </div>

      {promotions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-800 p-10 text-center text-zinc-500">
          No hay promociones cargadas. Creá una por cantidad (ej. de 2 pagás 1 en pintas).
        </p>
      ) : (
        <ul className="space-y-2">
          {promotions.map((p) => {
            const target = p.productId
              ? products.find((x) => x.id === p.productId)?.nombre ?? 'Producto'
              : p.categoria
                ? `Categoría: ${p.categoria}`
                : 'Sin destino';
            return (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-3 rounded-xl bg-zinc-900 p-4 ring-1 ring-zinc-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white">
                    {p.nombre}{' '}
                    {!p.activa && (
                      <span className="text-xs font-semibold text-zinc-500">(inactiva)</span>
                    )}
                  </p>
                  <p className="text-sm text-zinc-400">
                    {descTipo(p)} · {target}
                    {p.dias && p.dias.length > 0
                      ? ` · ${p.dias.map((d) => DIAS.find((x) => x.v === d)?.l).join(', ')}`
                      : ' · Todos los días'}
                  </p>
                </div>
                <button
                  onClick={() => toggle(p.id)}
                  className={`rounded-lg px-3 py-2 text-sm font-bold ${
                    p.activa ? 'bg-emerald-600/30 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {p.activa ? 'Activa' : 'Inactiva'}
                </button>
                <button
                  onClick={() => openEdit(p)}
                  className="rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white"
                >
                  Editar
                </button>
                <button
                  onClick={() => remove(p.id)}
                  className="rounded-lg bg-zinc-800 p-2 text-red-400 hover:bg-red-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {formOpen && (
        <Modal title={editId ? 'Editar promo' : 'Nueva promo'} onClose={() => setFormOpen(false)} wide>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Nombre</label>
              <input
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. 2x1 Pintas"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Tipo</label>
              <select
                value={form.type === '2x1' ? 'por_cantidad' : form.type}
                onChange={(e) => {
                  const type = e.target.value as PromoType;
                  setForm({
                    ...form,
                    type,
                    value: type === 'por_cantidad' ? 2 : 0,
                    paga: type === 'por_cantidad' ? 1 : undefined,
                  });
                }}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
              >
                <option value="por_cantidad">Por cantidad (de N pagás M)</option>
                <option value="precio_fijo">Precio fijo</option>
              </select>
            </div>

            {form.type === 'por_cantidad' || form.type === '2x1' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                    A partir de N unidades
                  </label>
                  <input
                    inputMode="numeric"
                    value={form.value}
                    onChange={(e) =>
                      setForm({ ...form, value: parseInt(e.target.value.replace(/\D/g, ''), 10) || 0 })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                    Se pagan M unidades
                  </label>
                  <input
                    inputMode="numeric"
                    value={form.paga ?? 1}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paga: parseInt(e.target.value.replace(/\D/g, ''), 10) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <p className="col-span-2 text-xs text-zinc-500">
                  Ej: N=2 y M=1 → 2x1 · N=3 y M=2 → 3x2. El descuento se aplica al monto del producto.
                </p>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Precio fijo ($)
                </label>
                <input
                  inputMode="decimal"
                  value={form.value}
                  onChange={(e) =>
                    setForm({ ...form, value: parseFloat(e.target.value.replace(',', '.')) || 0 })
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
                />
              </div>
            )}

            <SearchSelect
              label="Producto"
              placeholder="Buscar producto…"
              value={form.productId ?? ''}
              displayValue={selectedProductLabel}
              options={productOptions}
              allowEmpty
              emptyLabel="— Ninguno (usar categoría) —"
              onChange={(id) =>
                setForm({
                  ...form,
                  productId: id || undefined,
                  categoria: id ? undefined : form.categoria,
                })
              }
            />

            {!form.productId && (
              <SearchSelect
                label="Categoría"
                placeholder="Buscar categoría…"
                value={form.categoria ?? ''}
                displayValue={form.categoria ?? ''}
                options={categoryOptions}
                allowEmpty
                emptyLabel="— Elegí categoría —"
                onChange={(id) => setForm({ ...form, categoria: id || undefined })}
              />
            )}

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase text-zinc-400">
                Días (vacío = todos)
              </label>
              <div className="flex flex-wrap gap-2">
                {DIAS.map((d) => (
                  <button
                    key={d.v}
                    type="button"
                    onClick={() => toggleDia(d.v)}
                    className={`rounded-lg px-3 py-2 text-sm font-bold ${
                      (form.dias ?? []).includes(d.v)
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {d.l}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={form.activa}
                onChange={(e) => setForm({ ...form, activa: e.target.checked })}
                className="h-4 w-4"
              />
              Promo activa
            </label>
            <button
              onClick={save}
              disabled={!formValid}
              className="w-full rounded-xl bg-amber-500 py-3 font-bold text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-500"
            >
              Guardar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
