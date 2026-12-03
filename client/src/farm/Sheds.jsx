import { Bird } from 'lucide-react';
import { DataTable, EntryForm, Status, PanelTitle } from './components.jsx';
import { numberLabel } from './format.js';

export default function Sheds({ data, busy, save, update, remove }) {
  return (
    <>
      <EntryForm
        title="Add a shed"
        busy={busy}
        onSubmit={(v, f) => save('/sheds', v, f)}
        fields={[
          { name: 'name', label: 'Shed name', required: true },
          { name: 'identificationNumber', label: 'Identification number', required: true },
          { name: 'type', label: 'Shed type', options: ['Open', 'EC'] },
          { name: 'capacity', label: 'Bird capacity', type: 'number', min: 1, required: true },
          { name: 'location', label: 'Location', required: false },
          { name: 'description', label: 'Description', multiline: true, required: false },
        ]}
      />
      <PanelTitle eyebrow="YOUR FARM" title="Shed register" />
      <DataTable
        columns={[
          { key: 'name', label: 'SHED' },
          { key: 'identificationNumber', label: 'ID' },
          { key: 'type', label: 'TYPE' },
          { key: 'capacity', label: 'CAPACITY', render: (r) => numberLabel(r.capacity) },
          { key: 'status', label: 'STATUS', render: (r) => <Status value={r.status} /> },
          { key: 'activeBatches', label: 'ACTIVE BATCHES', render: (r) => r.activeBatches || 0 },
        ]}
        rows={data}
        empty="No sheds have been added"
        actions={(row) => (
          <>
            <button
              onClick={() => {
                const name = window.prompt('Shed name', row.name);
                const capacity = Number(window.prompt('Bird capacity', row.capacity));
                if (name && capacity > 0) update(`/sheds/${row._id}`, { name, capacity });
              }}
            >
              Edit
            </button>
            <button
              onClick={() =>
                update(`/sheds/${row._id}`, {
                  status: row.status === 'Inactive' ? 'Active' : 'Inactive',
                })
              }
            >
              {row.status === 'Inactive' ? 'Activate' : 'Set inactive'}
            </button>
            <button onClick={() => remove(`/sheds/${row._id}`)}>Delete</button>
          </>
        )}
      />
    </>
  );
}
