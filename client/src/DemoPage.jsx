import { useState } from 'react';
import { Activity, ArrowRight, Bird, Boxes, ClipboardList, FileText, Home, PackageCheck, Warehouse } from 'lucide-react';
import './demo.css';

const tabs = [
  ['overview', 'Overview', Home],
  ['records', 'Daily records', ClipboardList],
  ['batches', 'Batches and sheds', Warehouse],
  ['inputs', 'Farm inputs', PackageCheck],
  ['expenses', 'Expenses', FileText],
  ['sensors', 'Sensor readings', Activity],
];

const dailyRecords = [
  { date: '2 Dec 2026', feed: '70 kg', mortality: '2 birds', water: '120 L', weight: '0.45 kg', temperature: '29.0°C', humidity: '65%' },
  { date: '3 Dec 2026', feed: '90 kg', mortality: '1 bird', water: '140 L', weight: '0.52 kg', temperature: '28.5°C', humidity: '64%' },
  { date: '4 Dec 2026', feed: '105 kg', mortality: '2 birds', water: '160 L', weight: '0.60 kg', temperature: '28.0°C', humidity: '62%' },
];

function Table({ headings, rows }) {
  return <div className="demo-table-wrap"><table className="demo-table"><thead><tr>{headings.map(item => <th key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{row.map((item, cell) => <td key={cell}>{item}</td>)}</tr>)}</tbody></table></div>;
}

function Overview() {
  return <>
    <div className="demo-metrics">
      <article><span>ACTIVE FLOCK</span><b>995</b><small>birds remaining</small></article>
      <article><span>BIRDS PLACED</span><b>1,000</b><small>starting flock size</small></article>
      <article><span>MORTALITY</span><b>5</b><small>sample birds recorded</small></article>
      <article><span>FEED USED</span><b>265 kg</b><small>across 3 sample days</small></article>
    </div>
    <div className="demo-columns">
      <section className="demo-panel"><div className="demo-panel-heading"><div><span>FLOCK LOG</span><h2>Recent daily records</h2></div><Bird size={19}/></div>
        <Table headings={['Date', 'Feed', 'Mortality', 'Water']} rows={dailyRecords.map(record => [record.date, record.feed, record.mortality, record.water])}/>
      </section>
      <section className="demo-panel demo-shed-panel"><div className="demo-panel-heading"><div><span>SHED CONDITIONS</span><h2>Sample sensor reading</h2></div><Activity size={19}/></div>
        <div className="demo-sensor-values"><div><b>28.2°C</b><span>Temperature</span></div><div><b>63%</b><span>Humidity</span></div></div>
        <p>This reading is simulated. No physical sensor is connected.</p>
      </section>
    </div>
    <p className="demo-explainer">For this sample flock, subtract the 5 recorded losses from 1,000 placed birds to get 995 birds remaining.</p>
  </>;
}

