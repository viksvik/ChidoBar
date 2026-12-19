import { useMemo, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { PAYMENT_METHODS, type AccountClient, type PaymentMethod } from '@/types';
import { fmt, normalizeClientName } from '@/lib/utils';

export interface PaymentRowInput {
  method: PaymentMethod;
  amount: number;
  clientName?: string;
  clientId?: string;
}

interface PaymentModalProps {
  tableName: string;
  total: number;
  paid: number;
  saldo: number;
  accountClients: AccountClient[];
  onConfirm: (rows: PaymentRowInput[]) => void;
  onClose: () => void;
}

interface Row {
  id: number;
  method: PaymentMethod;
  amount: string;
  clientName: string;
}

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-lg font-semibold text-white outline-none focus:border-amber-500';

export default function PaymentModal({
  tableName,
  total,
  paid,
  saldo,
  accountClients,
  onConfirm,
  onClose,
}: PaymentModalProps) {
  const [rows, setRows] = useState<Row[]>([{ id: 0, method: 'Efectivo', amount: '', clientName: '' }]);
  const [suggestions, setSuggestions] = useState<AccountClient[]>([]);

  const entered = useMemo(
    () => rows.reduce((s, r) => s + (parseFloat(r.amount.replace(',', '.')) || 0), 0),
    [rows]
  );
  const remaining = saldo - entered;

  const hasCcWithoutName = rows.some(
    (r) => r.method === 'Cuenta corriente' && !r.clientName.trim() && (parseFloat(r.amount.replace(',', '.')) || 0) > 0
  );
  const isValid = entered > 0 && remaining >= -0.001 && !hasCcWithoutName;

  const update = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const setAll = (amount: number) =>
    setRows((rs) => rs.map((r) => ({ ...r, amount: String(amount) })));

  const onClientType = (id: number, value: string) => {
    update(id, { clientName: value });
    const q = value.trim().toLowerCase();
    if (q.length < 1) {
      setSuggestions([]);
      return;
    }
    setSuggestions(
      accountClients
        .filter((c) => c.name.toLowerCase().includes(q))
        .slice(0, 6)
    );
  };

  const confirm = () => {
    onConfirm(
      rows
        .map((r) => {
          const amount = Math.round(parseFloat(r.amount.replace(',', '.')) || 0);
          if (amount <= 0) return null;
          if (r.method === 'Cuenta corriente') {
            const name = normalizeClientName(r.clientName);
            const existing = accountClients.find(
              (c) => c.name.toLowerCase() === name.toLowerCase()
            );
            return {
              method: r.method,
              amount,
              clientName: name,
              clientId: existing?.id,
            };
          }
          return { method: r.method, amount };
        })
        .filter((r): r is PaymentRowInput => r != null)
    );
  };

  return (
    <Modal title={`Cobrar · ${tableName}`} onClose={onClose} wide>
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-800 p-3 text-center">
          <div className="text-xs uppercase text-zinc-400">Total mesa</div>
          <div className="text-lg font-bold">{fmt(total)}</div>
        </div>
        <div className="rounded-xl bg-zinc-800 p-3 text-center">
          <div className="text-xs uppercase text-zinc-400">Ya pagado</div>
          <div className="text-lg font-bold text-emerald-400">{fmt(paid)}</div>
        </div>
        <div className="rounded-xl bg-amber-500/15 p-3 text-center ring-1 ring-amber-500/40">
          <div className="text-xs uppercase text-amber-400">Saldo pendiente</div>
          <div className="text-lg font-bold text-amber-300">{fmt(saldo)}</div>
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="space-y-2 rounded-xl bg-zinc-900/60 p-3 ring-1 ring-zinc-800">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
              <div className="relative col-span-2 sm:col-span-1">
                <select
                  value={r.method}
                  onChange={(e) => {
                    const method = e.target.value as PaymentMethod;
                    update(r.id, { method, clientName: method === 'Cuenta corriente' ? r.clientName : '' });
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
                onChange={(e) => update(r.id, { amount: e.target.value.replace(/[^0-9.,]/g, '') })}
                className={`${inputCls} min-w-0 text-right sm:w-36`}
              />
              <button
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : rs))}
                className="flex min-h-[52px] items-center justify-center rounded-xl bg-zinc-800 px-3 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                title="Quitar fila"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>

            {r.method === 'Cuenta corriente' && (
              <div className="relative">
                <label className="mb-1 block text-xs font-semibold uppercase text-amber-400">
                  Nombre del cliente (obligatorio)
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
                            update(r.id, { clientName: c.name });
                            setSuggestions([]);
                          }}
                        >
                          {c.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-1 text-xs text-zinc-500">
                  Si el cliente ya existe, se suma a su deuda. Si es nuevo, se crea automáticamente.
                </p>
              </div>
            )}
          </div>
        ))}
        <button
          onClick={() =>
            setRows((rs) => [...rs, { id: Date.now(), method: 'Efectivo', amount: '', clientName: '' }])
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-3 text-zinc-300 hover:border-amber-500 hover:text-amber-400"
        >
          <Plus className="h-5 w-5" /> Agregar otro método
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-800 p-4">
        <span className="text-zinc-300">
          Ingresado: <b className="text-white">{fmt(entered)}</b>
        </span>
        <span className={remaining < 0 ? 'text-red-400' : 'text-amber-300'}>
          {remaining < 0 ? 'Excede el saldo' : `Falta: ${fmt(remaining)}`}
        </span>
      </div>
      {hasCcWithoutName && (
        <p className="mt-2 text-center text-sm text-red-400">
          Completá el nombre del cliente en cuenta corriente.
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => setAll(saldo)}
          className="flex-1 rounded-xl bg-zinc-800 py-3 font-semibold hover:bg-zinc-700"
        >
          Monto exacto
        </button>
        <button
          onClick={() => setAll(Math.ceil(saldo / 2))}
          className="flex-1 rounded-xl bg-zinc-800 py-3 font-semibold hover:bg-zinc-700"
        >
          Mitad
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          disabled={!isValid}
          onClick={confirm}
          className={`flex-1 rounded-xl py-4 text-lg font-bold ${
            isValid
              ? entered >= saldo - 0.001
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
              : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
          }`}
        >
          {entered >= saldo - 0.001 && isValid
            ? 'Confirmar y Cerrar Mesa'
            : 'Confirmar Pago Parcial'}
        </button>
      </div>
      {isValid && entered < saldo - 0.001 && (
        <p className="mt-2 text-center text-sm text-zinc-400">
          La mesa queda abierta para seguir consumiendo.
        </p>
      )}
    </Modal>
  );
}
