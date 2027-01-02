import type { ReactNode } from 'react';
import { dollars } from '../../lib/referrals';

/** Small pieces shared by the four referral pages. */

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mb-6 rounded-card border border-sand bg-card p-6">
      {title && <h2 className="font-display mb-4 text-xl">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs text-[#B42318]">{error}</span>}
    </label>
  );
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'success' | 'info'; children?: ReactNode }) {
  if (!children) return null;
  const tones = {
    error: 'bg-sand text-[#B42318]',
    success: 'bg-sand text-[#1B6B3A]',
    info: 'bg-sand text-ink',
  };
  return <p className={`mb-4 rounded-lg px-4 py-3 text-sm ${tones[tone]}`}>{children}</p>;
}

/** A figure with its label. Money arrives as cents and is formatted here. */
export function Stat({ label, value, cents }: { label: string; value: number; cents?: boolean }) {
  return (
    <div className="min-w-[120px]">
      <div className="text-sm font-medium text-muted">{label}</div>
      <div className="font-display text-2xl">{cents ? dollars(value) : value}</div>
    </div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-8">{children}</div>;
}

export interface Column<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  render?: (row: T) => ReactNode;
}

export function Table<T extends { _id?: string; code?: string }>({
  columns,
  rows,
  empty = 'Nothing yet.',
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: string;
  onRowClick?: (row: T) => void;
}) {
  if (!rows?.length) return <p className="text-muted">{empty}</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`whitespace-nowrap border-b-2 border-sand px-3 py-2 font-semibold text-muted ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row._id ?? row.code ?? i}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer hover:bg-sand/40' : undefined}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`border-b border-sand px-3 py-3 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.render ? col.render(row) : ((row as Record<string, unknown>)[col.key] as ReactNode)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Badge({ status }: { status: string }) {
  const tones: Record<string, string> = {
    paid: 'bg-[#E7F5EC] text-[#1B6B3A]',
    pending: 'bg-sand text-ink',
    owed: 'bg-sand text-ink',
    failed: 'bg-[#FBE9E7] text-[#B3261E]',
  };
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${tones[status] ?? tones.pending}`}>
      {status}
    </span>
  );
}

/** Two date inputs. Every figure on these pages is scoped by them. */
export function DateRange({
  from,
  to,
  onChange,
  children,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
        From
        <input
          type="date"
          value={from}
          onChange={(e) => onChange({ from: e.target.value, to })}
          className="input w-auto"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
        To
        <input
          type="date"
          value={to}
          onChange={(e) => onChange({ from, to: e.target.value })}
          className="input w-auto"
        />
      </label>
      {children}
    </div>
  );
}
