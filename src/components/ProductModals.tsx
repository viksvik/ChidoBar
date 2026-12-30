import { useState } from 'react';
import Modal from './Modal';
import type { Product } from '@/types';
import { productCategories } from '@/lib/utils';

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500';
const labelCls = 'mb-1 block text-sm font-semibold text-zinc-400';

interface OtrosModalProps {
  onAdd: (nombre: string, precio: number) => void;
  onClose: () => void;
}

export function OtrosModal({ onAdd, onClose }: OtrosModalProps) {
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');

  const valid = nombre.trim().length > 0 && parseFloat(precio) > 0;

  return (
    <Modal title="Otros / Varios" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className={labelCls}>Descripción personalizada</label>
          <input
            autoFocus
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Combo picada grande"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Precio</label>
          <input
            inputMode="decimal"
            value={precio}
            onChange={(e) => setPrecio(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder="0"
            className={inputCls}
          />
        </div>
        <button
          disabled={!valid}
          onClick={() => onAdd(nombre.trim(), Math.round(parseFloat(precio)))}
          className={`w-full rounded-xl py-4 text-lg font-bold ${
            valid ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400' : 'bg-zinc-800 text-zinc-500'
          }`}
        >
          Agregar al pedido
        </button>
      </div>
    </Modal>
  );
}

interface NewProductModalProps {
  product: Product | null;
  categorias: string[];
  nextCode: number;
  onSave: (p: Omit<Product, 'id'>, id?: string) => boolean;
  onClose: () => void;
}

export function NewProductModal({
  product,
  categorias,
  nextCode,
  onSave,
  onClose,
}: NewProductModalProps) {
  const initialCats = product ? productCategories(product) : [];
  const [codigo, setCodigo] = useState(String(product?.codigo ?? nextCode));
  const [nombre, setNombre] = useState(product?.nombre ?? '');
  const [selectedCats, setSelectedCats] = useState<string[]>(
    initialCats.length ? initialCats : categorias[0] ? [categorias[0]] : []
  );
  const [nuevaCat, setNuevaCat] = useState('');
  const [precio, setPrecio] = useState(product ? String(product.precio) : '');
  const [error, setError] = useState('');

  const toggleCat = (c: string) => {
    setSelectedCats((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );
  };

  const addNueva = () => {
    const t = nuevaCat.trim();
    if (!t) return;
    if (!selectedCats.includes(t)) setSelectedCats((p) => [...p, t]);
    setNuevaCat('');
  };

  const save = () => {
    const code = parseInt(codigo, 10);
    if (!Number.isFinite(code) || code <= 0) {
      setError('El código debe ser un número mayor a 0.');
      return;
    }
    if (!nombre.trim()) {
      setError('Ingresá un nombre.');
      return;
    }
    if (!(parseFloat(precio) > 0)) {
      setError('Ingresá un precio válido.');
      return;
    }
    if (selectedCats.length === 0) {
      setError('Elegí al menos una categoría.');
      return;
    }
    const ok = onSave(
      {
        codigo: code,
        nombre: nombre.trim(),
        categorias: selectedCats,
        precio: Math.round(parseFloat(precio)),
      },
      product?.id
    );
    if (!ok) {
      setError(`El código #${code} ya existe. Elegí otro.`);
      return;
    }
    onClose();
  };

  const allCats = [...new Set([...categorias, ...selectedCats])].sort((a, b) =>
    a.localeCompare(b, 'es')
  );

  return (
    <Modal title={product ? 'Editar producto' : 'Nuevo producto'} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Código</label>
            <input
              inputMode="numeric"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/[^0-9]/g, ''))}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Precio</label>
            <input
              inputMode="decimal"
              value={precio}
              onChange={(e) => setPrecio(e.target.value.replace(/[^0-9.]/g, ''))}
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Nombre</label>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre del producto"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Categorías (podés marcar varias)</label>
          <div className="mb-2 flex flex-wrap gap-2">
            {allCats.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleCat(c)}
                className={`rounded-full px-3 py-1.5 text-sm font-bold ${
                  selectedCats.includes(c)
                    ? 'bg-amber-500 text-zinc-950'
                    : 'bg-zinc-800 text-zinc-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={nuevaCat}
              onChange={(e) => setNuevaCat(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addNueva();
                }
              }}
              placeholder="Nueva categoría"
              className={inputCls}
            />
            <button
              type="button"
              onClick={addNueva}
              className="shrink-0 rounded-xl bg-zinc-700 px-4 font-bold text-white"
            >
              +
            </button>
          </div>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          onClick={save}
          className="w-full rounded-xl bg-amber-500 py-4 text-lg font-bold text-zinc-950 hover:bg-amber-400"
        >
          Guardar
        </button>
      </div>
    </Modal>
  );
}
