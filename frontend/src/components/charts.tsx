// Hand-rolled accessible SVG charts. Each segment is a real button for drill-down.
export function BarChart({
  data,
  onSelect,
  colors,
}: {
  data: { label: string; value: number; key: string }[];
  onSelect?: (key: string) => void;
  colors?: string[];
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="grid" style={{ gap: 10 }} role="list" aria-label="Bar chart">
      {data.map((d, i) => (
        <button
          key={d.key}
          type="button"
          role="listitem"
          onClick={() => onSelect?.(d.key)}
          aria-label={`${d.label}: ${d.value}. Activate to view tickets.`}
          style={{
            display: 'grid',
            gridTemplateColumns: '118px 1fr 44px',
            gap: 10,
            alignItems: 'center',
            background: 'none',
            border: 'none',
            cursor: onSelect ? 'pointer' : 'default',
            textAlign: 'left',
            padding: 2,
          }}
        >
          <span
            className="small"
            style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {d.label}
          </span>
          <span className="progress" aria-hidden="true">
            <span
              style={{
                display: 'block',
                height: '100%',
                width: `${(d.value / max) * 100}%`,
                background: colors?.[i % colors.length] ?? 'var(--accent)',
                borderRadius: 999,
              }}
            />
          </span>
          <strong>{d.value}</strong>
        </button>
      ))}
    </div>
  );
}
const DONUT_COLORS = ['#0f6b5c', '#175cd3', '#dc6803', '#9a5b00', '#067647', '#5b6b7a', '#b42318'];
export function DonutChart({
  data,
  onSelect,
}: {
  data: { label: string; value: number; key: string }[];
  onSelect?: (key: string) => void;
}) {
  const total = Math.max(
    1,
    data.reduce((s, d) => s + d.value, 0),
  );
  const r = 62;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="row" style={{ alignItems: 'center' }}>
      <svg
        width="168"
        height="168"
        viewBox="0 0 168 168"
        role="img"
        aria-label={`Donut chart, total ${total}`}
      >
        <circle cx="84" cy="84" r={r} fill="none" stroke="var(--surface2)" strokeWidth="24" />
        {data.map((d, i) => {
          const frac = d.value / total;
          const dash = frac * c;
          const el = (
            <circle
              key={d.key}
              cx="84"
              cy="84"
              r={r}
              fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth="24"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 84 84)"
            >
              <title>{`${d.label}: ${d.value}`}</title>
            </circle>
          );
          offset += dash;
          return el;
        })}
        <text x="84" y="80" textAnchor="middle" fontSize="26" fontWeight="800" fill="var(--text)">
          {total}
        </text>
        <text x="84" y="100" textAnchor="middle" fontSize="12" fill="var(--muted)">
          open
        </text>
      </svg>
      <div className="grid" style={{ gap: 6 }}>
        {data.map((d, i) => (
          <button
            key={d.key}
            type="button"
            onClick={() => onSelect?.(d.key)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 2 }}
            aria-label={`${d.label}: ${d.value}. Activate to view tickets.`}
          >
            <span className="dot" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            {d.label} <strong>{d.value}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
export function TrendChart({ data }: { data: { date: string; created: number; resolved: number }[] }) {
  const w = 640;
  const h = 210;
  const pad = 34;
  const max = Math.max(2, ...data.flatMap((d) => [d.created, d.resolved]));
  const x = (i: number) => pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2);
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const line = (key: 'created' | 'resolved') =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d[key])}`).join(' ');
  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width="100%"
        role="img"
        aria-label={`Trend: created versus resolved over ${data.length} days`}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={w - pad} y1={y(max * f)} y2={y(max * f)} stroke="var(--border)" />
            <text x={6} y={y(max * f) + 4} fontSize="11" fill="var(--muted)">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        <path d={line('created')} fill="none" stroke="#175cd3" strokeWidth="2.5" />
        <path d={line('resolved')} fill="none" stroke="#0f6b5c" strokeWidth="2.5" />
        {data.map((d, i) => (
          <g key={d.date}>
            <circle cx={x(i)} cy={y(d.created)} r="3.5" fill="#175cd3">
              <title>{`${d.date} created ${d.created}`}</title>
            </circle>
            <circle cx={x(i)} cy={y(d.resolved)} r="3.5" fill="#0f6b5c">
              <title>{`${d.date} resolved ${d.resolved}`}</title>
            </circle>
            {i % 3 === 0 && (
              <text x={x(i)} y={h - 8} fontSize="10.5" textAnchor="middle" fill="var(--muted)">
                {d.date.slice(5)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="legend">
        <span>
          <span className="dot" style={{ background: '#175cd3' }} />
          Created
        </span>
        <span>
          <span className="dot" style={{ background: '#0f6b5c' }} />
          Resolved
        </span>
      </div>
    </div>
  );
}
