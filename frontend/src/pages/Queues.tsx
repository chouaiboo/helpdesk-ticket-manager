import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Empty, PageHead, Skeletons } from '../components/ui';
import type { Queue } from '../types';

export default function Queues() {
  const q = useQuery({ queryKey: ['queues'], queryFn: () => api.queues() as Promise<Queue[]> });
  return (
    <>
      <PageHead title="Queues" subtitle="Open work per assignment group. Select a queue to work it." />
      {q.isLoading && <Skeletons n={4} />}
      {q.data && q.data.length === 0 && (
        <div className="card">
          <Empty title="No queues yet" />
        </div>
      )}
      <div className="grid three">
        {(q.data ?? []).map((queue) => (
          <Link
            key={queue.id}
            to={`/tickets?group_id=${queue.group_id}&scope=open`}
            className="card"
            style={{ textDecoration: 'none', color: 'inherit' }}
            aria-label={`${queue.name} queue, ${queue.open_count} open`}
          >
            <h2 style={{ margin: '0 0 4px' }}>{queue.name}</h2>
            {queue.description && (
              <p className="muted small" style={{ marginTop: 0 }}>
                {queue.description}
              </p>
            )}
            <div className="row" style={{ gap: 18 }}>
              <span>
                <strong style={{ fontSize: 26 }}>{queue.open_count}</strong>{' '}
                <span className="muted small">open</span>
              </span>
              <span>
                <strong style={{ fontSize: 26, color: queue.breached_count ? 'var(--danger)' : undefined }}>
                  {queue.breached_count}
                </strong>{' '}
                <span className="muted small">breached</span>
              </span>
              <span>
                <strong style={{ fontSize: 26 }}>{queue.unassigned_count}</strong>{' '}
                <span className="muted small">unassigned</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
