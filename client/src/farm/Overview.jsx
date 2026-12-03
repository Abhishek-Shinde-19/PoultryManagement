import {
  Activity,
  Bell,
  Bird,
  Boxes,
  FileText,
  PackageCheck,
  Sprout,
  Warehouse,
} from 'lucide-react';
import { DataTable, Notifications, Status, ArrowRightIcon } from './components.jsx';
import { numberLabel } from './format.js';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link } from 'react-router-dom';

function MetricCard({ icon: Icon, label, value, note, tone }) {
  return (
    <div className={`metric-card ${tone || ''}`}>
      <span className="metric-icon">
        <Icon size={18} />
      </span>
      <small>{label}</small>
      <b>{value}</b>
      <span className="metric-note">{note}</span>
    </div>
  );
}
function Chart({ title, data, dataKey, keys, names, colors, simulated }) {
  return (
    <div className="farm-panel chart-panel">
      <div className="farm-panel-heading">
        <h3>{title}</h3>
        {simulated && <span className="demo-pill">Hardware and simulated series are separate</span>}
      </div>
      {!data?.length ? (
        <div className="chart-empty">No readings are available for this period.</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          {keys ? (
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="_id" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip />
              <Legend />
              {keys.map((key, index) => (
                <Line
                  key={key}
                  dataKey={key}
                  name={names?.[index] || key}
                  stroke={colors?.[index] || ['#4c8055', '#7794ad'][index % 2]}
                  connectNulls
                />
              ))}
            </LineChart>
          ) : (
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="_id" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip />
              <Area
                dataKey={dataKey}
                stroke={title.includes('Feed') ? '#54845f' : '#b17655'}
                fill="#97b696"
                fillOpacity={0.2}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function Overview({ data, update }) {
  const s = data.summary;
  return (
    <>
      <div className="metric-grid">
        <MetricCard
          icon={Warehouse}
          label="TOTAL SHEDS"
          value={numberLabel(s.totalSheds)}
          note="Active farm sheds"
        />
        <MetricCard
          icon={Bird}
          label="ACTIVE BATCHES"
          value={numberLabel(s.activeBatches)}
          note="Currently growing"
        />
        <MetricCard
          icon={Sprout}
          label="LIVE BIRDS"
          value={numberLabel(s.currentLiveBirds)}
          note="Placement less mortality"
        />
        <MetricCard
          icon={Activity}
          label="CUMULATIVE MORTALITY"
          value={numberLabel(s.totalMortality)}
          note="Across recorded batches"
          tone="warm"
        />
        <MetricCard
          icon={PackageCheck}
          label="FEED RECORDED"
          value={`${numberLabel(s.feedKilograms)} kg`}
          note={`${numberLabel(s.feedBags)} bags`}
        />
        <MetricCard
          icon={Boxes}
          label="LOW STOCK ITEMS"
          value={numberLabel(s.lowInventory)}
          note="Review inventory"
          tone={s.lowInventory ? 'warm' : ''}
        />
        <MetricCard
          icon={FileText}
          label="PERIOD EXPENSES"
          value={numberLabel(s.expensesInPeriod)}
          note="Currency not specified"
        />
        <MetricCard
          icon={Bell}
          label="UNREAD ALERTS"
          value={numberLabel(s.unreadNotifications)}
          note="Recent notifications"
          tone={s.unreadNotifications ? 'warm' : ''}
        />
      </div>
      <div className="chart-grid">
        <Chart
          title="Daily mortality"
          data={data.mortalityTrend}
          dataKey="mortality"
          color="#b17655"
        />
        <Chart
          title="Feed consumption"
          data={data.feedTrend}
          dataKey="feedKilograms"
          color="#54845f"
        />
        <Chart
          title="Manual temperature & humidity"
          data={data.environmentTrend}
          keys={['temperatureC', 'humidityPercent']}
          names={['Temperature °C', 'Humidity %']}
        />
        <Chart
          title="Sensor readings"
          data={data.sensorTrend}
          keys={[
            'hardwareTemperature',
            'simulatedTemperature',
            'hardwareHumidity',
            'simulatedHumidity',
          ]}
          names={[
            'Hardware temp °C',
            'Simulated temp °C',
            'Hardware humidity %',
            'Simulated humidity %',
          ]}
          colors={['#315b3a', '#b67c52', '#6f91ad', '#c6a273']}
          simulated
        />
      </div>
      <div className="farm-panel">
        <div className="farm-panel-heading">
          <div>
            <span className="section-kicker">BATCH COMPARISON</span>
            <h3>Flock performance</h3>
          </div>
          <Link to="/app/batches">
            All batches <ArrowRightIcon />
          </Link>
        </div>
        <DataTable
          columns={[
            { key: 'batchId', label: 'BATCH ID' },
            { key: 'name', label: 'BATCH' },
            { key: 'status', label: 'STATUS', render: (r) => <Status value={r.status} /> },
            { key: 'initialBirds', label: 'PLACED', render: (r) => numberLabel(r.initialBirds) },
            { key: 'liveBirds', label: 'LIVE', render: (r) => numberLabel(r.liveBirds) },
            {
              key: 'mortalityPercent',
              label: 'MORTALITY',
              render: (r) => `${r.mortalityPercent}%`,
            },
            {
              key: 'feedKilograms',
              label: 'FEED (KG)',
              render: (r) => numberLabel(r.feedKilograms),
            },
            { key: 'fcr', label: 'FCR', render: (r) => r.fcr ?? '—' },
          ]}
          rows={data.batchPerformance}
          empty="No batches to compare"
        />
      </div>
      <div className="farm-panel">
        <div className="farm-panel-heading">
          <div>
            <span className="section-kicker">RECENT ACTIVITY</span>
            <h3>Notifications</h3>
          </div>
          <Link to="/app/notifications">
            View all <ArrowRightIcon />
          </Link>
        </div>
        <Notifications
          rows={data.recentNotifications || []}
          onRead={(id) => update(`/notifications/${id}/read`, {})}
        />
      </div>
    </>
  );
}
