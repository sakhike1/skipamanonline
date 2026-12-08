import type { SupabaseClient } from '@supabase/supabase-js';
import { skip } from '../lib/skipApi';

export type SupportTicketRow = {
  id: string;
  ticket_number: string;
  user_id: string | null;
  guest_name: string | null;
  guest_email: string | null;
  subject: string;
  body: string;
  category: string;
  status: string;
  priority: string;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export async function fetchSupportTicketsForAdmin(supabase: SupabaseClient): Promise<SupportTicketRow[]> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as SupportTicketRow[];
}

export async function fetchSupportTicketsForUser(supabase: SupabaseClient, userId: string): Promise<SupportTicketRow[]> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as SupportTicketRow[];
}

const API_CATEGORIES = ['general', 'order', 'delivery', 'returns', 'printing', 'account'] as const;
const CATEGORY_ALIASES: Record<string, (typeof API_CATEGORIES)[number]> = { shipping: 'delivery', product: 'general' };

/** Opens a ticket on the Skipaman API. Signed-in customers are recognised by their session; guests need name and email. */
export async function createSupportTicket(payload: {
  guestName?: string;
  guestEmail?: string;
  subject: string;
  body: string;
  category: string;
  orderRef?: string;
}): Promise<{ ticket_number: string; accessToken?: string }> {
  const raw = (payload.category || 'general').toLowerCase();
  const category = (API_CATEGORIES as readonly string[]).includes(raw) ? raw : CATEGORY_ALIASES[raw] ?? 'general';
  const orderDigits = payload.orderRef?.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const r = await skip.post<{ number: number; accessToken?: string }>('/support/tickets', {
    subject: payload.subject,
    message: payload.body,
    category,
    guestName: payload.guestName || undefined,
    guestEmail: payload.guestEmail || undefined,
    orderNumber: orderDigits ? Number(orderDigits) : undefined,
  });
  return { ticket_number: `SKT-${String(r.number).padStart(5, '0')}`, accessToken: r.accessToken };
}

export async function updateSupportTicketAdmin(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<Pick<SupportTicketRow, 'status' | 'priority' | 'admin_notes'>>,
): Promise<void> {
  const { error } = await supabase
    .from('support_tickets')
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}
