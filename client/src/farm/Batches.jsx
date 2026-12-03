import { DataTable, EntryForm, Status, PanelTitle } from './components.jsx';
import { dateLabel, numberLabel } from './format.js';

export default function Batches({ data, busy, save, update, shedOptions, api, setError }) {
  return (
    <>
      <EntryForm
        title="Create a batch"
        busy={busy}
        onSubmit={(v, f) => save('/batches', v, f)}
        fields={[
          { name: 'batchId', label: 'Batch ID', required: true },
          { name: 'name', label: 'Batch name', required: true },
          {
            name: 'shed',
            label: 'Shed',
            options: shedOptions.map((s) => ({
              value: s._id,
              label: `${s.name} · ${s.identificationNumber}`,
            })),
          },
          { name: 'contractingCompany', label: 'Contracting company', required: false },
          { name: 'placementDate', label: 'Placement date', type: 'date', required: true },
          {
            name: 'initialBirds',
            label: 'Initial chick quantity',
            type: 'number',
            min: 1,
            required: true,
          },
          {
            name: 'expectedCompletionDate',
            label: 'Expected completion',
            type: 'date',
            required: false,
          },
          { name: 'status', label: 'Status', options: ['Planned', 'Active'] },
          { name: 'notes', label: 'Notes', multiline: true, required: false },
        ]}
      />
      <PanelTitle eyebrow="FLOCK CYCLES" title="Batch history" />
      <DataTable
        columns={[
          { key: 'batchId', label: 'BATCH ID' },
          { key: 'name', label: 'BATCH' },
          { key: 'shed', label: 'SHED', render: (r) => r.shed?.name || '—' },
          { key: 'placementDate', label: 'PLACED', render: (r) => dateLabel(r.placementDate) },
          {
            key: 'initialBirds',
            label: 'PLACED BIRDS',
            render: (r) => numberLabel(r.initialBirds),
          },
          { key: 'liveBirds', label: 'LIVE NOW', render: (r) => numberLabel(r.liveBirds) },
          { key: 'mortalityPercent', label: 'MORTALITY', render: (r) => `${r.mortalityPercent}%` },
          { key: 'status', label: 'STATUS', render: (r) => <Status value={r.status} /> },
        ]}
        rows={data}
        empty="No batches have been added"
        actions={(row) => (
          <>
            {
              <button
                onClick={() => {
                  const name = window.prompt('Batch name', row.name);
                  if (name) update(`/batches/${row._id}`, { name });
                }}
              >
                Edit
              </button>
            }
            {row.status === 'Active' && (
              <button onClick={() => update(`/batches/${row._id}`, { status: 'Completed' })}>
                Complete
              </button>
            )}
            {row.status === 'Planned' && (
              <button onClick={() => update(`/batches/${row._id}`, { status: 'Active' })}>
                Activate
              </button>
            )}
            {
              <a
                href={`${api.defaults.baseURL}/reports/batches/${row._id}.pdf`}
                onClick={async (e) => {
                  e.preventDefault();
                  try {
                    const response = await api.get(`/reports/batches/${row._id}.pdf`, {
                      responseType: 'blob',
                    });
                    const url = URL.createObjectURL(response.data);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `batch-${row.batchId}-report.pdf`;
                    link.click();
                    URL.revokeObjectURL(url);
                  } catch (err) {
                    setError(err.response?.data?.error?.message || 'Could not download report.');
                  }
                }}
              >
                PDF
              </a>
            }
          </>
        )}
      />
    </>
  );
}
