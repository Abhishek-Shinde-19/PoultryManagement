import { CloudSun } from 'lucide-react';
import { DataTable, EntryForm, Status, PanelTitle } from './components.jsx';
import { dateLabel, today } from './format.js';

export default function DailyRecords({ data, busy, save, update, remove, batchOptions }) {
  return (
    <>
      <EntryForm
        title="Add today’s farm record"
        busy={busy}
        onSubmit={(v, f) => save('/daily-records', v, f)}
        fields={[
          {
            name: 'batchId',
            label: 'Active batch',
            options: batchOptions.map((b) => ({ value: b._id, label: `${b.batchId} · ${b.name}` })),
          },
          { name: 'date', label: 'Record date', type: 'date', value: today },
          {
            name: 'feedBags',
            label: 'Feed consumed · bags',
            type: 'number',
            min: 0,
            step: 0.01,
            required: false,
          },
          {
            name: 'feedKilograms',
            label: 'Feed consumed · kg',
            type: 'number',
            min: 0,
            step: 0.01,
            required: false,
          },
          {
            name: 'mortality',
            label: 'Mortality',
            type: 'number',
            min: 0,
            step: 1,
            required: false,
          },
          { name: 'waterLitres', label: 'Water · litres', type: 'number', min: 0, required: false },
          {
            name: 'temperatureC',
            label: 'Manual temperature · °C',
            type: 'number',
            min: -10,
            max: 60,
            step: 0.1,
            required: false,
          },
          {
            name: 'humidityPercent',
            label: 'Manual humidity · %',
            type: 'number',
            min: 0,
            max: 100,
            step: 0.1,
            required: false,
          },
          {
            name: 'averageBirdWeightKg',
            label: 'Average bird weight · kg',
            type: 'number',
            min: 0,
            step: 0.001,
            required: false,
          },
          { name: 'remarks', label: 'Remarks', multiline: true, required: false },
        ]}
      />
      <div className="farm-note">
        <CloudSun size={16} /> Environmental readings entered here are marked as manual. Sensor
        readings are shown separately under Sensor monitoring.
      </div>
      <PanelTitle eyebrow="FLOCK LOG" title="Daily records" />
      <DataTable
        columns={[
          { key: 'recordDate', label: 'DATE', render: (r) => dateLabel(r.recordDate) },
          { key: 'batch', label: 'BATCH', render: (r) => r.batch?.batchId || '—' },
          { key: 'feedBags', label: 'FEED BAGS' },
          { key: 'feedKilograms', label: 'FEED KG' },
          { key: 'mortality', label: 'MORTALITY' },
          { key: 'waterLitres', label: 'WATER L' },
          { key: 'temperatureC', label: 'TEMP °C' },
          { key: 'humidityPercent', label: 'RH %' },
          {
            key: 'environmentSource',
            label: 'READING',
            render: (r) => <Status value={r.environmentSource || 'manual'} />,
          },
        ]}
        rows={data}
        empty="No daily records have been added"
        actions={(row) => (
          <>
            <button
              onClick={() => {
                const mortality = Number(
                  window.prompt('Correct mortality for this date', row.mortality),
                );
                if (Number.isInteger(mortality) && mortality >= 0)
                  update(`/daily-records/${row._id}`, { mortality });
              }}
            >
              Edit mortality
            </button>
            <button onClick={() => remove(`/daily-records/${row._id}`)}>Delete</button>
          </>
        )}
      />
    </>
  );
}
