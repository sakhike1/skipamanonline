import type { SupabaseClient } from '@supabase/supabase-js';
import { skip } from '../lib/skipApi';

export type DesignRequestRow = {
  id: string;
  request_number: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  budget: string | null;
  timeline: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export async function fetchDesignRequestsForAdmin(supabase: SupabaseClient): Promise<DesignRequestRow[]> {
  const { data, error } = await supabase
    .from('design_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as DesignRequestRow[];
}

export async function updateDesignRequestAdmin(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<Pick<DesignRequestRow, 'status' | 'admin_notes'>>,
): Promise<void> {
  const { error } = await supabase
    .from('design_requests')
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}

/** Sends a design brief to the Skipaman API. The brief fields are folded into the summary the team reads. */
export async function insertDesignRequest(payload: {
  name: string;
  email: string;
  title: string;
  description: string;
  category: string;
  budget?: string;
  timeline?: string;
}): Promise<{ id: string; request_number: string }> {
  const summary = [
    payload.title,
    payload.description,
    `Category: ${payload.category}`,
    payload.budget ? `Budget: ${payload.budget}` : null,
    payload.timeline ? `Timeline: ${payload.timeline}` : null,
  ]
    .filter(Boolean)
    .join('\n\n');
  const r = await skip.post<{ id: string; reference?: string }>('/design-requests', { name: payload.name, email: payload.email, summary });
  return { id: r.id, request_number: r.reference ?? `DRQ-${r.id.slice(-6).toUpperCase()}` };
}
