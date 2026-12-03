import { DataTable, EntryForm, PanelTitle } from './components.jsx';
import { dateLabel, numberLabel, today } from './format.js';

const expenseTypes = ['Electricity', 'Labour', 'Maintenance', 'Cleaning', 'Disinfection', 'Other'];

export default function Expenses({ data, busy, save, update, remove, batchOptions }) {
  return (
    <>
      <EntryForm
        title="Record an operational expense"
        busy={busy}
        onSubmit={(v, f) => save('/expenses', v, f)}
        fields={[
          { name: 'category', label: 'Category', options: expenseTypes },
          {
            name: 'amount',
            label: 'Amount',
            type: 'number',
            min: 0.01,
            step: 0.01,
            required: true,
          },
          { name: 'date', label: 'Date', type: 'date', value: today },
          {
            name: 'batchId',
            label: 'Batch (optional)',
            required: false,
            options: [
              { value: '', label: 'Farm-wide' },
              ...batchOptions.map((b) => ({ value: b._id, label: `${b.batchId} · ${b.name}` })),
            ],
          },
          { name: 'paymentMethod', label: 'Payment method', required: false },
          { name: 'description', label: 'Description', multiline: true, required: false },
        ]}
      />
      <div className="farm-note">
        Operational expenses are tracked separately from any company contract settlement.
      </div>
      <PanelTitle eyebrow="FARM COSTS" title="Expense history" />
      <DataTable
        columns={[
          { key: 'date', label: 'DATE', render: (r) => dateLabel(r.date) },
          { key: 'category', label: 'CATEGORY' },
          { key: 'amount', label: 'AMOUNT', render: (r) => numberLabel(r.amount) },
          { key: 'batch', label: 'BATCH', render: (r) => r.batch?.batchId || 'Farm-wide' },
          { key: 'description', label: 'DESCRIPTION' },
        ]}
        rows={data}
        empty="No expenses recorded"
        actions={(row) => (
          <>
            <button
              onClick={() => {
                const amount = Number(window.prompt('Correct expense amount', row.amount));
                if (amount > 0) update(`/expenses/${row._id}`, { amount });
              }}
            >
              Edit
            </button>
            <button onClick={() => remove(`/expenses/${row._id}`)}>Delete</button>
          </>
        )}
      />
    </>
  );
}
