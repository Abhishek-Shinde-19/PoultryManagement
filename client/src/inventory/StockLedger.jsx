import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { Loading } from '../farm/components.jsx';
import { ledgerCsv, movementDate, movementLabels } from './ledgerCsv.js';
import './stock-ledger.css';

function exportPage(rows, page) {
  const blob = new Blob(['\uFEFF', ledgerCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `stock-ledger-page-${page}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function StockLedger({ result, failed }) {
  const [params, setParams] = useSearchParams();
  const filters = ['from', 'to', 'type'];
  const hasFilters = filters.some((key) => params.has(key));
  const page = result?.pagination.page;
  const rows = result?.data || [];

  function apply(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const key of filters) {
      if (values.get(key)) next.set(key, values.get(key));
    }
    setParams(next);
  }

  function goToPage(number) {
    const next = new URLSearchParams(params);
    if (number === 1) next.delete('page');
    else next.set('page', String(number));
    setParams(next);
  }

  return (
    <section className="farm-panel stock-ledger" aria-labelledby="stock-ledger-heading">
      <div className="farm-panel-heading">
        <h2 id="stock-ledger-heading">Stock movements</h2>
        <button
          className="soft-button"
          disabled={!rows.length}
          onClick={() => exportPage(rows, page)}
        >
          <Download size={16} aria-hidden="true" /> Export page CSV
        </button>
      </div>
      <form key={params.toString()} className="ledger-filters" onSubmit={apply}>
        <label>
          From (UTC)
          <input name="from" type="date" defaultValue={params.get('from') || ''} />
        </label>
        <label>
          Through (UTC)
          <input name="to" type="date" defaultValue={params.get('to') || ''} />
        </label>
        <label>
          Movement type
          <select name="type" defaultValue={params.get('type') || ''}>
            <option value="">All movements</option>
            {Object.entries(movementLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="button dark" type="submit">
          Apply filters
        </button>
        <button
          className="soft-button"
          type="button"
          onClick={(event) => {
            event.currentTarget.form.reset();
            setParams({});
          }}
        >
          Reset
        </button>
      </form>
      {!result && !failed && <Loading />}
      {result && (
        <>
          {rows.length > 0 ? (
            <div
              className="farm-table-wrap"
              role="region"
              aria-label="Stock movements"
              tabIndex={0}
            >
              <table className="farm-table">
                <caption className="ledger-count">
                  Page {page} · {rows.length} {rows.length === 1 ? 'movement' : 'movements'}
                </caption>
                <thead>
                  <tr>
                    {[
                      'Date (UTC)',
                      'Item',
                      'Type',
                      'Change',
                      'Balance after',
                      'Batch',
                      'Recorded by',
                      'Reason',
                    ].map((label) => (
                      <th scope="col" key={label}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row._id}>
                      <td>{movementDate(row.date)}</td>
                      <td>
                        {row.item?.itemName || 'Unavailable item'}
                        {row.item?.archived && ' (archived)'}
                        {row.item?.sku && <small>{row.item.sku}</small>}
                      </td>
                      <td>{movementLabels[row.transactionType]}</td>
                      <td>
                        {row.delta > 0 ? '+' : ''}
                        {row.delta} {row.item?.unit}
                      </td>
                      <td>
                        {row.balanceAfter} {row.item?.unit}
                      </td>
                      <td>{row.batch?.batchId || '—'}</td>
                      <td>{row.user?.name || '—'}</td>
                      <td>{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ledger-empty" role="status">
              {page > 1
                ? 'No movements on this page.'
                : hasFilters
                  ? 'No movements match these filters.'
                  : 'No stock movements recorded yet.'}
            </p>
          )}
          {(page > 1 || result.pagination.hasNext) && (
            <nav className="ledger-pages" aria-label="Ledger pages">
              <button
                className="soft-button"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                className="soft-button"
                disabled={!result.pagination.hasNext}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
