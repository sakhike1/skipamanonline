import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import NoticeCard from '../ui/NoticeCard';

interface AdminNotification {
  id: string;
  type: 'info' | 'warning' | 'success' | 'error';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  timestamp: string;
  actionRequired?: boolean;
  actionUrl?: string;
  persistent?: boolean;
}

const AdminNotificationBanner: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [dismissedNotifications, setDismissedNotifications] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Load dismissed notifications from localStorage
    const dismissed = localStorage.getItem('dismissedAdminNotifications');
    if (dismissed) {
      setDismissedNotifications(new Set(JSON.parse(dismissed)));
    }

    if (!supabase) return;

    const sb = supabase;
    const loadLatest = async () => {
      const { data, error } = await sb
        .from('admin_announcements')
        .select('id,title,message,type,priority,action_required,action_url,persistent,created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) return;
      const mapped: AdminNotification[] = (data ?? []).map((row: any) => ({
        id: String(row.id),
        type: (row.type ?? 'info') as AdminNotification['type'],
        title: String(row.title ?? ''),
        message: String(row.message ?? ''),
        priority: (row.priority ?? 'medium') as AdminNotification['priority'],
        timestamp: String(row.created_at ?? new Date().toISOString()),
        actionRequired: Boolean(row.action_required),
        actionUrl: row.action_url ? String(row.action_url) : undefined,
        persistent: Boolean(row.persistent),
      }));

      setNotifications(mapped.filter((n) => !dismissedNotifications.has(n.id)));
    };

    void loadLatest();

    const channel = sb
      .channel('admin-announcements')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'admin_announcements' },
        () => {
          void loadLatest();
        },
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [isAuthenticated, user, dismissedNotifications]);

  const dismissNotification = (notificationId: string, persistent: boolean = false) => {
    if (!persistent) {
      // Add to dismissed set
      const newDismissed = new Set(dismissedNotifications);
      newDismissed.add(notificationId);
      setDismissedNotifications(newDismissed);
      
      // Save to localStorage
      localStorage.setItem('dismissedAdminNotifications', JSON.stringify(Array.from(newDismissed)));
    }

    // Remove from notifications
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  if (!isAuthenticated || notifications.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-3 top-24 z-50 mx-auto flex max-w-xl flex-col gap-2.5">
      <AnimatePresence>
        {notifications.map((notification, index) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ delay: index * 0.1, type: 'spring', stiffness: 300, damping: 30 }}
            className="pointer-events-auto"
          >
            <NoticeCard
              tone={notification.priority === 'urgent' ? 'error' : notification.type}
              title={notification.priority === 'urgent' ? `Urgent: ${notification.title}` : notification.title}
              message={notification.message}
              meta={[notification.actionRequired ? 'Action required' : null, new Date(notification.timestamp).toLocaleString()]
                .filter(Boolean)
                .join(' · ')}
              action={notification.actionUrl ? { to: notification.actionUrl, label: 'Take action' } : undefined}
              onClose={notification.persistent ? undefined : () => dismissNotification(notification.id, notification.persistent)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default AdminNotificationBanner;
