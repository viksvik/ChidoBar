import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CAJA_METHODS,
  PAYMENT_METHODS,
  type AppData,
  type PaymentMethod,
} from '@/types';
import { fmt } from '@/lib/utils';

interface CajaScreenProps {
  data: AppData;
  onBack: () => void;
  onReset: () => void;
}

const methodColor: Record<PaymentMethod, string> = {
  Efectivo: 'bg-emerald-600',
  'Mercado Pago': 'bg-sky-600',
  Transferencia: 'bg-indigo-600',
  Tarjeta: 'bg-rose-600',
  'Cuenta corriente': 'bg-amber-600',
};

export default function CajaScreen({ data, onBack, onReset }: CajaScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [showArchives, setShowArchives] = useState(false);

  const totals = Object.fromEntries(
    PAYMENT_METHODS.map((m) => [
      m,
      data.movements.filter((mv) => mv.method === m)import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import {
  CAJA_METHODS,
  PAYMENT_METHODS,
  type AppData,
  type PaymentMethod,
} from '@/types';
import { fmt } from '@/lib/utils';

interface CajaScreenProps {
  data: AppData;
  onBack: () => void;
  onReset: () => void;
  onDeleteArchive?: (archiveId: string) => void;
}

const methodColor: Record<PaymentMethod, string> = {
  Efectivo: 'bg-emerald-600',
  'Mercado Pago': 'bg-sky-600',
  Transferencia: 'bg-indigo-600',
  Tarjeta: 'bg-rose-600',
  'Cuenta corriente': 'bg-amber-600',
};

export default function CajaScreen({
  data,
  onBack,
  onReset,
  onDeleteArchive,
}: CajaScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [showArchives, setShowArchives] = useState(false);

  const totals = Object.fromEntries(
    PAYMENT_METHODS.map((m) => [
      m,
      data.movements.filter((mv) => mv.method === m).reduce((s, mv) => s + mv.amount, 0),
    ])
  ) as Record<PaymentMethod, number>;

  // Recaudación real de caja (sin cuenta corriente)
  const grandCaja = CAJA_METHODS.reduce((s, m) => s + totals[m], 0);
  const grandAll = PAYMENT_METHODS.reduce((s, m) => s + totals[m], 0);

  return (
    <div className="mx-auto max-w-5xl p-4 pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button onClick={onBack} className="mb-1 font-semibold text-amber-400 hover:underline">
            ← Volver a las mesas
          </button>
          <h1 className="text-3xl font-extrabold text-white">Cierre de caja</h1>
          <p className="text-zinc-400">Recaudación de la jornada actual</p>
        </div>
        <button
          onClick={() => setConfirming(true)}
          className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-bold text-white transition hover:bg-red-500 active:scale-95"
        >
          <RotateCcw className="h-5 w-5" /> Reiniciar Turno
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {PAYMENT_METHODS.map((m) => (
          <div key={m} className="rounded-2xl bg-zinc-900 p-4 ring-1 ring-zinc-800">
            <div
              className={`mb-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${methodColor[m]}`}
            >
              {m}
            </div>
            <div className="text-2xl font-extrabold text-white">{fmt(totals[m])}</div>
            <div className="text-sm text-zinc-500">
              {m === 'Cuenta corriente' ? 'Anotado' : 'Recaudado'}
            </div>
          </div>
        ))}
        <div className="rounded-2xl bg-amber-500 p-4 text-zinc-950">
          <div className="text-xs font-bold uppercase">Total en caja</div>
          <div className="text-2xl font-extrabold">{fmt(grandCaja)}</div>
          <div className="text-xs opacity-80">Sin cuenta corriente</div>
        </div>
      </div>
      {totals['Cuenta corriente'] > 0 && (
        <p className="mt-2 text-sm text-zinc-400">
          Total movimientos (incluye CC): {fmt(grandAll)}. La cuenta corriente no entra en la caja
          física; se gestiona en el apartado Cuenta corriente.
        </p>
      )}

      <h2 className="mb-3 mt-8 text-xl font-bold text-white">Historial de movimientos</h2>
      {data.movements.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-zinc-500">
          Todavía no hay cobros registrados en esta jornada.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl ring-1 ring-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="px-4 py-3">Hora</th>
                <th className="px-4 py-3">Mesa</th>
                <th className="px-4 py-3">Movimiento</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 bg-zinc-950">
              {data.movements.map((mv) => (
                <tr key={mv.id}>
                  <td className="px-4 py-3 text-zinc-400">{mv.time}</td>
                  <td className="px-4 py-3 font-semibold text-white">
                    {mv.tableName}
                    {mv.clientName ? (
                      <span className="block text-xs font-normal text-zinc-500">{mv.clientName}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{mv.type}</td>
                  <td className="px-4 py-3 text-zinc-300">{mv.method}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-400">
                    {fmt(mv.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <button
          onClick={() => setShowArchives((v) => !v)}
          className="mb-3 text-lg font-bold text-white hover:text-amber-400"
        >
          Archivo de noches anteriores ({data.nightArchives.length}){' '}
          {showArchives ? '▾' : '▸'}
        </button>
        {showArchives &&
          (data.nightArchives.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-zinc-500">
              Al reiniciar el turno, el resumen de la noche se guarda acá por al menos 2 semanas.
            </p>
          ) : (
            <div className="space-y-3">
              {data.nightArchives.map((arch) => (
                <div
                  key={arch.id}
                  className="rounded-2xl bg-zinc-900 p-4 ring-1 ring-zinc-800"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-white">{arch.label}</p>
                      <p className="text-xs text-zinc-500">{arch.closedAt}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-xl font-extrabold text-amber-300">
                        {fmt(arch.grandTotal)}
                      </p>
                      {onDeleteArchive && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Borrar "${arch.label}" del archivo?`)) {
                              onDeleteArchive(arch.id);
                            }
                          }}
                          className="rounded-lg bg-zinc-800 p-2 text-zinc-400 transition hover:bg-red-500/20 hover:text-red-400"
                          title="Borrar noche archivada"
                          aria-label="Borrar noche archivada"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {PAYMENT_METHODS.map((m) =>
                      (arch.totalsByMethod[m] ?? 0) > 0 ? (
                        <span
                          key={m}
                          className="rounded-full bg-zinc-800 px-2.5 py-1 text-zinc-300"
                        >
                          {m}: {fmt(arch.totalsByMethod[m] ?? 0)}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="modal-pop w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center">
            <h3 className="mb-2 text-xl font-bold text-white">¿Reiniciar turno?</h3>
            <p className="mb-6 text-zinc-400">
              Se guarda el resumen de esta noche en el archivo (se conserva 2 semanas), se
              reinician las mesas y el historial de la jornada. La carta, promos y cuentas
              corrientes se conservan. Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="flex-1 rounded-xl bg-zinc-800 py-3 font-bold text-white hover:bg-zinc-700"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setConfirming(false);
                  onReset();
                }}
                className="flex-1 rounded-xl bg-red-600 py-3 font-bold text-white hover:bg-red-500"
              >
                Sí, reiniciar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
