import type { PrintData } from '@/types';
import { fmt } from '@/lib/utils';

export default function Ticket({ data }: { data: PrintData }) {
  return (
    <div className="ticket">
      <div className="ticket-logo-wrap">
        <img
          src="/file_00000000925c720e94d6d9b902a5d5f3.png"
          alt="Chido Bar"
          className="ticket-logo"
        />
      </div>
      <h1>CHIDO BAR</h1>
      <div className="sep" />
      <table>
        <tbody>
          <tr>
            <td className="meta">Fecha:</td>
            <td className="meta" colSpan={2}>
              {data.time}
            </td>
          </tr>
          <tr>
            <td className="meta">Mesa:</td>
            <td className="meta" colSpan={2}>
              {data.tableName}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="sep" />
      <table>
        <thead>
          <tr>
            <th>Cant</th>
            <th>Descripcion</th>
            <th className="r">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((it) => (
            <tr key={it.id}>
              <td style={{ verticalAlign: 'top' }}>{it.qty}</td>
              <td>
                {it.nombre}
                {it.esPromoGratis && (
                  <div style={{ fontSize: 10, fontWeight: 700 }}>PROMO 2x1</div>
                )}
                {it.descuentoPct != null && it.descuentoPct > 0 && (
                  <div style={{ fontSize: 10 }}>Desc. {it.descuentoPct}%</div>
                )}
                {it.nota && (
                  <div style={{ fontSize: 10 }}>{it.nota}</div>
                )}
              </td>
              <td className="r">{fmt(it.precio * it.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sep" />
      <table>
        <tbody>
          {data.subtotal != null && data.descuentoMesaPct != null && data.descuentoMesaPct > 0 && (
            <>
              <tr>
                <td className="meta">Subtotal</td>
                <td className="meta r">{fmt(data.subtotal)}</td>
              </tr>
              <tr>
                <td className="meta">Desc. mesa {data.descuentoMesaPct}%</td>
                <td className="meta r">-{fmt(data.subtotal - data.total)}</td>
              </tr>
            </>
          )}
          <tr>
            <td className="total">TOTAL</td>
            <td className="total r">{fmt(data.total)}</td>
          </tr>
        </tbody>
      </table>
      {data.payments.length > 0 && (
        <>
          <div className="sep" />
          <table>
            <thead>
              <tr>
                <th colSpan={2}>PAGOS</th>
              </tr>
            </thead>
            <tbody>
              {data.payments.map((p, i) => (
                <tr key={i}>
                  <td className="paid-line">
                    {p.method}
                    {p.clientName ? ` (${p.clientName})` : ''}
                  </td>
                  <td className="paid-line r">{fmt(p.amount)}</td>
                </tr>
              ))}
              <tr>
                <td className="paid-line">TOTAL ABONADO</td>
                <td className="paid-line r">{fmt(data.paid)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
      <div className="sep" />
      {data.saldo <= 0 ? (
        <table>
          <tbody>
            <tr>
              <td className="total">*** PAGADO ***</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <table>
          <tbody>
            <tr>
              <td className="total">SALDO RESTANTE</td>
              <td className="total r">{fmt(data.saldo)}</td>
            </tr>
          </tbody>
        </table>
      )}
      <div className="sep" />
      <table>
        <tbody>
          <tr>
            <td className="meta" style={{ textAlign: 'center' }}>
              ¡Gracias por venir!
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
