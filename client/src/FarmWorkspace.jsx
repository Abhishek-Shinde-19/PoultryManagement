import StockLedger from './inventory/StockLedger.jsx';
import { BookOpen } from 'lucide-react';
import { useFarmSection } from './farm/useFarmSection.js';
import Overview from './farm/Overview.jsx';
import Sheds from './farm/Sheds.jsx';
import Batches from './farm/Batches.jsx';
import DailyRecords from './farm/DailyRecords.jsx';
import Inventory from './farm/Inventory.jsx';
import CompanySupplies from './farm/CompanySupplies.jsx';
import Expenses from './farm/Expenses.jsx';
import FarmNotifications from './farm/FarmNotifications.jsx';
import SensorMonitoring from './farm/SensorMonitoring.jsx';
import { Loading, ArrowRightIcon } from './farm/components.jsx';
import './workspace-gate.css';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Bird,
  Boxes,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Sprout,
  Warehouse,
  X,
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const sections = [
  ['dashboard', 'Overview', LayoutDashboard],
  ['sheds', 'Sheds', Warehouse],
  ['batches', 'Batches', Bird],
  ['records', 'Daily records', ClipboardList],
  ['inventory', 'Inventory', Boxes],
  ['stock-ledger', 'Stock ledger', BookOpen],
  ['supplies', 'Company supplies', PackageCheck],
  ['expenses', 'Expenses', FileText],
  ['iot', 'Sensor monitoring', Activity],
  ['notifications', 'Notifications', Bell],
];
function useFarmApi() {
  const token = JSON.parse(sessionStorage.getItem('shivratna-session') || 'null')?.token;
  return useMemo(
    () =>
      axios.create({ baseURL: API, headers: token ? { Authorization: `Bearer ${token}` } : {} }),
    [token],
  );
}

