// Admin screens talk to the Skipaman backend. The backend decides which order stages are allowed.
import { skip } from '../lib/skipApi';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'IN_PRODUCTION'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type AdminOrder = {
  id: string;
  number: number;
  status: OrderStatus;
  next: OrderStatus[];
  totalCents: number;
  shippingCents: number;
  discountCents: number;
  creditUsedCents: number;
  createdAt: string;
  shipName: string;
  shipPhone: string;
  shipLine1: string;
  shipSuburb: string;
  shipCity: string;
  shipProvince: string;
  shipPostalCode: string;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  user: { name: string; email: string; phone: string | null };
  items: Array<{
    id: string;
    nameSnapshot: string;
    quantity: number;
    unitCents: number;
    artworkUrl: string | null;
    variant?: { product: { imageUrls: string[] } };
  }>;
};

export type AdminOrderDetail = AdminOrder & {
  history: Array<{ id: string; status: OrderStatus; note: string | null; createdAt: string }>;
  payments: Array<{ id: string; status: string; amountCents: number; providerRef: string | null }>;
};

export type DesignRequest = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  summary: string;
  designLink: string | null;
  files?: Array<{ label: string; url: string }>;
  status: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  number: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  category: string;
  orderNumber: number | null;
  status: string;
  createdAt: string;
};

export type Subscriber = { id: string; email: string; source: string | null; active: boolean; createdAt: string };

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  imageUrls: string[];
  active: boolean;
  featured: boolean;
  variants: Array<{ id: string; size: string; color: string; stock: number }>;
  school: { name: string } | null;
};
export type ProductDetails = Pick<AdminProduct, 'name' | 'description' | 'category' | 'priceCents' | 'imageUrls' | 'active' | 'featured'>;
export type StockRow = { size: string; color: string; stock: number };

export const adminApi = {
  products: () => skip.get<AdminProduct[]>('/admin/products'),
  createProduct: async (body: ProductDetails & { slug: string; variants: StockRow[] }) => {
    // Creating does not take `active`; a hidden product is switched off right after
    const { active, ...rest } = body;
    const made = await skip.post<{ id: string }>('/admin/products', rest);
    if (!active) await skip.patch(`/admin/products/${made.id}`, { active });
  },
  updateProduct: (id: string, body: ProductDetails) => skip.patch(`/admin/products/${id}`, body),
  setStock: (id: string, variants: StockRow[]) => skip.put(`/admin/products/${id}/variants`, { variants }),
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return skip.post<{ url: string }>('/uploads', form);
  },
  orders: () => skip.get<AdminOrder[]>('/admin/orders'),
  order: (id: string) => skip.get<AdminOrderDetail>(`/admin/orders/${id}`),
  moveOrder: (id: string, body: { status: OrderStatus; note?: string; courier?: string; trackingNumber?: string; trackingUrl?: string }) =>
    skip.patch(`/admin/orders/${id}/status`, body),
  designRequests: () => skip.get<DesignRequest[]>('/admin/design-requests'),
  setDesignStatus: (id: string, status: string) => skip.patch(`/admin/design-requests/${id}`, { status }),
  tickets: () => skip.get<Ticket[]>('/admin/tickets'),
  setTicketStatus: (id: string, status: string) => skip.patch(`/admin/tickets/${id}`, { status }),
  subscribers: () => skip.get<Subscriber[]>('/admin/subscribers'),
  setSubscribed: (id: string, active: boolean) => skip.patch(`/admin/subscribers/${id}`, { active }),
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Awaiting payment',
  PAID: 'Paid',
  IN_PRODUCTION: 'In production',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** What the button that moves an order to this stage says. */
export const ACTION_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Await payment',
  PAID: 'Confirm payment',
  IN_PRODUCTION: 'Start production',
  PACKED: 'Mark as packed',
  SHIPPED: 'Mark as shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Mark as delivered',
  CANCELLED: 'Cancel order',
};

export const rand = (cents: number) => `R${(cents / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
/** Orders that have been paid for and not cancelled. */
export const isSale = (o: AdminOrder) => o.status !== 'PENDING_PAYMENT' && o.status !== 'CANCELLED';