function Content({ active }) {
  if (active === 'overview') return <Overview/>;
  if (active === 'records') return <section className="demo-panel"><div className="demo-panel-heading"><div><span>2 TO 4 DECEMBER 2026</span><h2>Daily flock records</h2></div><ClipboardList size={19}/></div>
    <Table headings={['Date', 'Feed', 'Mortality', 'Water', 'Avg. weight', 'Temperature', 'Humidity']} rows={dailyRecords.map(record => Object.values(record))}/>
    <p className="demo-explainer">Three-day totals: 265 kg feed, 5 birds lost, and 420 litres of water. Average weight on 4 December: 0.60 kg.</p>
  </section>;
  if (active === 'batches') return <div className="demo-columns"><section className="demo-panel"><div className="demo-panel-heading"><div><span>ACTIVE FLOCK</span><h2>Sample December flock</h2></div><Bird size={19}/></div><dl className="demo-details"><div><dt>Batch ID</dt><dd>DEMO-2026-001</dd></div><div><dt>Status</dt><dd><span className="demo-status">Active sample</span></dd></div><div><dt>Birds placed</dt><dd>1,000</dd></div><div><dt>Birds remaining</dt><dd>995</dd></div><div><dt>Placement date</dt><dd>20 Nov 2026</dd></div></dl></section><section className="demo-panel"><div className="demo-panel-heading"><div><span>FARM SETUP</span><h2>Sample Open Shed</h2></div><Warehouse size={19}/></div><dl className="demo-details"><div><dt>Identification</dt><dd>DEMO-SHED-01</dd></div><div><dt>Capacity</dt><dd>2,500 birds</dd></div><div><dt>Location</dt><dd>Demo location</dd></div></dl></section></div>;
  if (active === 'inputs') return <div className="demo-columns"><section className="demo-panel"><div className="demo-panel-heading"><div><span>COMPANY SUPPLIES</span><h2>Feed received</h2></div><PackageCheck size={19}/></div><dl className="demo-details"><div><dt>Item</dt><dd>Sample starter feed</dd></div><div><dt>Quantity received</dt><dd>500 kg</dd></div><div><dt>Supplier</dt><dd>Sample Contracting Co.</dd></div><div><dt>Date</dt><dd>20 Nov 2026</dd></div></dl></section><section className="demo-panel"><div className="demo-panel-heading"><div><span>INVENTORY</span><h2>Sample supplement</h2></div><Boxes size={19}/></div><dl className="demo-details"><div><dt>Category</dt><dd>Medicines</dd></div><div><dt>Opening stock</dt><dd>8 bottles</dd></div><div><dt>Expiry date</dt><dd>1 Apr 2027</dd></div></dl><p className="demo-caution">Illustrative inventory only. This is not a veterinary recommendation.</p></section></div>;
  if (active === 'expenses') return <section className="demo-panel"><div className="demo-panel-heading"><div><span>4 DECEMBER 2026</span><h2>Sample farm expense</h2></div><FileText size={19}/></div><dl className="demo-details"><div><dt>Category</dt><dd>Electricity</dd></div><div><dt>Amount</dt><dd>5,200</dd></div><div><dt>Currency</dt><dd>Not set</dd></div><div><dt>Payment</dt><dd>Demo entry only</dd></div></dl><p className="demo-caution">No real payment was made. The amount is a sample value.</p></section>;
  return <div className="demo-columns"><section className="demo-panel"><div className="demo-panel-heading"><div><span>DEMO SENSOR 01</span><h2>Latest reading</h2></div><Activity size={19}/></div><div className="demo-sensor-values"><div><b>28.2°C</b><span>Temperature</span></div><div><b>63%</b><span>Humidity</span></div></div><p>Recorded 4 Dec 2026. Source: simulated.</p></section><section className="demo-panel"><div className="demo-panel-heading"><div><span>PLEASE NOTE</span><h2>Sample, not live hardware</h2></div><Activity size={19}/></div><p>The demo sensor is a software-generated example. It does not represent a real shed reading or a recommended temperature range.</p></section></div>;
}

export default function DemoPage() {
  const [active, setActive] = useState('overview');
  return <div className="demo-page">
    <header className="site-header"><div className="nav-wrap"><a className="brand" href="/"><span className="brand-mark"><Bird size={20}/></span><span>SHIVRATNA <i>POULTRY</i></span></a><nav className="nav-links static-links"><a href="/">Main page</a><a href="/app">Farm portal sign in</a></nav></div></header>
    <main className="demo-main"><div className="demo-topline"><span>TEACHER DEMO</span><span>READ ONLY</span></div><h1>Sample farm workspace</h1><p className="demo-intro">Explore a small example flock and its daily records. This page opens without signing in.</p>
      <div className="demo-disclaimer"><b>Sample data only.</b> These figures are illustrative, not actual farm performance or live sensor readings.</div>
      <nav className="demo-tabs" aria-label="Demo sections">{tabs.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={active === id} className={active === id ? 'active' : ''} onClick={() => setActive(id)}><Icon size={16}/>{label}</button>)}</nav>
      <div className="demo-content"><Content active={active}/></div>
      <div className="demo-bottom-note">Use the tabs to explain how flock records, farm inputs, expenses, and sensor monitoring fit together.</div>
    </main>
    <footer className="demo-footer"><a href="/">Shivratna Poultry</a><span>No changes are saved from this demo page.</span></footer>
  </div>;
}
