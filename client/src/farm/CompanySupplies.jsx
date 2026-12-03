import { PackageCheck } from 'lucide-react';
import { DataTable, EntryForm, PanelTitle } from './components.jsx';
import { dateLabel, today } from './format.js';

const supplyTypes = ['Chicks', 'Feed', 'Medicines', 'Other'];

export default function CompanySupplies({ data, busy, save, update, batchOptions }) {
  return (
    <>
      <EntryForm
        title="Record a company supply receipt"
        busy={busy}
        onSubmit={(v, f) => save('/company-supplies', v, f)}
        fields={[
          {
            name: 'batchId',
            label: 'Batch',
            options: batchOptions.map((b) => ({ value: b._id, label: `${b.batchId} · ${b.name}` })),
          },
          { name: 'companyName', label: 'Contracting company', required: true },
          { name: 'supplyType', label: 'Supply type', options: supplyTypes },
          { name: 'itemName', label: 'Item name', required: true },
          {
            name: 'quantity',
            label: 'Quantity',
            type: 'number',
            min: 0.001,
            step: 0.01,
            required: true,
          },
          { name: 'unit', label: 'Unit', required: true },
          { name: 'dateReceived', label: 'Date received', type: 'date', value: today },
          { name: 'notes', label: 'Notes', multiline: true, required: false },
        ]}
      />
      <div className="farm-note">
        <PackageCheck size={16} /> Company-supplied stock is recorded separately. Receipt entries do
        not increase farmer-owned inventory automatically.
      </div>
      <PanelTitle eyebrow="COMPANY RECEIPTS" title="Supply history" />
      <DataTable
        columns={[
          { key: 'dateReceived', label: 'DATE', render: (r) => dateLabel(r.dateReceived) },
          { key: 'batch', label: 'BATCH', render: (r) => r.batch?.batchId || '—' },
          { key: 'companyName', label: 'COMPANY' },
          { key: 'supplyType', label: 'TYPE' },
          { key: 'itemName', label: 'ITEM' },
          { key: 'quantity', label: 'QUANTITY', render: (r) => `${r.quantity} ${r.unit}` },
        ]}
        rows={data}
        empty="No company supplies recorded"
        actions={(row) => (
          <button
            onClick={() => {
              const quantity = Number(window.prompt('Correct received quantity', row.quantity));
              if (quantity > 0) update(`/company-supplies/${row._id}`, { quantity });
            }}
          >
            Edit quantity
          </button>
        )}
      />
    </>
  );
}
