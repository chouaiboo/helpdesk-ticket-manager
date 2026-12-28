import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from './icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

interface Notif {
  id: number; type: string; title: string; body: string | null;
  ticket_id: number | null; ticket_number: string | null;
  read: boolean; created_at: string;
}

const ICONS: Record<string, string> = {
  'ticket.assigned': '➜', 'ticket.comment': '💬', 'ticket.resolved': '✓',
  'ticket.closed': '✓', 'ticket.sla_breached': '⚠',
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications() as Promise<{ data: Notif[]; unread: number }>,
    refetchInterval: 30000,
  });
  const readOne = useMutation({
    mutationFn: (id: number) => api.readNotification(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const readAll = useMutation({
    mutationFn: () => api.readAllNotifications(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  const unread = q.data?.unread ?? 0;
  const items = q.data?.data ?? [];
  return (
    <div ref={boxRef} style={{ position: 'relative' }}>
      <button type="button" className="btn secondary small" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open} onClick={() => setOpen(!open)} style={{ position: 'relative' }}>
        <Icon name="bell" size={19} />
        {unread > 0 && (
          <span aria-hidden style={{
            position: 'absolute', top: -6, right: -6, background: '#c62828', color: '#fff',
            borderRadius: 999, fontSize: 11, fontWeight: 800, minWidth: 18, height: 18,
            display: 'grid', placeItems: 'center', padding: '0 4px',
          }}>{unread > 9 ? '9+' : unread}</span>
        )}
      </button>
      {open && (
        <div className="card" role="dialog" aria-label="Notifications" style={{
          position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 'min(360px, 88vw)',
          zIndex: 60, padding: 10, maxHeight: '70vh', overflowY: 'auto',
        }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="btn ghost small" onClick={() => readAll.mutate()}>Mark all read</button>
            )}
          </div>
          {items.length === 0 && <p className="muted small" style={{ margin: '10px 4px' }}>
            Nothing yet. Assignments, comments and SLA breaches will land here.</p>}
          {items.map((n) => (
            <button key={n.id} type="button" className="btn ghost" style={{
              display: 'flex', gap: 10, width: '100%', textAlign: 'left', alignItems: 'flex-start',
              padding: '10px 8px', opacity: n.read ? 0.65 : 1,
            }} onClick={() => {
              if (!n.read) readOne.mutate(n.id);
              setOpen(false);
              if (n.ticket_id) navigate(`/tickets/${n.ticket_id}`);
            }}>
              <span aria-hidden>{ICONS[n.type] ?? '•'}</span>
              <span style={{ flex: 1 }}>
                <span style={{ fontWeight: n.read ? 500 : 800 }}>{n.title}</span>
                {n.body && <span className="muted small" style={{ display: 'block' }}>{n.body}</span>}
                <span className="muted small" style={{ display: 'block' }}>
                  {new Date(n.created_at).toLocaleString()}{n.read ? '' : ' · unread'}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
