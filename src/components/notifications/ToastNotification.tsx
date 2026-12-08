import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import NoticeCard, { type NoticeTone } from '../ui/NoticeCard';

interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info' | 'order_update' | 'admin_message';
  title: string;
  message: string;
  timestamp: string;
  duration?: number; // Auto-dismiss duration in ms
  actionUrl?: string;
}

interface ToastContainerProps {
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  maxNotifications?: number;
}

const ToastNotification: React.FC<ToastContainerProps> = ({ 
  position = 'top-right',
  maxNotifications = 5
}) => {
  const { user, isAuthenticated } = useAuth();
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    if (!supabase) return;
    const sb = supabase;

    const ordersChannel = sb
      .channel(`toast-orders:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const row = payload.new as { id?: string; status?: string } | null;
          if (!row?.id) return;
          addToast({
            id: `order-${row.id}-${Date.now()}`,
            type: 'order_update',
            title: 'Order Update',
            message: row.status ? `Status: ${row.status}` : 'Order updated',
            timestamp: new Date().toISOString(),
            duration: 8000,
            actionUrl: `/orders/${row.id}`,
          });
        },
      )
      .subscribe();

    const notificationsChannel = sb
      .channel(`toast-notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const row = payload.new as any;
          addToast({
            id: `notification-${String(row?.id ?? Date.now())}`,
            type: row?.type === 'admin_message' ? 'admin_message' : 'info',
            title: String(row?.title ?? 'New Notification'),
            message: String(row?.body ?? row?.message ?? ''),
            timestamp: String(row?.created_at ?? new Date().toISOString()),
            duration: 6000,
          });
        },
      )
      .subscribe();

    const announcementsChannel = sb
      .channel('toast-admin-announcements')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'admin_announcements' },
        (payload) => {
          const row = payload.new as any;
          addToast({
            id: `admin-broadcast-${String(row?.id ?? Date.now())}`,
            type: 'admin_message',
            title: String(row?.title ?? 'Admin Message'),
            message: String(row?.message ?? ''),
            timestamp: String(row?.created_at ?? new Date().toISOString()),
            duration: row?.priority === 'urgent' ? 12000 : 8000,
            actionUrl: row?.action_url ? String(row.action_url) : undefined,
          });
        },
      )
      .subscribe();

    return () => {
      void sb.removeChannel(ordersChannel);
      void sb.removeChannel(notificationsChannel);
      void sb.removeChannel(announcementsChannel);
    };
  }, [isAuthenticated, user]);

  const addToast = (toast: ToastNotification) => {
    setToasts(prev => {
      const newToasts = [toast, ...prev].slice(0, maxNotifications);
      return newToasts;
    });

    // Auto-dismiss after duration
    if (toast.duration && toast.duration > 0) {
      setTimeout(() => {
        removeToast(toast.id);
      }, toast.duration);
    }
  };

  const removeToast = (toastId: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== toastId));
  };

  const toneOf = (type: ToastNotification['type']): NoticeTone =>
    type === 'order_update' ? 'order' : type === 'admin_message' ? 'message' : type;

  const getPositionClasses = () => {
    switch (position) {
      case 'top-left':
        return 'top-4 left-4';
      case 'top-right':
        return 'top-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      default:
        return 'top-4 right-4';
    }
  };

  if (!isAuthenticated || toasts.length === 0) {
    return null;
  }

  return (
    <div className={`fixed ${getPositionClasses()} z-50 w-[calc(100%-2rem)] max-w-sm space-y-2.5`}>
      <AnimatePresence>
        {toasts.map((toast, index) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: position.includes('right') ? 300 : -300, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: position.includes('right') ? 300 : -300, scale: 0.8 }}
            transition={{ delay: index * 0.1, type: 'spring', stiffness: 300, damping: 30 }}
          >
            <NoticeCard
              tone={toneOf(toast.type)}
              title={toast.title}
              message={toast.message}
              meta={new Date(toast.timestamp).toLocaleTimeString()}
              action={toast.actionUrl ? { to: toast.actionUrl, label: 'View' } : undefined}
              duration={toast.duration}
              onClose={() => removeToast(toast.id)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ToastNotification;
