import { Archive } from 'lucide-react';
import { DataTable, EntryForm, Status, PanelTitle } from './components.jsx';
import { dateLabel, numberLabel } from './format.js';
import TransactionHistory from '../inventory/TransactionHistory.jsx';

const categories = [
  'Medicines',
  'Disinfectants',
  'Cleaning materials',
  'Protective equipment',
  'Farm equipment',
  'Other',
];

export default function Inventory({ data, busy, save, remove, batchOptions, api }) {
  return (
    <>
      <EntryForm
        title="Add inventory item"
        busy={busy}
        onSubmit={(v, f) => save('/inventory', v, f)}
        fields={[
          { name: 'itemName', label: 'Item name', required: true },
          { name: 'sku', label: 'SKU / item code', required: false },
          { name: 'category', label: 'Category', options: categories },
          { name: 'unit', label: 'Unit', required: true },
          {
            name: 'minimumStockQuantity',
            label: 'Minimum stock',
            type: 'number',
            min: 0,
            required: false,
          },
          { name: 'expiryDate', label: 'Expiry date', type: 'date', required: false },
          {
            name: 'stockSource',
            label: 'Stock source',
            options: ['Farmer purchased', 'Company supplied', 'Other'],
          },
          { name: 'supplier', label: 'Supplier', required: false },
          { name: 'description', label: 'Description', multiline: true, required: false },
        ]}
      />
      <div className="farm-note">
        <Archive size={16} /> Items start at zero. Use a stock transaction to add or consume stock.
        Company receipts stay in the separate supply ledger.
      </div>
      <EntryForm
        title="Record a stock transaction"
        busy={busy}
        onSubmit={(v, f) => {
          const { itemId, ...rest } = v;
          return save(`/inventory/${itemId}/transactions`, rest, f);
        }}
        fields={[
          {
            name: 'itemId',
            label: 'Inventory item',
            options: data.map((i) => ({
              value: i._id,
              label: `${i.itemName} · ${i.currentQuantity} ${i.unit}`,
            })),
          },
          {
            name: 'transactionType',
            label: 'Transaction type',
            options: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'],
          },
          {
            name: 'quantity',
            label: 'Quantity',
            type: 'number',
            min: 0.001,
            step: 0.01,
            required: true,
          },
          {
            name: 'direction',
            label: 'Adjustment direction (if adjusting)',
            options: [
              { value: 'increase', label: 'Increase' },
              { value: 'decrease', label: 'Decrease' },
            ],
            required: false,
          },
          { name: 'reason', label: 'Reason', required: true },
          {
            name: 'batchId',
            label: 'Related batch (optional)',
            options: [
              { value: '', label: 'No related batch' },
              ...batchOptions.map((b) => ({ value: b._id, label: `${b.batchId} · ${b.name}` })),
            ],
            required: false,
          },
        ]}
      />
      <PanelTitle eyebrow="STOCK REGISTER" title="Current inventory" />
      <DataTable
        columns={[
          { key: 'itemName', label: 'ITEM' },
          { key: 'sku', label: 'SKU' },
          { key: 'category', label: 'CATEGORY' },
          { key: 'stockSource', label: 'SOURCE' },
          {
            key: 'currentQuantity',
            label: 'ON HAND',
            render: (r) => `${numberLabel(r.currentQuantity)} ${r.unit}`,
          },
          { key: 'minimumStockQuantity', label: 'MINIMUM' },
          { key: 'expiryDate', label: 'EXPIRY', render: (r) => dateLabel(r.expiryDate) },
          {
            key: 'lowStock',
            label: 'STATUS',
            render: (r) => (
              <Status
                value={
                  r.currentQuantity === 0 ? 'Out of stock' : r.lowStock ? 'Low stock' : 'In stock'
                }
              />
            ),
          },
        ]}
        rows={data}
        empty="No inventory items yet"
        actions={(row) => (
          <>
            <TransactionHistory api={api} item={row} />
            <button onClick={() => remove(`/inventory/${row._id}`)}>Remove</button>
          </>
        )}
      />
    </>
  );
}
