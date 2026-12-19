import { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { AccountClient, AccountEntry, PaymentMethod } from '@/types';
import { fmt } from '@/lib/utils';
import Modal from './Modal';

interface AccountScreenProps {
  clients: AccountClient[];
  entries: AccountEntry[];
  onBack: () => void;
  onPayDebt: (clientId: string, amount: number, method: PaymentMethod) => void;
}

function clientBalance(clientId: string, entries: AccountEntry[]) {
  return entries
    .filter((e) => e.clientId === clientId)
    .reduce((s, e) => s + (e.type === 'cargo' ? e.amount : -e.amount), 0);
}

const CAJA_METHODS: PaymentMethod[] = ['Efectivo', 'Mercado Pago', 'Transferencia', 'Tarjeta'];

export default function AccountScreen({ clients, entries, onBack, onPayDebt }: AccountScreenProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Efectivo');

  const debtors = useMemo(() => {
    const list = clients
      .map((c) => ({ client: c, balance: clientBalance(c.id, entries) }))
      .filter((x) => x.balance > 0.5)
      .sort((a, b) => a.client.name.localeCompare(b.client.name, 'es'));
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((x) => x.client.name.toLowerCase().includes(q));
  }, [clients, entries, query]);

  const selected = selectedId ? clients.find((c) => c.id === selectedId) : null;
  const selectedBalance = selected ? clientBalance(selected.id, entries) : 0;
  const selectedEntries = selected
    ? entries
        .filter((e) => e.clientId === selected.id)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    : [];

  const confirmPay = () => {
    if (!selected) return;
    const amount = Math.round(parseFloat(payAmount.replace(',', '.')) || 0);
    if (amount <= 0 || amount > selectedBalance + 0.001) return;
    onPayDebt(selected.id, amount, payMethod);
    setPayOpen(false);
    setPayAmount('');
  };

  return (
    <div className="mx-auto max-w-3xl p-4 pb-24">
      <button onClick={onBack} className="mb-2 flex items-center gap-2 font-semibold text-amber-400 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Volver a las mesas
      </button>
      <h1 className="mb-1 text-3xl font-extrabold text-white">Cuenta corriente</h1>
      <p className="mb-5 text-zinc-400">Clientes con deuda pendiente</p>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cliente..."
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-12 pr-4 text-white outline-none focus:border-amber-500"
        />
      </div>

      {!selected ? (
        debtors.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 p-10 text-center text-zinc-500">
            No hay deudores{query ? ' con ese nombre' : ''}.
          </p>
        ) : (
          <ul className="space-y-2">
            {debtors.map(({ client, balance }) => (
              <li key={client.id}>
                <button
                  onClick={() => setSelectedId(client.id)}
                  className="flex w-full items-center justify-between rounded-xl bg-zinc-900 px-4 py-4 text-left ring-1 ring-zinc-800 transition hover:ring-amber-500/50"
                >
                  <span className="font-bold text-white">{client.name}</span>
                  <span className="font-extrabold text-amber-300">{fmt(balance)}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div>
          <button
            onClick={() => setSelectedId(null)}
            className="mb-3 text-sm font-semibold text-zinc-400 hover:text-white"
          >
            ← Todos los clientes
          </button>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-900 p-5 ring-1 ring-zinc-800">
            <div>
              <h2 className="text-2xl font-extrabold text-white">{selected.name}</h2>
              <p className="text-zinc-400">Deuda total</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-extrabold text-amber-300">{fmt(selectedBalance)}</div>
              {selectedBalance > 0 && (
                <button
                  onClick={() => {
                    setPayAmount(String(Math.round(selectedBalance)));
                    setPayOpen(true);
                  }}
                  className="mt-2 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500"
                >
                  Cancelar deuda
                </button>
              )}
            </div>
          </div>

          <h3 className="mb-2 text-lg font-bold text-white">Movimientos</h3>
          {selectedEntries.length === 0 ? (
            <p className="text-zinc-500">Sin movimientos.</p>
          ) : (
            <div className="overflow-hidden rounded-2xl ring-1 ring-zinc-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Detalle</th>
                    <th className="px-4 py-3 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                  {selectedEntries.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3 text-zinc-400">{e.date}</td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            e.type === 'cargo' ? 'text-amber-300' : 'text-emerald-400'
                          }
                        >
                          {e.type === 'cargo' ? 'Cargo' : 'Pago'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {e.tableName || e.note || '—'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          e.type === 'cargo' ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        {e.type === 'cargo' ? '+' : '-'}
                        {fmt(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {payOpen && selected && (
        <Modal title={`Cancelar deuda · ${selected.name}`} onClose={() => setPayOpen(false)}>
          <p className="mb-3 text-zinc-400">
            Deuda actual: <b className="text-amber-300">{fmt(selectedBalance)}</b>
          </p>
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Monto a pagar</label>
          <input
            inputMode="decimal"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
            className="mb-3 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-lg font-semibold text-white outline-none focus:border-amber-500"
          />
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Método</label>
          <select
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            className="mb-4 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white outline-none focus:border-amber-500"
          >
            {CAJA_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              onClick={() => setPayAmount(String(Math.round(selectedBalance)))}
              className="flex-1 rounded-xl bg-zinc-800 py-3 font-semibold"
            >
              Toda la deuda
            </button>
            <button
              onClick={confirmPay}
              disabled={
                !(
                  Math.round(parseFloat(payAmount.replace(',', '.')) || 0) > 0 &&
                  Math.round(parseFloat(payAmount.replace(',', '.')) || 0) <= selectedBalance + 0.001
                )
              }
              className="flex-1 rounded-xl bg-emerald-600 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
            >
              Confirmar pago
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
