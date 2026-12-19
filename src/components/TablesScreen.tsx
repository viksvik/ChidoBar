import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { TableData } from '@/types';
import { fmt, isTableFree, tableTotals } from '@/lib/utils';

interface TablesScreenProps {
  tables: TableData[];
  debtorsCount: number;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onGoCaja: () => void;
  onGoCarta: () => void;
  onGoCuentas: () => void;
  onGoPromos: () => void;
}

export default function TablesScreen({
  tables,
  debtorsCount,
  onOpen,
  onAdd,
  onRename,
  onDelete,
  onGoCaja,
  onGoCarta,
  onGoCuentas,
  onGoPromos,
}: TablesScreenProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const ocupadas = tables.filter((t) => !isTableFree(t)).length;

  return (
    <div className="mx-auto max-w-7xl p-4 pb-24">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Mesas</h1>
          <p className="text-zinc-400">
            {tables.length} mesas · {ocupadas} ocupadas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onAdd}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-bold text-zinc-950 transition hover:bg-amber-400 active:scale-95"
          >
            <Plus className="h-5 w-5" /> Agregar Mesa
          </button>
          <button
            onClick={onGoCuentas}
            className="rounded-xl bg-zinc-800 px-5 py-3 font-bold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
          >
            Cuenta corriente
            {debtorsCount > 0 && (
              <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-extrabold text-zinc-950">
                {debtorsCount}
              </span>
            )}
          </button>
          <button
            onClick={onGoCaja}
            className="rounded-xl bg-zinc-800 px-5 py-3 font-bold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
          >
            Cierre de Noche
          </button>
          <button
            onClick={onGoCarta}
            className="rounded-xl bg-zinc-800 px-5 py-3 font-bold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
          >
            Productos / Carta
          </button>
          <button
            onClick={onGoPromos}
            className="rounded-xl bg-zinc-800 px-5 py-3 font-bold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
          >
            Promociones
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {tables.map((t) => {
          const { total, paid, saldo } = tableTotals(t);
          const free = isTableFree(t);
          return (
            <div
              key={t.id}
              onClick={() => onOpen(t.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition active:scale-95 ${
                free
                  ? 'border-zinc-800 bg-zinc-900 hover:border-zinc-600'
                  : 'border-amber-500/50 bg-gradient-to-b from-amber-500/15 to-zinc-900 hover:border-amber-400'
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                {editingId === t.id ? (
                  <div className="flex w-full items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && editName.trim()) {
                          onRename(t.id, editName.trim());
                          setEditingId(null);
                        }
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-amber-500 bg-zinc-800 px-2 py-1 text-sm font-bold text-white outline-none"
                    />
                    <button
                      onClick={() => {
                        if (editName.trim()) onRename(t.id, editName.trim());
                        setEditingId(null);
                      }}
                      className="rounded-lg bg-emerald-600 p-1.5 text-white"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="rounded-lg bg-zinc-700 p-1.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <h3 className="truncate text-lg font-bold text-white">{t.name}</h3>
                )}
                <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      setEditingId(t.id);
                      setEditName(t.name);
                    }}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-white"
                    title="Renombrar mesa"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {free && (
                    <button
                      onClick={() => onDelete(t.id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/20 hover:text-red-400"
                      title="Eliminar mesa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {free ? (
                <p className="text-sm text-zinc-500">Libre</p>
              ) : (
                <div className="space-y-0.5 text-sm">
                  <p className="text-zinc-300">
                    Total <b className="text-white">{fmt(total)}</b>
                  </p>
                  {paid > 0 && (
                    <p className="text-emerald-400">Pagado {fmt(paid)}</p>
                  )}
                  <p className="font-bold text-amber-300">Saldo {fmt(saldo)}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
