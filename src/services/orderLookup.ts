import { skip } from '../lib/skipApi';

export type OrderLookupResult = {
  found: boolean;
  orderNumber?: string;
  status?: string;
  paymentStatus?: string;
  totalAmount?: number;
  createdAt?: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  shipmentStatus?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  estimatedDelivery?: string | null;
  error?: string;
};

/** "SKP-00012" or "12" -> "12" (the API uses the plain order number). */
const orderDigits = (ref: string) => ref.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
const refFor = (n: number | string) => `SKP-${String(n).padStart(5, '0')}`;

type ApiOrderLike = {
  number: number;
  status: string;
  totalCents: number;
  createdAt: string;
  courier?: string | null;
  trackingNumber?: string | null;
  estimatedDeliveryTo?: string | null;
};

function fromApi(o: ApiOrderLike): OrderLookupResult {
  return {
    found: true,
    orderNumber: refFor(o.number),
    status: o.status,
    paymentStatus: o.status === 'PENDING_PAYMENT' ? 'unpaid' : o.status === 'CANCELLED' ? 'cancelled' : 'paid',
    totalAmount: o.totalCents / 100,
    createdAt: o.createdAt,
    trackingNumber: o.trackingNumber ?? null,
    carrier: o.courier ?? null,
    shipmentStatus: null,
    shippedAt: null,
    deliveredAt: null,
    estimatedDelivery: o.estimatedDeliveryTo ?? null,
  };
}

/** Public lookup: needs the order number and the email used at checkout. */
export async function lookupOrderByReference(orderNumber: string, email: string): Promise<OrderLookupResult> {
  const number = orderDigits(orderNumber);
  if (!number) return { found: false };
  try {
    const r = await skip.get<{ found: boolean } & Partial<ApiOrderLike>>('/orders/lookup', { number, email: email.trim() }, false);
    return r.found ? fromApi(r as ApiOrderLike) : { found: false };
  } catch (e) {
    return { found: false, error: e instanceof Error ? e.message : 'Lookup failed' };
  }
}

export type UserOrderSummary = {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
};

export async function fetchUserOrdersForChat(limit = 5): Promise<UserOrderSummary[]> {
  const rows = await skip.get<Array<ApiOrderLike & { id: string }>>('/orders');
  return rows.slice(0, limit).map((o) => ({
    id: o.id,
    orderNumber: refFor(o.number),
    status: o.status,
    total: o.totalCents / 100,
    createdAt: o.createdAt,
  }));
}

export async function lookupOrderForSignedInUser(orderNumber: string): Promise<OrderLookupResult> {
  const number = Number(orderDigits(orderNumber));
  if (!number) return { found: false };
  try {
    const rows = await skip.get<ApiOrderLike[]>('/orders');
    const hit = rows.find((o) => o.number === number);
    return hit ? fromApi(hit) : { found: false };
  } catch (e) {
    return { found: false, error: e instanceof Error ? e.message : 'Lookup failed' };
  }
}

export function formatOrderStatusMessage(result: OrderLookupResult): string {
  if (!result.found) {
    return 'We couldn’t find an order with that reference and email. Double-check your SKP reference and the email used at checkout, or contact us on WhatsApp.';
  }

  const lines = [
    `Order ${result.orderNumber}`,
    `Status: ${(result.status ?? '').replace(/_/g, ' ')}`,
    `Payment: ${(result.paymentStatus ?? '').replace(/_/g, ' ')}`,
    `Total: R${(result.totalAmount ?? 0).toFixed(2)}`,
    `Placed: ${result.createdAt ? new Date(result.createdAt).toLocaleDateString() : '—'}`,
  ];

  if (result.trackingNumber) {
    lines.push(`Tracking: ${result.trackingNumber}`);
  }
  if (result.carrier) {
    lines.push(`Carrier: ${result.carrier}`);
  }
  if (result.shippedAt) {
    lines.push(`Shipped: ${new Date(result.shippedAt).toLocaleString()}`);
  }
  if (result.deliveredAt) {
    lines.push(`Delivered: ${new Date(result.deliveredAt).toLocaleString()}`);
  }

  return lines.join('\n');
}
