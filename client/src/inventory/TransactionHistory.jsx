import { useEffect, useRef, useState } from 'react';
import './transaction-history.css';

const transactionLabels = {
  STOCK_IN: 'Stock in',
  STOCK_OUT: 'Stock out',
  ADJUSTMENT: 'Adjustment'
};

export default function TransactionHistory({ api, item }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" aria-label={`View history for ${item.itemName}`}
      onClick={() => setOpen(true)}>History</button>
    {open && <HistoryDialog api={api} item={item} onClose={() => setOpen(false)} />}
  </>;
}

function HistoryDialog({ api, item, onClose }) {
  const dialog = useRef(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/inventory/${item._id}/transactions`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setRows(data.data); })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load stock history.'); });
    return () => controller.abort();
  }, [api, item._id, attempt]);

  return <dialog className="stock-history" ref={dialog} aria-labelledby="stock-history-title" onClose={onClose}>
    <header className="farm-panel-heading">
      <div><span className="section-kicker">Stock history</span><h2 id="stock-history-title">{item.itemName}</h2></div>
      <button type="button" className="logout-button" autoFocus onClick={() => dialog.current.close()}>Close</button>
    </header>
    {error ? <div role="alert">{error} <button type="button" onClick={() => {
      setError('');
      setAttempt(value => value + 1);
    }}>Retry</button></div>
      : rows === null ? <p role="status">Loading transactions…</p>
      : rows.length === 0 ? <p>No transactions recorded for this item.</p>
      : <div className="farm-table-wrap" tabIndex={0} role="region" aria-label="Stock transactions">
        <table className="farm-table">
          <caption>Latest {rows.length} {rows.length === 1 ? 'transaction' : 'transactions'} · Quantities in {item.unit}</caption>
          <thead><tr>{['Date', 'Type', 'Change', 'Balance after', 'Reason', 'Batch', 'Recorded by'].map(label =>
            <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row._id}>
            <td>{new Date(row.date).toLocaleDateString()}</td>
            <td>{transactionLabels[row.transactionType] || row.transactionType}</td>
            <td>{row.delta > 0 ? '+' : ''}{row.delta}</td>
            <td>{row.balanceAfter}</td><td>{row.reason}</td>
            <td>{row.batch?.batchId || '—'}</td><td>{row.user?.name || '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>}
  </dialog>;
}
