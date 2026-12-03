import { Activity } from 'lucide-react';
import { DataTable, EntryForm, Status, PanelTitle } from './components.jsx';

export default function SensorMonitoring({ data, busy, save, shedOptions }) {
  return (
    <>
      <div className="farm-note">
        <Activity size={16} /> Monitoring only. Simulated readings carry a clear label and are not
        hardware data.
      </div>
      <EntryForm
        title="Register an ESP32 + SHT31 device"
        busy={busy}
        onSubmit={(v, f) =>
          save(
            '/iot/devices',
            {
              ...v,
              thresholdProfiles: [
                {
                  minBirdAgeDays: v.minBirdAgeDays,
                  maxBirdAgeDays: v.maxBirdAgeDays,
                  temperatureMinC: v.temperatureMinC,
                  temperatureMaxC: v.temperatureMaxC,
                  humidityMinPercent: v.humidityMinPercent,
                  humidityMaxPercent: v.humidityMaxPercent,
                  guidanceLabel: v.guidanceLabel,
                },
              ],
            },
            f,
          )
        }
        fields={[
          { name: 'deviceName', label: 'Device name', required: true },
          {
            name: 'shedId',
            label: 'Shed',
            options: shedOptions.map((s) => ({ value: s._id, label: s.name })),
          },
          { name: 'minBirdAgeDays', label: 'From bird age · days', type: 'number', min: 0 },
          { name: 'maxBirdAgeDays', label: 'To bird age · days', type: 'number', min: 1 },
          { name: 'temperatureMinC', label: 'Temperature minimum · °C', type: 'number', step: 0.1 },
          { name: 'temperatureMaxC', label: 'Temperature maximum · °C', type: 'number', step: 0.1 },
          { name: 'humidityMinPercent', label: 'Humidity minimum · %', type: 'number', step: 0.1 },
          { name: 'humidityMaxPercent', label: 'Humidity maximum · %', type: 'number', step: 0.1 },
          { name: 'guidanceLabel', label: 'Guidance source / age range', required: true },
          {
            name: 'installationInfo',
            label: 'Installation notes',
            multiline: true,
            required: false,
          },
        ]}
      />
      <EntryForm
        title="Simulate a development reading"
        busy={busy}
        onSubmit={async (v, f) => {
          await save('/iot/simulated-readings', v, f);
        }}
        fields={[
          {
            name: 'deviceId',
            label: 'Sensor device',
            options: data.devices.map((d) => ({ value: d._id, label: d.deviceName })),
          },
          {
            name: 'temperatureC',
            label: 'Temperature · °C',
            type: 'number',
            step: 0.1,
            required: true,
          },
          {
            name: 'humidityPercent',
            label: 'Humidity · %',
            type: 'number',
            min: 0,
            max: 100,
            step: 0.1,
            required: true,
          },
        ]}
      />
      <PanelTitle eyebrow="CONNECTED DEVICES" title="Sensor devices" />
      <DataTable
        columns={[
          { key: 'deviceName', label: 'DEVICE' },
          { key: 'shed', label: 'SHED', render: (r) => r.shed?.name || '—' },
          { key: 'status', label: 'STATUS', render: (r) => <Status value={r.status} /> },
          {
            key: 'lastHeartbeat',
            label: 'LAST SEEN',
            render: (r) => (r.lastHeartbeat ? new Date(r.lastHeartbeat).toLocaleString() : 'Never'),
          },
        ]}
        rows={data.devices}
        empty="No sensor devices registered"
      />
      <PanelTitle eyebrow="SENSOR LOG" title="Latest readings" />
      <DataTable
        columns={[
          {
            key: 'timestamp',
            label: 'TIME',
            render: (r) => new Date(r.timestamp).toLocaleString(),
          },
          {
            key: 'source',
            label: 'SOURCE',
            render: (r) => <Status value={r.simulated ? 'SIMULATED' : 'HARDWARE'} />,
          },
          { key: 'temperatureC', label: 'TEMP °C' },
          { key: 'humidityPercent', label: 'HUMIDITY %' },
        ]}
        rows={data.readings}
        empty="No sensor readings received"
      />
    </>
  );
}
