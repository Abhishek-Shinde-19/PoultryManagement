import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, ClipboardList, LayoutDashboard, LogOut, Menu, ShieldCheck, Users, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const sections = [
  ['dashboard', 'Overview', LayoutDashboard], ['users', 'Accounts', Users],
  ['posts', 'Community posts', ClipboardList], ['reports', 'Reports', ShieldCheck],
  ['articles', 'Knowledge articles', BookOpen], ['enquiries', 'Enquiries', Bell]
];
const categories = ['Poultry Farming Basics', 'Open vs EC Farming', 'Shed Management', 'Feed and Water Management', 'Bird Health', 'Biosecurity', 'Farm Equipment'];

function getSession() { try { return JSON.parse(sessionStorage.getItem('shivratna-session') || 'null'); } catch { return null; } }

export default function AdminWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = sections.some(([id]) => id === location.pathname.split('/')[2]) ? location.pathname.split('/')[2] : 'dashboard';
  const session = getSession();
  const user = session?.user;
  const token = session?.token;
  const api = useMemo(() => axios.create({ baseURL: API, headers: token ? { Authorization: `Bearer ${token}` } : {} }), [token]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user || user.role !== 'super_admin') return;
    setError(''); setData(null);
    try {
      let result;
      if (active === 'dashboard') result = (await api.get('/admin/stats')).data.data;
      if (active === 'users') result = (await api.get(`/community/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)).data.data;
      if (active === 'posts') result = (await api.get('/community/admin/posts')).data.data;
      if (active === 'reports') result = (await api.get('/community/admin/reports')).data.data;
      if (active === 'articles') result = (await api.get('/knowledge/admin')).data.data;
      if (active === 'enquiries') result = (await api.get(`/admin/enquiries${search ? `?search=${encodeURIComponent(search)}` : ''}`)).data.data;
      setData(result);
    } catch (cause) { setError(cause.response?.data?.error?.message || 'Could not load this section.'); }
  }, [active, api, search, user?.id, user?.role]);
  useEffect(() => { load(); }, [load]);

  async function act(action, message) {
    setError(''); setNotice('');
    try { await action(); setNotice(message); await load(); }
    catch (cause) { setError(cause.response?.data?.error?.message || 'The change could not be saved.'); }
  }
  function logout() { sessionStorage.removeItem('shivratna-session'); navigate('/login'); }

  if (!user) return <div className="workspace-gate"><div className="section-kicker">PLATFORM ADMINISTRATION</div><h1>Sign in to continue.</h1><Link className="button dark" to="/login">Sign in</Link></div>;
  if (user.role !== 'super_admin') return <div className="workspace-gate"><div className="section-kicker">PLATFORM ADMINISTRATION</div><h1>Administrator access is required.</h1><p>This section is limited to authorized platform administrators.</p><button className="button dark" onClick={logout}>Sign out <LogOut size={16}/></button></div>;

  const nav = sections.map(([id, label, Icon]) => <Link key={id} className={`workspace-nav-link ${active === id ? 'active' : ''}`} to={id === 'dashboard' ? '/admin' : `/admin/${id}`} onClick={() => setMobileOpen(false)}><Icon size={17}/><span>{label}</span></Link>);
  const searchBar = ['users', 'enquiries'].includes(active) && <form className="admin-search" onSubmit={event => { event.preventDefault(); load(); }}><input placeholder={`Search ${active}`} value={search} onChange={event => setSearch(event.target.value)}/><button>Search</button></form>;

  return <div className="farm-shell">
    <aside className={`farm-sidebar admin-sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="farm-brand"><Link to="/" className="brand"><span className="brand-mark"><ShieldCheck size={19}/></span><span>SHIVRATNA <i>ADMIN</i></span></Link><button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X/></button></div>
      <div className="workspace-label">PLATFORM</div><nav>{nav}</nav>
      <div className="sidebar-foot"><ShieldCheck size={16}/><span>Community and platform controls.</span></div>
    </aside>
    {mobileOpen && <button className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
    <div className="farm-main">
      <header className="farm-topbar"><button className="workspace-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu/></button><div><span className="section-kicker">PLATFORM ADMINISTRATION</span><h1>{sections.find(([id]) => id === active)?.[1]}</h1></div><div className="topbar-actions"><div className="profile-chip"><span>{user.name?.slice(0, 1) || 'A'}</span><div><b>{user.name}</b><small>Super admin</small></div></div><button className="logout-button" onClick={logout} title="Sign out"><LogOut size={17}/></button></div></header>
      <main className="farm-content">
        {error && <div className="farm-alert error" role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
        {notice && <div className="farm-alert success" role="status">{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}
        {searchBar}{!data ? <div className="farm-loading">Loading platform data…</div> : renderAdminSection({ active, data, api, act, busy, setBusy })}
      </main>
      <footer className="workspace-footer"><span>Platform tools · review accounts and shared content.</span><Link to="/">Public website</Link></footer>
    </div>
  </div>;
}

function renderAdminSection({ active, data, api, act, busy, setBusy }) {
  if (active === 'dashboard') return <div className="admin-metrics">{[
    ['Active users', data.activeUsers], ['Farmers', data.activeFarmers], ['Farm owners', data.activeFarmOwners],
    ['Published posts', data.publishedPosts], ['Pending reports', data.pendingReports], ['Published articles', data.publishedArticles], ['Pending enquiries', data.pendingEnquiries]
  ].map(([label, value]) => <div className="metric-card" key={label}><span className="metric-icon"><Users size={17}/></span><small>{label}</small><b>{Number(value || 0).toLocaleString()}</b><span className="metric-note">Live platform count</span></div>)}</div>;
  if (active === 'users') return <AdminTable rows={data} columns={['name', 'email', 'role', 'status']} actions={row => <><select aria-label={`Role for ${row.name}`} value={row.role} onChange={event => act(() => api.patch(`/community/admin/users/${row._id}/role`, { role: event.target.value }), 'Account role updated.')}><option value="farmer">Farmer</option><option value="farm_owner">Farm owner</option><option value="super_admin">Super admin</option></select><button onClick={() => act(() => api.patch(`/community/admin/users/${row._id}/status`, { status: row.status === 'active' ? 'suspended' : 'active' }), 'Account status updated.')}>{row.status === 'active' ? 'Suspend' : 'Restore'}</button></>}/>;
  if (active === 'posts') return <AdminTable rows={data} columns={['content', 'category', 'author.name', 'moderationStatus', 'createdAt']} actions={row => <button onClick={() => act(() => api.delete(`/community/posts/${row._id}`), 'Post removed.')}>Remove post</button>}/>;
  if (active === 'reports') return <AdminTable rows={data} columns={['post.content', 'reporter.name', 'reason', 'details', 'createdAt']} actions={row => <><button onClick={() => act(() => api.patch(`/community/admin/reports/${row._id}`, { action: 'dismissed' }), 'Report dismissed.')}>Dismiss</button><button onClick={() => act(() => api.patch(`/community/admin/reports/${row._id}`, { action: 'remove_post' }), 'Report reviewed and post removed.')}>Remove post</button></>}/>;
  if (active === 'articles') return <><AdminArticleForm busy={busy} onSave={async values => { setBusy(true); await act(() => api.post('/knowledge/admin', values), 'Article saved as a draft.'); setBusy(false); }}/><AdminTable rows={data} columns={['title', 'category', 'status', 'publishedAt']} actions={row => <><button onClick={() => act(async () => { const title = window.prompt('Article title', row.title); if (!title) return; const summary = window.prompt('Article summary', row.summary); if (!summary) return; const content = window.prompt('Article content', row.content); if (!content) return; await api.patch(`/knowledge/admin/${row._id}`, { title, summary, content }); }, 'Article updated.')}>Edit</button><button onClick={() => act(() => api.patch(`/knowledge/admin/${row._id}`, { status: row.status === 'published' ? 'draft' : 'published' }), `Article ${row.status === 'published' ? 'unpublished' : 'published'}.`)}>{row.status === 'published' ? 'Unpublish' : 'Publish'}</button><button onClick={() => act(() => api.delete(`/knowledge/admin/${row._id}`), 'Article deleted.')}>Delete</button></>}/></>;
  return <AdminTable rows={data} columns={['name', 'email', 'mobile', 'subject', 'message', 'status', 'createdAt']} actions={row => <><button onClick={() => act(() => api.patch(`/admin/enquiries/${row._id}`, { status: row.status === 'pending' ? 'resolved' : 'pending' }), 'Enquiry status updated.')}>{row.status === 'pending' ? 'Resolve' : 'Reopen'}</button><button onClick={() => act(() => api.delete(`/admin/enquiries/${row._id}`), 'Enquiry deleted.')}>Delete spam</button></>}/>;
}

function AdminArticleForm({ busy, onSave }) {
  return <form className="farm-form admin-article-form" onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const data = Object.fromEntries(new FormData(form)); onSave({ ...data, status: 'draft' }).then(() => form.reset()); }}>
    <h3>Draft a knowledge article</h3><div className="farm-form-grid">
      <label>Title<input name="title" required maxLength="220"/></label><label>Slug<input name="slug" required maxLength="240"/></label>
      <label>Category<select name="category" required defaultValue=""><option value="" disabled>Select…</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
      <label className="wide">Summary<input name="summary" required maxLength="500"/></label>
      <label className="wide">Article content<textarea name="content" required rows="6" maxLength="30000"/></label>
      <label>Image URL (optional)<input name="imageUrl"/></label><label>Video URL (optional)<input name="videoUrl"/></label>
    </div><button className="button dark" disabled={busy}>Save as draft</button>
  </form>;
}

function AdminTable({ rows, columns, actions }) {
  return <div className="farm-panel"><div className="farm-table-wrap"><table className="farm-table"><thead><tr>{columns.map(column => <th key={column}>{column.split('.').at(-1).replace(/[A-Z]/g, char => ` ${char}`).toUpperCase()}</th>)}<th>Actions</th></tr></thead><tbody>
    {rows.length ? rows.map(row => <tr key={row._id}>{columns.map(column => <td key={column}>{display(row, column)}</td>)}<td className="row-actions">{actions(row)}</td></tr>) : <tr><td colSpan={columns.length + 1} className="admin-empty">No records to review.</td></tr>}
  </tbody></table></div></div>;
}

function display(row, path) {
  const value = path.split('.').reduce((object, key) => object?.[key], row);
  if (value == null) return '—';
  if (path === 'createdAt' || path === 'publishedAt') return value ? new Date(value).toLocaleDateString() : '—';
  return String(value).length > 130 ? `${String(value).slice(0, 130)}…` : value;
}
