import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Avatar, ConfirmDialog, Empty, PageHead, Skeletons } from '../components/ui';
import { Time, useApp } from '../hooks/app';
import type { KbArticle, KbComment } from '../types';

const stateBadge = (s: string) =>
  s === 'published' ? (
    <span className="badge ok">Published</span>
  ) : s === 'in_review' ? (
    <span className="badge near">In review</span>
  ) : (
    <span className="badge state">Draft</span>
  );

export function KbList() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const q = useQuery({
    queryKey: ['kb', search, category],
    queryFn: () => api.kbList(search, category) as Promise<KbArticle[]>,
  });
  const cats = [...new Set((q.data ?? []).map((a) => a.category))];
  return (
    <>
      <PageHead
        title="Knowledge base"
        subtitle="Guides and fixes, searchable and linkable to tickets."
        actions={
          <Link className="btn" to="/kb/new">
            + New article
          </Link>
        }
      />
      <section className="card" style={{ marginBottom: 16 }} aria-label="Search knowledge">
        <div className="filter-bar">
          <div className="field grow">
            <label htmlFor="kb-search">Search articles</label>
            <input
              id="kb-search"
              data-search-input
              className="input"
              type="search"
              value={search}
              placeholder="e.g. VPN, password, MFA…"
              onChange={(e) => setParams({ search: e.target.value, ...(category ? { category } : {}) })}
            />
          </div>
          <div className="field">
            <label htmlFor="kb-cat">Category</label>
            <select
              id="kb-cat"
              className="input"
              value={category}
              onChange={(e) =>
                setParams({
                  ...(search ? { search } : {}),
                  ...(e.target.value ? { category: e.target.value } : {}),
                })
              }
            >
              <option value="">All categories</option>
              {[
                'Access',
                'Network',
                'Software',
                'Hardware',
                'Workplace',
                'Process',
                ...cats.filter(
                  (c) => !['Access', 'Network', 'Software', 'Hardware', 'Workplace', 'Process'].includes(c),
                ),
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </section>
      {q.isLoading && <Skeletons n={5} />}
      {q.data && q.data.length === 0 && (
        <div className="card">
          <Empty title="No articles match" hint="Try another search, or write the article." />
        </div>
      )}
      <div className="grid two">
        {(q.data ?? []).map((a) => (
          <Link
            key={a.id}
            to={`/kb/${a.id}`}
            className="card"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div className="spread">
              <span className="muted small">
                {a.number ?? `KB${a.id}`} · {a.category}
              </span>
              {stateBadge(a.state)}
            </div>
            <h2 style={{ margin: '8px 0 4px', fontSize: 19 }}>{a.title}</h2>
            <p className="muted small" style={{ margin: 0 }}>
              By {a.author.name} · {a.views} views · updated <Time iso={a.updated_at} />
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}

export function KbDetail() {
  const { id } = useParams();
  const articleId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast, user } = useApp();
  const [comment, setComment] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const q = useQuery({
    queryKey: ['kb-article', articleId],
    queryFn: () => api.kbGet(articleId) as Promise<KbArticle>,
  });
  const comments = useQuery({
    queryKey: ['kb-comments', articleId],
    queryFn: () => api.kbComments(articleId) as Promise<KbComment[]>,
  });
  const onErr = (e: unknown) => toast(e instanceof Error ? e.message : 'Action failed', 'error');
  const addComment = useMutation({
    mutationFn: () => api.kbAddComment(articleId, comment),
    onSuccess: () => {
      setComment('');
      qc.invalidateQueries({ queryKey: ['kb-comments', articleId] });
    },
    onError: onErr,
  });
  const flag = useMutation({
    mutationFn: () => api.kbFlag(articleId),
    onSuccess: () => toast('Thanks — flagged for review'),
    onError: onErr,
  });
  const link = useMutation({
    mutationFn: () => api.kbLink(articleId, Number(ticketId)),
    onSuccess: () => {
      toast('Article linked to ticket');
      setTicketId('');
      qc.invalidateQueries({ queryKey: ['kb-article', articleId] });
    },
    onError: onErr,
  });
  const del = useMutation({
    mutationFn: () => api.kbDelete(articleId),
    onSuccess: () => {
      toast('Article deleted');
      navigate('/kb');
    },
    onError: onErr,
  });
  if (q.isLoading) return <Skeletons n={5} />;
  if (!q.data)
    return (
      <div className="card">
        <Empty title="Article not found" />
      </div>
    );
  const a = q.data;
  return (
    <>
      <PageHead
        title={a.title}
        subtitle={`${a.number ?? ''} · ${a.category} · by ${a.author.name} · ${a.views} views`}
        actions={
          <>
            {stateBadge(a.state)}
            {user?.role !== 'end_user' && (
              <Link className="btn secondary small" to={`/kb/${a.id}/edit`}>
                Edit
              </Link>
            )}
            {user?.role === 'admin' && (
              <button className="btn danger small" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            )}
          </>
        }
      />
      <div className="detail-grid">
        <div className="grid">
          <article className="card" aria-label="Article body">
            {a.body.split('\n').map((line, i) =>
              line.startsWith('## ') ? (
                <h2 key={i}>{line.slice(3)}</h2>
              ) : line.trim() ? (
                <p key={i} style={{ whiteSpace: 'pre-wrap' }}>
                  {line}
                </p>
              ) : null,
            )}
          </article>
          <section className="card" aria-label="Comments">
            <h2 style={{ marginTop: 0 }}>Comments</h2>
            {(comments.data ?? []).map((c) => (
              <div key={c.id} className="activity-item customer">
                <div className="row">
                  <Avatar name={c.author.name} />
                  <strong>{c.author.name}</strong>
                  <span className="muted small">
                    <Time iso={c.created_at} />
                  </span>
                </div>
                <p style={{ margin: '6px 0 0' }}>{c.body}</p>
              </div>
            ))}
            {(comments.data ?? []).length === 0 && <p className="muted">No comments yet.</p>}
            <form
              className="grid"
              style={{ marginTop: 14 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (comment.trim()) addComment.mutate();
              }}
            >
              <div className="field">
                <label htmlFor="kb-comment">Add a comment</label>
                <textarea
                  id="kb-comment"
                  className="input"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>
              <div>
                <button className="btn" type="submit" disabled={addComment.isPending}>
                  Comment
                </button>
              </div>
            </form>
          </section>
        </div>
        <div className="grid">
          <section className="card" aria-label="Link to ticket">
            <h2 style={{ marginTop: 0 }}>Use on a ticket</h2>
            <div className="field">
              <label htmlFor="link-ticket">Ticket ID</label>
              <input
                id="link-ticket"
                className="input"
                inputMode="numeric"
                value={ticketId}
                onChange={(e) => setTicketId(e.target.value)}
                placeholder="e.g. 42"
              />
            </div>
            <button
              className="btn"
              style={{ marginTop: 12 }}
              disabled={!ticketId || link.isPending}
              onClick={() => link.mutate()}
            >
              Link article
            </button>
            {(a.linked_ticket_ids ?? []).length > 0 && (
              <p className="small">
                Linked to:{' '}
                {(a.linked_ticket_ids ?? []).map((tid) => (
                  <span key={tid}>
                    <Link to={`/tickets/${tid}`}>#{tid}</Link>{' '}
                  </span>
                ))}
              </p>
            )}
          </section>
          <section className="card" aria-label="Feedback">
            <h2 style={{ marginTop: 0 }}>Feedback</h2>
            <p className="muted small">Out of date or unclear? Flag it and the knowledge team will review.</p>
            <button className="btn secondary" disabled={flag.isPending} onClick={() => flag.mutate()}>
              ⚑ Flag article
            </button>
          </section>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this article?"
        body="This removes the article from the knowledge base."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          del.mutate();
        }}
      />
    </>
  );
}

export function KbEditor() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const { toast } = useApp();
  const existing = useQuery({
    queryKey: ['kb-article', Number(id)],
    enabled: editing,
    queryFn: () => api.kbGet(Number(id)) as Promise<KbArticle>,
  });
  const [form, setForm] = useState<{ title: string; body: string; category: string; state: string } | null>(
    null,
  );
  const values =
    form ??
    (existing.data
      ? {
          title: existing.data.title,
          body: existing.data.body,
          category: existing.data.category,
          state: existing.data.state,
        }
      : { title: '', body: '', category: 'Software', state: 'draft' });
  const set = (k: string, v: string) => setForm({ ...values, [k]: v });
  const save = useMutation({
    mutationFn: () =>
      (editing ? api.kbUpdate(Number(id), values) : api.kbCreate(values)) as Promise<KbArticle>,
    onSuccess: (a) => {
      toast(editing ? 'Article saved' : 'Article created');
      navigate(`/kb/${a.id}`);
    },
    onError: (e) => toast(e instanceof Error ? e.message : 'Save failed', 'error'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };
  if (editing && existing.isLoading) return <Skeletons n={4} />;
  return (
    <>
      <PageHead title={editing ? 'Edit article' : 'New article'} subtitle="Draft → in review → published." />
      <form className="card grid" onSubmit={submit} aria-label="Article editor">
        <div className="field">
          <label htmlFor="kb-title">Title</label>
          <input
            id="kb-title"
            className="input"
            required
            value={values.title}
            onChange={(e) => set('title', e.target.value)}
          />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="kb-cat2">Category</label>
            <select
              id="kb-cat2"
              className="input"
              value={values.category}
              onChange={(e) => set('category', e.target.value)}
            >
              {['Access', 'Network', 'Software', 'Hardware', 'Workplace', 'Process', 'General'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="kb-state">State</label>
            <select
              id="kb-state"
              className="input"
              value={values.state}
              onChange={(e) => set('state', e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="in_review">In review</option>
              <option value="published">Published</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="kb-body">Body (plain text; ## for headings)</label>
          <textarea
            id="kb-body"
            className="input"
            style={{ minHeight: 240 }}
            required
            value={values.body}
            onChange={(e) => set('body', e.target.value)}
          />
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save article'}
          </button>
        </div>
      </form>
    </>
  );
}
