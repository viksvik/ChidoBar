import { useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { Product, Promotion, PromoType } from '@/types';
import { uid } from '@/lib/utils';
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

const emptyForm = (): Omit<Promotion, 'id'> => ({
  nombre: '',
  type: '2x1',
  value: 2,
  activa: true,
  productId: undefined,
  categoria: undefined,
  dias: [],
});

export default function PromosScreen({ promotions, products, onBack, onSave }: PromosScreenProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [editId, setEditId] = useState<string | null>(null);
  const categorias = [...new Set(products.map((p) => p.categoria))];

  const openNew = () => {
    setEditId(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (p: Promotion) => {
    setEditId(p.id);
    setForm({
      nombre: p.nombre,
      type: p.type,
      value: p.value,
      activa: p.activa,
      productId: p.productId,
      categoria: p.categoria,
      dias: p.dias ?? [],
    });
    setFormOpen(true);
  };

  const save = () => {
    if (!form.nombre.trim()) return;
    const item: Promotion = {
      id: editId ?? uid(),
      ...form,
      nombre: form.nombre.trim(),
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
    if (p.type === '2x1') return `2x1 cada ${p.value} unidades`;
    if (p.type === 'porcentaje') return `${p.value}% off`;
    return `Precio fijo $${p.value}`;
  };

  return (
    <div className="mx-auto max-w-3xl p-4 pb-24">
      <button onClick={onBack} className="mb-2 flex items-center gap-2 font-semibold text-amber-400 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Volver
      </button>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Promociones</h1>
          <p className="text-zinc-400">2x1, descuentos por producto o categoría</p>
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
          No hay promociones cargadas. Creá una 2x1 en pintas, por ejemplo.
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
                value={form.type}
                onChange={(e) => {
                  const type = e.target.value as PromoType;
                  setForm({
                    ...form,
                    type,
                    value: type === '2x1' ? 2 : type === 'porcentaje' ? 10 : 0,
                  });
                }}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
              >
                <option value="2x1">2x1 (cada N unidades, 1 gratis)</option>
                <option value="porcentaje">% de descuento al agregar</option>
                <option value="precio_fijo">Precio fijo</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                {form.type === '2x1'
                  ? 'Cada cuántas unidades (2 = 2x1)'
                  : form.type === 'porcentaje'
                    ? 'Porcentaje de descuento'
                    : 'Precio fijo ($)'}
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
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                Producto concreto (opcional)
              </label>
              <select
                value={form.productId ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    productId: e.target.value || undefined,
                    categoria: e.target.value ? undefined : form.categoria,
                  })
                }
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
              >
                <option value="">— Ninguno (usar categoría) —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.codigo} {p.nombre}
                  </option>
                ))}
              </select>
            </div>
            {!form.productId && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Categoría
                </label>
                <select
                  value={form.categoria ?? ''}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value || undefined })}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
                >
                  <option value="">— Elegí categoría —</option>
                  {categorias.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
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
              disabled={!form.nombre.trim()}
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
