import { useMemo, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { PAYMENT_METHODS, type AccountClient, type OrderItem, type PaymentMethod } from '@/types';
import { fmt, itemRemaining, normalizeClientName } from '@/lib/utils';

export interface PaymentRowInput {
  method: PaymentMethod;
  amount: number;
  clientName?: string;
  clientId?: string;
  lines?: { itemId: string; amount: number }[];
}

interface PaymentModalProps {
  tableName: string;
  tableNumber: number;
  items: OrderItem[];
  total: number;
  paid: number;
  saldo: number;
  accountClients: AccountClient[];
  onConfirm: (rows: PaymentRowInput[]) => void;
  onClose: () => void;
}

interface MethodRow {
  id: number;
  method: PaymentMethod;
  amount: string;
  clientName: string;
}

interface ItemPick {
  itemId: string;
  amount: string;
  selected: boolean;
}

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-lg font-semibold text-white outline-none focus:border-amber-500';

export default function PaymentModal({
  tableName,
  tableNumber,
  items,
  total,
  paid,
  saldo,
  accountClients,
  onConfirm,
  onClose,
}: PaymentModalProps) {
  const openItems = useMemo(
    () => items.map((it) => ({ it, rem: itemRemaining(it) })).filter((x) => x.rem > 0.5),
    [items]
  );

  const [mode, setMode] = useState<'saldo' | 'productos'>('saldo');
  const [picks, setPicks] = useState<ItemPick[]>(() =>
    openItems.map(({ it, rem }) => ({
      itemId: it.id,
      amount: String(rem),
      selected: false,
    }))
  );
  const [rows, setRows] = useState<MethodRow[]>([
    { id: 0, method: 'Efectivo', amount: String(Math.round(saldo)), clientName: '' },
  ]);
  const [suggestions, setSuggestions] = useState<AccountClient[]>([]);

  const selectedLines = useMemo(() => {
    if (mode === 'saldo') return [] as { itemId: string; amount: number }[];
    return picks
      .filter((p) => p.selected)
      .map((p) => ({
        itemId: p.itemId,
        amount: Math.round(parseFloat(p.amount.replace(',', '.')) || 0),
      }))
      .filter((p) => p.amount > 0);
  }, [mode, picks]);

  const targetAmount = useMemo(() => {
    if (mode === 'saldo') return Math.round(saldo);
    return selectedLines.reduce((s, l) => s + l.amount, 0);
  }, [mode, saldo, selectedLines]);

  const entered = useMemo(
    () => rows.reduce((s, r) => s + (parseFloat(r.amount.replace(',', '.')) || 0), 0),
    [rows]
  );
  const remaining = targetAmount - entered;

  const hasCcWithoutName = rows.some(
    (r) =>
      r.method === 'Cuenta corriente' &&
      !r.clientName.trim() &&
      (parseFloat(r.amount.replace(',', '.')) || 0) > 0
  );
  const picksValid = mode === 'saldo' || selectedLines.length > 0;
  const isValid =
    picksValid && entered > 0 && remaining >= -0.001 && !hasCcWithoutName && targetAmount > 0;

  const updateRow = (id: number, patch: Partial<MethodRow>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const setAllAmount = (amount: number) =>
    setRows((rs) => rs.map((r) => ({ ...r, amount: String(amount) })));

  const onClientType = (id: number, value: string) => {
    updateRow(id, { clientName: value });
    const q = value.trim().toLowerCase();
    if (q.length < 1) {
      setSuggestions([]);
      return;
    }
    setSuggestions(accountClients.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 6));
  };

  const setPickAmount = (itemId: string, amount: string) => {
    setPicks((ps) =>
      ps.map((p) => (p.itemId === itemId ? { ...p, amount, selected: true } : p))
    );
  };

  const togglePick = (itemId: string) => {
    setPicks((ps) =>
      ps.map((p) => (p.itemId !== itemId ? p : { ...p, selected: !p.selected }))
    );
  };

  const confirm = () => {
    const methodRows = rows
      .map((r) => {
        const amount = Math.round(parseFloat(r.amount.replace(',', '.')) || 0);
        if (amount <= 0) return null;
        const lines = mode === 'productos' ? selectedLines : undefined;
        if (r.method === 'Cuenta corriente') {
          const name = normalizeClientName(r.clientName);
          const existing = accountClients.find((c) => c.name.toLowerCase() === name.toLowerCase());
          return {
            method: r.method,
            amount,
            clientName: name,
            clientId: existing?.id,
            lines,
          };
        }
        return { method: r.method, amount, lines };
      })
      .filter((r): r is PaymentRowInput => r != null);
    onConfirm(methodRows);
  };

  return (
    <Modal title={`Cobrar · Mesa ${tableNumber}`} onClose={onClose} wide>
      <p className="mb-3 text-sm text-zinc-400">
        {tableName !== `Mesa ${tableNumber}` ? `Alias: ${tableName} · ` : ''}
        Total {fmt(total)} · Pagado {fmt(paid)} · Saldo {fmt(saldo)}
      </p>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('saldo');
            setAllAmount(Math.round(saldo));
          }}
          className={`rounded-xl py-3 text-sm font-bold ${
            mode === 'saldo' ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
          }`}
        >
          Pagar saldo
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('productos');
            setRows((rs) => rs.map((r) => ({ ...r, amount: '' })));
          }}
          className={`rounded-xl py-3 text-sm font-bold ${
            mode === 'productos' ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
          }`}
        >
          Elegir productos
        </button>
      </div>

      {mode === 'productos' && (
        <div className="mb-4 max-h-56 space-y-2 overflow-y-auto rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800">
          <p className="mb-2 text-xs font-semibold uppercase text-amber-400">
            Marcá productos y monto (mitad de pizza, 1 unidad, etc.)
          </p>
          {openItems.length === 0 ? (
            <p className="text-sm text-zinc-500">No hay productos pendientes.</p>
          ) : (
            openItems.map(({ it, rem }) => {
              const pick = picks.find((p) => p.itemId === it.id);
              const unit = it.precio;
              return (
                <div
                  key={it.id}
                  className={`rounded-xl p-3 ring-1 ${
                    pick?.selected ? 'bg-amber-500/10 ring-amber-500/40' : 'bg-zinc-900 ring-zinc-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={!!pick?.selected}
                      onChange={() => togglePick(it.id)}
                      className="mt-1 h-5 w-5 accent-amber-500"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white">
                        {it.nombre} × {it.qty}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Pendiente {fmt(rem)} · unit. {fmt(unit)}
                      </p>
                      {pick?.selected && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setPickAmount(it.id, String(rem))}
                            className="rounded-lg bg-zinc-800 px-2 py-1 text-xs font-semibold text-zinc-200"
                          >
                            Todo
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPickAmount(it.id, String(Math.min(rem, Math.round(unit))))
                            }
                            className="rounded-lg bg-zinc-800 px-2 py-1 text-xs font-semibold text-zinc-200"
                          >
                            1 unidad
                          </button>
                          <button
                            type="button"
                            onClick={() => setPickAmount(it.id, String(Math.round(rem / 2)))}
                            className="rounded-lg bg-zinc-800 px-2 py-1 text-xs font-semibold text-zinc-200"
                          >
                            Mitad
                          </button>
                          <input
                            inputMode="decimal"
                            value={pick.amount}
                            onChange={(e) =>
                              setPickAmount(it.id, e.target.value.replace(/[^0-9.,]/g, ''))
                            }
                            className="w-28 rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1 text-right text-sm font-bold text-white outline-none focus:border-amber-500"
                            placeholder="Monto"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div className="pt-2 text-right text-sm font-bold text-amber-300">
            A cobrar por productos: {fmt(targetAmount)}
          </div>
          <button
            type="button"
            onClick={() => setAllAmount(targetAmount)}
            className="w-full rounded-xl bg-zinc-800 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            Usar ese monto en el método de pago
          </button>
        </div>
      )}

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="space-y-2 rounded-xl bg-zinc-900/60 p-3 ring-1 ring-zinc-800">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
              <div className="relative col-span-2 sm:col-span-1">
                <select
                  value={r.method}
                  onChange={(e) => {
                    const method = e.target.value as PaymentMethod;
                    updateRow(r.id, {
                      method,
                      clientName: method === 'Cuenta corriente' ? r.clientName : '',
                    });
                    if (method !== 'Cuenta corriente') setSuggestions([]);
                  }}
                  className={`${inputCls} appearance-none pr-11 text-base`}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-amber-400" />
              </div>
              <input
                inputMode="decimal"
                placeholder="Monto"
                value={r.amount}
                onChange={(e) => updateRow(r.id, { amount: e.target.value.replace(/[^0-9.,]/g, '') })}
                className={`${inputCls} min-w-0 text-right sm:w-36`}
              />
              <button
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : rs))}
                className="flex min-h-[52px] items-center justify-center rounded-xl bg-zinc-800 px-3 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
            {r.method === 'Cuenta corriente' && (
              <div className="relative">
                <label className="mb-1 block text-xs font-semibold uppercase text-amber-400">
                  Nombre del cliente
                </label>
                <input
                  placeholder="Ej. Juan Pérez"
                  value={r.clientName}
                  onChange={(e) => onClientType(r.id, e.target.value)}
                  className={inputCls}
                  autoComplete="off"
                />
                {suggestions.length > 0 && r.clientName.trim() && (
                  <ul className="absolute z-20 mt-1 max-h-40 w-full overflow-auto rounded-xl border border-zinc-700 bg-zinc-900 shadow-xl">
                    {suggestions.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          className="w-full px-4 py-2 text-left text-sm hover:bg-zinc-800"
                          onClick={() => {
                            updateRow(r.id, { clientName: c.name });
                            setSuggestions([]);
                          }}
                        >
                          {c.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
        <button
          onClick={() =>
            setRows((rs) => [
              ...rs,
              { id: Date.now(), method: 'Efectivo', amount: '', clientName: '' },
            ])
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-3 text-zinc-300 hover:border-amber-500 hover:text-amber-400"
        >
          <Plus className="h-5 w-5" /> Agregar otro método
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-800 p-4">
        <span className="text-zinc-300">
          A cobrar: <b className="text-white">{fmt(targetAmount)}</b>
        </span>
        <span className={remaining < 0 ? 'text-red-400' : 'text-amber-300'}>
          Ingresado {fmt(entered)}
          {remaining > 0.5 ? ` · falta ${fmt(remaining)}` : remaining < -0.5 ? ' · excede' : ''}
        </span>
      </div>

      {hasCcWithoutName && (
        <p className="mt-2 text-center text-sm text-red-400">Completá el nombre en cuenta corriente.</p>
      )}
      {mode === 'productos' && selectedLines.length === 0 && (
        <p className="mt-2 text-center text-sm text-red-400">Seleccioná al menos un producto.</p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => setAllAmount(targetAmount)}
          className="flex-1 rounded-xl bg-zinc-800 py-3 font-semibold hover:bg-zinc-700"
        >
          Monto exacto
        </button>
        <button
          onClick={() => setAllAmount(Math.ceil(targetAmount / 2))}
          className="flex-1 rounded-xl bg-zinc-800 py-3 font-semibold hover:bg-zinc-700"
        >
          Mitad
        </button>
      </div>

      <button
        disabled={!isValid}
        onClick={confirm}
        className={`mt-5 w-full rounded-xl py-4 text-lg font-bold ${
          isValid
            ? entered >= saldo - 0.001 && mode === 'saldo'
              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
              : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
            : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
        }`}
      >
        {mode === 'saldo' && entered >= saldo - 0.001 && isValid
          ? 'Confirmar y cerrar mesa'
          : 'Confirmar pago'}
      </button>
    </Modal>
  );
}
