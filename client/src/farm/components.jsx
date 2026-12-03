import { Bell, Plus, Sprout } from 'lucide-react';
export function EntryForm({ title, fields, onSubmit, busy, submitLabel = 'Save entry' }) {
  return (
    <form
      className="farm-form"
      onSubmit={(event) => {
        event.preventDefault();
        const raw = Object.fromEntries(new FormData(event.currentTarget));
        const values = Object.fromEntries(
          fields
            .map((field) => [
              field.name,
              field.type === 'number'
                ? raw[field.name] === ''
                  ? undefined
                  : Number(raw[field.name])
                : raw[field.name],
            ])
            .filter(([, value]) => value !== undefined && value !== ''),
        );
        onSubmit(values, event.currentTarget);
      }}
    >
      <h3>{title}</h3>
      <div className="farm-form-grid">
        {fields.map((field) => (
          <label key={field.name} className={field.wide ? 'wide' : ''}>
            {field.label}
            {field.options ? (
              <select
                name={field.name}
                defaultValue={field.value || ''}
                required={field.required !== false}
              >
                <option value="" disabled>
                  Select…
                </option>
                {field.options.map((option) => (
                  <option
                    key={typeof option === 'string' ? option : option.value}
                    value={typeof option === 'string' ? option : option.value}
                  >
                    {typeof option === 'string' ? option : option.label}
                  </option>
                ))}
              </select>
            ) : field.multiline ? (
              <textarea
                name={field.name}
                rows="3"
                defaultValue={field.value || ''}
                required={field.required}
                maxLength={field.maxLength || 2000}
              />
            ) : (
              <input
                name={field.name}
                type={field.type || 'text'}
                defaultValue={field.value || ''}
                required={field.required}
                min={field.min}
                max={field.max}
                step={field.step}
                maxLength={field.maxLength}
              />
            )}
          </label>
        ))}
      </div>
      <button type="submit" className="button dark" disabled={busy}>
        <Plus size={15} />
        {busy ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}

export function DataTable({ columns, rows, actions, empty }) {
  if (!rows?.length)
    return (
      <div className="farm-empty">
        <Sprout />
        <b>{empty || 'Nothing here yet'}</b>
        <span>Your saved records will appear here.</span>
      </div>
    );
  return (
    <div className="farm-table-wrap">
      <table className="farm-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row._id || row.id || index}>
              {columns.map((c) => (
                <td key={c.key}>{c.render ? c.render(row) : (row[c.key] ?? '—')}</td>
              ))}
              {actions && <td className="row-actions">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Loading() {
  return (
    <div className="farm-loading">
      <span className="spinner" />
      Loading saved farm data…
    </div>
  );
}
export function PanelTitle({ eyebrow, title }) {
  return (
    <div className="simple-panel-title">
      <span className="section-kicker">{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  );
}
export function Status({ value }) {
  return (
    <span
      className={`status-chip ${String(value)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}`}
    >
      {value}
    </span>
  );
}
export function Notifications({ rows, onRead, empty = 'No recent notifications.' }) {
  if (!rows?.length)
    return (
      <div className="farm-empty">
        <Bell />
        <b>{empty}</b>
        <span>Alerts will appear here when the farm has updates.</span>
      </div>
    );
  return (
    <div className="notification-list">
      {rows.map((item) => (
        <article key={item._id} className={!item.isRead ? 'unread' : ''}>
          <span className={`notification-dot ${item.severity}`} />
          <div>
            <b>{item.title}</b>
            <p>{item.message}</p>
            <small>
              {new Date(item.createdAt).toLocaleString()} · {item.type}
            </small>
          </div>
          {!item.isRead && <button onClick={() => onRead(item._id)}>Mark read</button>}
        </article>
      ))}
    </div>
  );
}
export function ArrowRightIcon() {
  return <span aria-hidden="true">→</span>;
}
