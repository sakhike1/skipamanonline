import React, { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { ACTION_LABEL, adminApi, day, rand, STATUS_LABEL, type OrderStatus } from '../../services/adminApi';
import { Badge, card, field, PageTitle, pillDark, pillLight, Status, useLoad } from '../../components/admin/ui';
import { useToast } from '../../components/ui/ToastProvider';

const STAGES: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'IN_PRODUCTION', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

/** Steps that are hard to take back ask first. */
const CONFIRM: Partial<Record<OrderStatus, string>> = {
  PAID: 'Only confirm if the money has reached you. Stock will be reduced.',
  CANCELLED: 'Cancel this order? This cannot be undone. Refunds are not sent automatically.',
};

const AdminOrderDetailPage: React.FC = () => {
  const { orderId = '' } = useParams();
  const load = useCallback(() => adminApi.order(orderId), [orderId]);
  const { data: order, error, reload } = useLoad(load);
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<OrderStatus | null>(null);
  const [courier, setCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [note, setNote] = useState('');

  const move = async (status: OrderStatus) => {
    if (status === 'SHIPPED' && (!courier.trim() || !trackingNumber.trim())) {
      showToast('Add the courier and tracking number first.', 'warning');
      return;
    }
    setBusy(true);
    try {
      await adminApi.moveOrder(orderId, {
        status,
        note: note.trim() || undefined,
        ...(status === 'SHIPPED'
          ? { courier: courier.trim(), trackingNumber: trackingNumber.trim(), trackingUrl: trackingUrl.trim() || undefined }
          : {}),
      });
      showToast(`Order is now: ${STATUS_LABEL[status]}.`, 'success');
      setNote('');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not update the order.', 'error');
    } finally {
      setAsking(null);
      await reload();
      setBusy(false);
    }
  };

  const back = (
    <Link to="/admin/orders" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#6b4a7a] hover:text-[#211527]">
      <ArrowLeft size={16} aria-hidden />
      All orders
    </Link>
  );

  if (!order)
    return (
      <>
        {back}
        <Status error={error} loading={!error} onRetry={reload} />
      </>
    );

  const forward = order.next.filter((s) => s !== 'CANCELLED');
  const reached = STAGES.indexOf(order.status);

  return (
    <>
      {back}
      <PageTitle title={`Order #${order.number}`} hint={`Placed ${day(order.createdAt)}`}>
        <Badge status={order.status} />
      </PageTitle>
      <Status error={error} loading={false} onRetry={reload} />

      {order.status !== 'CANCELLED' && (
        <ol className={`${card} mb-4 flex gap-2 overflow-x-auto`} aria-label="Progress">
          {STAGES.map((s, i) => (
            <li key={s} className="min-w-[6.5rem] flex-1" aria-current={s === order.status ? 'step' : undefined}>
              <span className={`block h-2 rounded-full ${i <= reached ? 'bg-[#5b3df5]' : 'bg-[#eeebf0]'}`} />
              <span className={`mt-2 flex items-center gap-1 text-xs ${i <= reached ? 'font-bold' : 'text-[#6b5a73]'}`}>
                {i < reached && <Check size={12} aria-hidden />}
                {STATUS_LABEL[s]}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          <section className={card}>
            <h2 className="text-lg font-bold">Items</h2>
            <ul className="mt-3 divide-y divide-[#211527]/[0.07]">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  {i.variant?.product.imageUrls[0] && (
                    <img src={i.variant.product.imageUrls[0]} alt="" className="h-14 w-14 rounded-2xl bg-[#f4f1f6] object-cover" />
                  )}
                  <span className="mr-auto min-w-0">
                    <span className="block font-semibold">{i.nameSnapshot}</span>
                    <span className="text-xs text-[#6b5a73]">
                      {i.quantity} × {rand(i.unitCents)}
                    </span>
                    {i.artworkUrl && /^https?:\/\//.test(i.artworkUrl) && (
                      <a href={i.artworkUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-xs font-semibold text-[#5b3df5] underline">
                        View artwork
                      </a>
                    )}
                  </span>
                  <span className="font-bold tabular-nums">{rand(i.quantity * i.unitCents)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-[#211527]/10 pt-3 text-sm">
              {[
                ['Shipping', order.shippingCents],
                ['Referral discount', -order.discountCents],
                ['Store credit', -order.creditUsedCents],
              ]
                .filter(([, v]) => v !== 0)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between text-[#6b5a73]">
                    <dt>{k}</dt>
                    <dd className="tabular-nums">{rand(v as number)}</dd>
                  </div>
                ))}
              <div className="flex justify-between text-lg font-black">
                <dt>Total</dt>
                <dd className="tabular-nums">{rand(order.totalCents)}</dd>
              </div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold">History</h2>
            <ol className="mt-3 space-y-3">
              {[...order.history].reverse().map((h) => (
                <li key={h.id} className="flex flex-wrap items-baseline gap-2 text-sm">
                  <span className="font-semibold">{STATUS_LABEL[h.status]}</span>
                  {h.note && <span className="text-[#6b5a73]">{h.note}</span>}
                  <span className="ml-auto text-xs text-[#6b5a73]">{new Date(h.createdAt).toLocaleString('en-ZA')}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-4">
          <section className={card} aria-label="Process this order">
            <h2 className="text-lg font-bold">Next step</h2>
            {order.next.length === 0 && <p className="mt-2 text-sm text-[#6b5a73]">This order is finished.</p>}

            {forward.includes('SHIPPED') && (
              <div className="mt-3 space-y-2">
                <input className={field} value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier" aria-label="Courier" />
                <input className={field} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Tracking number" aria-label="Tracking number" />
                <input className={field} type="url" value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} placeholder="Tracking link (optional)" aria-label="Tracking link" />
              </div>
            )}

            {order.next.length > 0 && (
              <>
                <input className={`${field} mt-3`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Note for the history (optional)" aria-label="Note" />
                {asking ? (
                  <div className="mt-3 rounded-[1.25rem] bg-[#fff0d6] p-4" role="alertdialog" aria-label="Please confirm">
                    <p className="text-sm font-semibold text-[#7a4a00]">{CONFIRM[asking]}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={busy} onClick={() => void move(asking)} className={pillDark}>
                        Yes, {ACTION_LABEL[asking].toLowerCase()}
                      </button>
                      <button type="button" disabled={busy} onClick={() => setAsking(null)} className={pillLight}>
                        Go back
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {forward.map((s, i) => (
                      <button key={s} type="button" disabled={busy} onClick={() => (CONFIRM[s] ? setAsking(s) : void move(s))} className={`${i === 0 ? pillDark : pillLight} w-full py-3`}>
                        {ACTION_LABEL[s]}
                      </button>
                    ))}
                    {order.next.includes('CANCELLED') && (
                      <button type="button" disabled={busy} onClick={() => setAsking('CANCELLED')} className="mt-1 text-sm font-semibold text-red-700 underline underline-offset-4">
                        Cancel order
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold">Customer</h2>
            <p className="mt-2 font-semibold">{order.user.name}</p>
            <a href={`mailto:${order.user.email}`} className="block break-all text-sm text-[#5b3df5] underline">
              {order.user.email}
            </a>
            <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#6b4a7a]">Deliver to</h3>
            <address className="mt-1 text-sm not-italic leading-6">
              {order.shipName} · {order.shipPhone}
              <br />
              {order.shipLine1}, {order.shipSuburb}
              <br />
              {order.shipCity}, {order.shipProvince}, {order.shipPostalCode}
            </address>
            {order.courier && (
              <p className="mt-4 text-sm">
                <span className="font-semibold">{order.courier}</span> {order.trackingNumber}
                {order.trackingUrl && /^https?:\/\//.test(order.trackingUrl) && (
                  <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-[#5b3df5] underline">
                    Track
                  </a>
                )}
              </p>
            )}
            {order.payments.map((p) => (
              <p key={p.id} className="mt-3 text-xs text-[#6b5a73]">
                Payment {p.status.toLowerCase()} · {rand(p.amountCents)}
                {p.providerRef ? ` · PayFast ${p.providerRef}` : ''}
              </p>
            ))}
          </section>
        </div>
      </div>
    </>
  );
};

export default AdminOrderDetailPage;