function FarmWorkspace() {
  const api = useFarmApi();
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(
    () => JSON.parse(sessionStorage.getItem('shivratna-session') || 'null')?.user || null,
  );
  const [authLoading, setAuthLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rangeDays, setRangeDays] = useState(30);
  const section = location.pathname.split('/')[2] || 'dashboard';
  const knownSection = sections.some((s) => s[0] === section) ? section : 'dashboard';
  const title = sections.find((s) => s[0] === knownSection)?.[1] || 'Overview';
  useEffect(() => {
    const session = JSON.parse(sessionStorage.getItem('shivratna-session') || 'null');
    if (!session?.token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    let active = true;
    api
      .get('/auth/me')
      .then((response) => {
        const refreshed = { ...session, user: response.data.data.user };
        sessionStorage.setItem('shivratna-session', JSON.stringify(refreshed));
        if (active) setUser(refreshed.user);
      })
      .catch(() => {
        sessionStorage.removeItem('shivratna-session');
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);
  const ownerId = !authLoading && user?.role === 'farm_owner' ? user.id : null;
  const { data, shedOptions, batchOptions, loadError, reload } = useFarmSection(
    api,
    ownerId,
    knownSection,
    rangeDays,
    knownSection === 'stock-ledger' ? location.search : '',
  );
  useEffect(() => {
    const token = JSON.parse(sessionStorage.getItem('shivratna-session') || 'null')?.token;
    if (!token || user?.role !== 'farm_owner') return undefined;
    const socket = io(new URL(API).origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    const refresh = () => reload();
    if (knownSection === 'iot' || knownSection === 'dashboard')
      socket.on('sensor:reading', refresh);
    socket.on('notification:new', refresh);
    return () => {
      socket.off('sensor:reading', refresh);
      socket.off('notification:new', refresh);
      socket.disconnect();
    };
  }, [reload, knownSection, user?.role]);
  async function save(path, values, form) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post(path, values);
      if (form) form.reset();
      setNotice(
        response.data.data?.deviceToken
          ? `${response.data.note} Device token: ${response.data.data.deviceToken}`
          : response.data.note || 'Saved successfully.',
      );
      await reload();
    } catch (cause) {
      setError(
        cause.response?.data?.error?.message || 'Could not save. Check the fields and try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function update(path, body, success = 'Updated successfully.') {
    setError('');
    setNotice('');
    try {
      await api.patch(path, body);
      setNotice(success);
      await reload();
    } catch (cause) {
      setError(cause.response?.data?.error?.message || 'Could not update this record.');
    }
  }
  async function remove(path) {
    if (!window.confirm('Remove this record? Existing farm history may prevent removal.')) return;
    try {
      await api.delete(path);
      setNotice('Record removed.');
      await reload();
    } catch (cause) {
      setError(cause.response?.data?.error?.message || 'Could not remove this record.');
    }
  }
  async function logout() {
    sessionStorage.removeItem('shivratna-session');
    navigate('/login');
  }
  if (authLoading) return <Loading />;
  if (!user)
    return (
      <WorkspaceGate
        title="Sign in to see your farm."
        message="Farm records are private and available only to authorized farm-owner accounts."
        actionLabel="Sign in"
        actionTo="/login"
      />
    );
  if (user.role !== 'farm_owner')
    return (
      <WorkspaceGate
        title={user.role === 'super_admin' ? 'Use the admin dashboard.' : 'Farm-owner access required.'}
        message={
          user.role === 'super_admin'
            ? 'This account belongs in platform administration rather than a farm workspace.'
            : 'Your farmer account is ready for the community. Farm records are available only to authorized farm-owner accounts.'
        }
        actionLabel={user.role === 'super_admin' ? 'Open admin dashboard' : 'Open farmer community'}
        actionTo={user.role === 'super_admin' ? '/admin' : '/community'}
        note={
          user.role === 'super_admin'
            ? 'Use a farm-owner account to manage private farm records.'
            : 'If you manage a farm, sign in with a farm-owner account to access its records.'
        }
        onSignOut={logout}
      />
    );
  const nav = (
    <>
      {sections.map(([id, label, Icon]) => (
        <Link
          key={id}
          className={`workspace-nav-link ${knownSection === id ? 'active' : ''}`}
          to={id === 'dashboard' ? '/app' : `/app/${id}`}
          onClick={() => setMobileOpen(false)}
        >
          <Icon size={17} />
          <span>{label}</span>
          {id === 'notifications' &&
            (data?.unreadCount || data?.summary?.unreadNotifications) > 0 && (
              <i>{data.unreadCount || data.summary.unreadNotifications}</i>
            )}
        </Link>
      ))}
    </>
  );
  const content = () => {
    if (knownSection === 'stock-ledger')
      return <StockLedger result={data} failed={Boolean(loadError)} />;
    if (!data) return loadError ? null : <Loading />;
    switch (knownSection) {
      case 'dashboard':
        return <Overview data={data} update={update} />;
      case 'sheds':
        return <Sheds data={data} busy={busy} save={save} update={update} remove={remove} />;
      case 'batches':
        return (
          <Batches
            data={data}
            busy={busy}
            save={save}
            update={update}
            shedOptions={shedOptions}
            api={api}
            setError={setError}
          />
        );
      case 'records':
        return (
          <DailyRecords
            data={data}
            busy={busy}
            save={save}
            update={update}
            remove={remove}
            batchOptions={batchOptions}
          />
        );
      case 'inventory':
        return (
          <Inventory
            data={data}
            busy={busy}
            save={save}
            remove={remove}
            batchOptions={batchOptions}
            api={api}
          />
        );
      case 'supplies':
        return (
          <CompanySupplies
            data={data}
            busy={busy}
            save={save}
            update={update}
            batchOptions={batchOptions}
          />
        );
      case 'expenses':
        return (
          <Expenses
            data={data}
            busy={busy}
            save={save}
            update={update}
            remove={remove}
            batchOptions={batchOptions}
          />
        );
      case 'notifications':
        return <FarmNotifications data={data} update={update} />;
      case 'iot':
        return <SensorMonitoring data={data} busy={busy} save={save} shedOptions={shedOptions} />;
    }
  };
  const unread = data?.unreadCount || 0;
  return (
    <div className="farm-shell">
      <aside className={`farm-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="farm-brand">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <Bird size={20} />
            </span>
            <span>
              SHIVRATNA <i>POULTRY</i>
            </span>
          </Link>
          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <div className="workspace-label">FARM MANAGEMENT</div>
        <nav>{nav}</nav>
        <div className="sidebar-foot">
          <Sprout size={16} />
          <span>Daily care, clearly recorded.</span>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="farm-main">
        <header className="farm-topbar">
          <button
            className="workspace-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div>
            <span className="section-kicker">SHIVRATNA POULTRY</span>
            <h1>{title}</h1>
          </div>
          {knownSection === 'dashboard' && (
            <label className="range-select">
              Trend period
              <select
                value={rangeDays}
                onChange={(event) => setRangeDays(Number(event.target.value))}
              >
                <option value="7">7 days</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
              </select>
            </label>
          )}
          <div className="topbar-actions">
            <Link to="/app/notifications" className="bell-button" aria-label="Notifications">
              <Bell size={18} />
              {unread > 0 && <i>{unread}</i>}
            </Link>
            <div className="profile-chip">
              <span>{(user.name || 'F').slice(0, 1).toUpperCase()}</span>
              <div>
                <b>{user.name}</b>
                <small>Farm owner</small>
              </div>
            </div>
            <button className="logout-button" onClick={logout} title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <main className="farm-content">
          {loadError && (
            <div className="farm-alert error" role="alert">
              {loadError}
              <button onClick={reload}>Retry</button>
            </div>
          )}
          {error && (
            <div className="farm-alert error" role="alert">
              {error}
              <button onClick={() => setError('')}>Dismiss</button>
            </div>
          )}
          {notice && (
            <div className="farm-alert success" role="status">
              {notice}
              <button onClick={() => setNotice('')}>Dismiss</button>
            </div>
          )}
          {content()}
        </main>
        <footer className="workspace-footer">
          Farm records are private to your authorized account. <Link to="/">Public website</Link>
        </footer>
      </div>
    </div>
  );
}

function WorkspaceGate({ title, message, actionLabel, actionTo, note, onSignOut }) {
  return (
    <div className="workspace-gate">
      <header className="workspace-gate-header">
        <Link className="brand" to="/" aria-label="Shivratna Poultry home">
          <span className="brand-mark">
            <Bird size={20} />
          </span>
          <span>
            SHIVRATNA <i>POULTRY</i>
          </span>
        </Link>
        <Link className="workspace-gate-home" to="/">
          Public website <ArrowRightIcon />
        </Link>
      </header>
      <main className="workspace-gate-main">
        <section className="workspace-gate-card" aria-labelledby="workspace-gate-title">
          <span className="workspace-gate-icon" aria-hidden="true">
            <Warehouse size={24} />
          </span>
          <div className="section-kicker">FARM OWNER WORKSPACE</div>
          <h1 id="workspace-gate-title">{title}</h1>
          <p>{message}</p>
          <div className="workspace-gate-actions">
            <Link className="button dark" to={actionTo}>
              {actionLabel} <ArrowRightIcon />
            </Link>
            {onSignOut && (
              <button className="workspace-gate-signout" onClick={onSignOut}>
                Sign out <LogOut size={16} />
              </button>
            )}
          </div>
          {note && <p className="workspace-gate-note">{note}</p>}
        </section>
      </main>
      <footer className="workspace-gate-footer">
        <span>Shivratna Poultry</span>
        <span>Private farm records are for authorized farm-owner accounts.</span>
      </footer>
    </div>
  );
}

export default FarmWorkspace;
