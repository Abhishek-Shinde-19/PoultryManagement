import { lazy, Suspense, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
const FarmWorkspace = lazy(() => import('./FarmWorkspace.jsx'));
const AdminWorkspace = lazy(() => import('./AdminWorkspace.jsx'));
const CommunityPage = lazy(() => import('./PublicContentPages.jsx').then(m => ({ default: m.CommunityPage })));
const KnowledgePage = lazy(() => import('./PublicContentPages.jsx').then(m => ({ default: m.KnowledgePage })));
const DemoPage = lazy(() => import('./DemoPage.jsx'));
import { ArrowDown, ArrowRight, Bird, Check, CircleGauge, ClipboardList, CloudSun, Menu, ShieldCheck, Sprout, Users, X } from 'lucide-react';

const nav = [['Our approach', '#approach'], ['Farm operations', '#operations'], ['For farmers', '#platform'], ['About us', '#about']];

function Brand() { return <a className="brand" href="#top" aria-label="Shivratna Poultry home"><span className="brand-mark"><Bird size={20} strokeWidth={2.3}/></span><span>SHIVRATNA <i>POULTRY</i></span></a>; }

const pageCopy = {
  '/about': ['About Shivratna Poultry', 'A broiler contract farming operation focused on daily flock care and clear farm records.', 'Our work follows the responsibilities and arrangements agreed with the contracting company. Business location, history and other details will be added when confirmed.'],
  '/operations': ['Our farming operations', 'Thoughtful care, from chick placement through the flock cycle.', 'The farmer manages bird health, feed and water, mortality records, shed environment, ventilation, cleaning and biosecurity. The contracting company generally supplies chicks, feed and agreed supplies and purchases the grown birds under the contract.'],
  '/facilities': ['Farm facilities', 'Open and environmentally controlled sheds each need attentive management.', 'Open sheds rely on natural airflow. Environmentally controlled sheds use equipment to manage the shed environment. Farm capacity, facilities and site details are not published until confirmed.'],
  '/knowledge': ['Poultry knowledge hub', 'Practical learning for the daily work of broiler farming.', 'Articles on shed management, feed and water, bird health and biosecurity will be published here. Educational material is general information and does not replace advice from a qualified veterinarian or the contracting company.'],
  '/community': ['Farmer community', 'A place to share experience and learn alongside other farmers.', 'The community is being prepared. Members will be able to discuss farm management, ask questions and share practical lessons. Posts will not be presented as verified veterinary advice.'],
  '/login': ['Farm platform sign in', 'Secure farm records and community access are being prepared.', 'Farm owner and farmer accounts will be available when authentication and account verification are implemented.'],
  '/register': ['Join Shivratna Poultry', 'Farmer registration is coming with the community launch.', 'Account creation will include a farmer profile and appropriate privacy controls.']
};

function InteriorPage({ path }) {
  const location = useLocation();
  const navigate = useNavigate();
  const subpath = location.pathname.split('/')[2];
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const details = pageCopy[path];
  async function submitEnquiry(event) {
    event.preventDefault(); setError(''); setSent(false);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(form)) });
      if (!response.ok) { const result = await response.json(); throw new Error(result.error?.message || 'Please review the form and try again.'); }
      setSent(true); formElement.reset();
    } catch (cause) { setError(cause.message || 'Could not send your enquiry. Please try again later.'); }
  }
  async function submitAuth(event) {
    event.preventDefault(); setAuthError(''); setAuthBusy(true);
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/${path === '/register' ? 'register' : 'login'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message || 'Could not access your account.');
      sessionStorage.setItem('shivratna-session', JSON.stringify(body.data));
      form.reset();
      const destination = body.data.user.role === 'super_admin' ? '/admin' : body.data.user.role === 'farm_owner' ? '/app' : '/community';
      navigate(destination, { replace: true });
    } catch (cause) { setAuthError(cause.message || 'Could not access your account. Please try again.'); }
    finally { setAuthBusy(false); }
  }
  return <><header className="site-header"><div className="nav-wrap"><Brand/><nav className="nav-links static-links"><Link to="/">Home</Link><Link to="/operations">Farm operations</Link><Link to="/knowledge">Knowledge hub</Link><Link to="/community">Community</Link><Link className="nav-login" to="/app">Farm portal <ArrowRight size={15}/></Link></nav></div></header><main className={`interior ${path==='/knowledge'||path==='/community'?'wide-interior':''}`}>{path==='/knowledge'?<Suspense fallback={<div className="public-loading">Loading knowledge hub…</div>}><KnowledgePage/></Suspense>:path==='/community'?<Suspense fallback={<div className="public-loading">Loading community…</div>}><CommunityPage/></Suspense>:<><div className="section-kicker">SHIVRATNA POULTRY · {path === '/contact' ? 'GET IN TOUCH' : 'FARM & COMMUNITY'}</div>{path === '/contact' ? <><h1>We’d be glad to <em>hear from you.</em></h1><p className="interior-lead">Send a question about the farm or the platform. We’ll follow up using the contact details you provide.</p><form className="contact-form" onSubmit={submitEnquiry}><label>Your name<input name="name" required maxLength="100"/></label><label>Mobile number<input name="mobile" type="tel" maxLength="30"/></label><label>Email address<input name="email" type="email" maxLength="254"/></label><label>Subject<input name="subject" required maxLength="150"/></label><label className="wide">Message<textarea name="message" required minLength="10" maxLength="3000" rows="5"/></label><button className="button dark" type="submit">Send enquiry <ArrowRight size={17}/></button>{sent && <p role="status" className="form-success">Your enquiry has been received. Thank you.</p>}{error && <p role="alert" className="form-error">{error}</p>}</form></> : path === '/login' || path === '/register' ? <><h1>{path === '/login' ? 'Welcome back.' : 'Start your farmer profile.'}</h1><p className="interior-lead">{path === '/login' ? 'Sign in to your Shivratna Poultry account.' : 'Create a farmer account for the community and farm tools.'}</p><form className="contact-form auth-form" onSubmit={submitAuth}>{path === '/register' && <label className="wide">Full name<input name="name" required minLength="2" maxLength="100" autoComplete="name"/></label>}<label className="wide">Email address<input name="email" type="email" required autoComplete="email" maxLength="254"/></label><label className="wide">Password<input name="password" type="password" required minLength={path === '/register' ? 10 : 1} maxLength="128" autoComplete={path === '/register' ? 'new-password' : 'current-password'}/>{path === '/register' && <small>Use at least 10 characters.</small>}</label><button className="button dark" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : path === '/register' ? 'Create farmer account' : 'Sign in'} <ArrowRight size={17}/></button>{authError && <p role="alert" className="form-error">{authError}</p>}<p className="auth-switch">{path === '/login' ? <>New here? <Link to="/register">Create an account</Link></> : <>Already registered? <Link to="/login">Sign in</Link></>}</p></form></> : <><h1>{details[0]}</h1><p className="interior-lead">{details[1]}</p><div className="interior-card"><Sprout/><p>{details[2]}</p><Link className="under-link" to="/">Back to home <ArrowRight size={16}/></Link></div></>}</>}</main><footer className="footer"><div className="footer-bottom"><Link to="/">© {new Date().getFullYear()} Shivratna Poultry Farm</Link><span>Built around the work that matters.</span></div></footer></>;
}

function PublicSite() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  async function joinCommunity(event) {
    event.preventDefault(); setNotice('');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Community interest', email, subject: 'Farmer community updates', message: 'I would like to hear about the farmer community.' }) });
      if (!response.ok) throw new Error('Could not save the request.');
      setNotice('Thanks. We’ll be in touch when the community opens.'); setEmail('');
    } catch { setNotice('We could not send that just now. Please try again later.'); }
  }
  return <>
    <header className="site-header"><div className="nav-wrap"><Brand/><nav className={menuOpen ? 'nav-links open' : 'nav-links'}>{nav.map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}<a href="/app" onClick={() => setMenuOpen(false)}>Farm portal</a><a className="nav-login" href="/demo" onClick={() => setMenuOpen(false)}>View demo <ArrowRight size={15}/></a></nav><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X/> : <Menu/>}</button></div></header>
    <main id="top">
      <section className="hero"><div className="hero-image" role="img" aria-label="Poultry shed with daylight and well-managed birds"/><div className="hero-shade"/><div className="hero-content"><div className="eyebrow"><span/> CONTRACT BROILER FARMING, WITH CLARITY</div><h1>Good farming<br/>starts with <em>good<br/>information.</em></h1><p>We raise broiler birds in partnership with contracting companies, with careful daily work at the heart of every flock.</p><div className="hero-actions"><a className="button light" href="#approach">Get to know us <ArrowRight size={17}/></a><a className="text-link light-link" href="#operations">See how we work <ArrowDown size={16}/></a></div><div className="hero-note"><span className="note-icon"><Sprout size={18}/></span><span>Practical farm care.<br/><b>Clear records, every day.</b></span></div></div><div className="hero-caption">A considered approach to broiler farming</div></section>
      <section className="intro section" id="approach"><div className="section-kicker">01 — OUR APPROACH</div><div className="intro-grid"><h2>Contract farming is a <em>partnership.</em></h2><div className="intro-copy"><p>In broiler contract farming, the company generally supplies chicks, feed and agreed inputs, then purchases the grown birds under the contract. The farmer cares for the flock and manages the work in between.</p><p>That means looking after bird health, feed and water, shed conditions, cleaning, biosecurity and reliable daily records.</p><a className="under-link" href="#operations">A closer look at farm operations <ArrowRight size={16}/></a></div></div></section>
      <section className="approach-band"><div className="approach-photo"/><div className="approach-panel"><div className="section-kicker">THE WORK BEHIND EACH FLOCK</div><h2>Small observations.<br/><em>Better decisions.</em></h2><p>Good records help make the day-to-day work easier to follow—from feed and water to mortality and the shed environment.</p><div className="mini-points"><span><Check size={15}/> Daily flock care</span><span><Check size={15}/> Practical farm records</span><span><Check size={15}/> A safer, cleaner shed</span></div></div></section>
      <section className="shed-section"><div className="shed-copy"><div className="section-kicker">A PLACE FOR EVERY FLOCK</div><h2>Open shed or EC.<br/><em>Care comes first.</em></h2><p>Different sheds need different routines. Open-sided sheds rely on natural airflow; environmentally controlled sheds use equipment to manage the shed environment. Both need attentive daily management.</p><a className="under-link" href="#about">About our farming approach <ArrowRight size={16}/></a></div><div className="shed-image" role="img" aria-label="Modern poultry shed interior"/><div className="shed-label"><span className="label-dot"/> OPEN & ENVIRONMENTALLY CONTROLLED</div></section>
      <section className="platform section" id="platform"><div className="platform-visual"><div className="dashboard-card"><div className="dash-top"><div><small>FLOCK OVERVIEW</small><h3>Daily farm notes</h3></div><span className="live-pill"><i/> TODAY</span></div><div className="dash-stats"><div><small>DAILY RECORDS</small><b>Feed · Water · Flock</b></div><div><small>SHED CONDITIONS</small><b>Temperature · Humidity</b></div></div><div className="sparkline"><svg viewBox="0 0 440 100" preserveAspectRatio="none" aria-label="Illustrative trend line"><path d="M0 78 C30 70 45 73 66 56 S108 70 132 48 S165 54 186 42 S229 52 255 31 S300 47 325 30 S368 40 390 16 S420 26 440 10" fill="none" stroke="#589269" strokeWidth="3"/><path d="M0 78 C30 70 45 73 66 56 S108 70 132 48 S165 54 186 42 S229 52 255 31 S300 47 325 30 S368 40 390 16 S420 26 440 10 L440 100 L0 100Z" fill="url(#wash)" opacity=".24"/><defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#589269"/><stop offset="1" stopColor="#fff"/></linearGradient></defs></svg></div><div className="chart-labels"><span>PLACEMENT</span><span>DAILY CARE</span><span>FLOCK NOTES</span></div><div className="demo-label">Illustrative preview · no farm data shown</div></div><div className="float-icon float-one"><CircleGauge size={19}/><span>One clear view</span></div><div className="float-icon float-two"><Check size={18}/><span>Records in one place</span></div></div><div className="platform-copy"><div className="section-kicker">03 — THE DIGITAL PLATFORM</div><h2>Made for the rhythm of <em>farm life.</em></h2><p>A farm management and farmer community platform is taking shape to make routine records easier to keep and useful information easier to find.</p><div className="platform-features"><div><span><ClipboardList size={18}/></span><p><b>Farm records</b><small>Keep daily notes organized by flock and shed.</small></p></div><div><span><CircleGauge size={18}/></span><p><b>Useful overview</b><small>Follow key farm readings and activity over time.</small></p></div><div><span><Users size={18}/></span><p><b>Farmer community</b><small>Share experiences and learn alongside other farmers.</small></p></div></div><a className="button dark" href="/register">Explore the platform <ArrowRight size={17}/></a></div></section>
      <section className="community-strip"><div className="community-icon"><Users size={24}/></div><div><div className="section-kicker">GROWING KNOWLEDGE TOGETHER</div><h2>Good questions belong in good company.</h2><p>A space for farmers to exchange practical experience, find learning resources and stay connected.</p></div><form onSubmit={joinCommunity}><label htmlFor="community-email">Get community updates</label><div className="email-row"><input id="community-email" type="email" placeholder="Your email address" value={email} onChange={e=>setEmail(e.target.value)} required/><button aria-label="Subscribe"><ArrowRight size={18}/></button></div>{notice && <small role="status">{notice}</small>}</form></section>
      <section className="about section" id="about"><div><div className="section-kicker">04 — ABOUT SHIVRATNA</div><h2>Farm work is <em>people work.</em></h2></div><div className="about-copy"><p>Shivratna Poultry Farm is a broiler contract farming operation. Our work follows the responsibilities and arrangements set out with the contracting company, with daily bird care carried out at the farm.</p><p>We are building digital tools around this real working relationship—so farm records reflect who supplies what, and the farmer’s role remains clear.</p><span className="placeholder-note">Business details such as location and contact information will be added when confirmed.</span></div></section>
      <section className="contact-band"><div><span className="section-kicker">LET’S TALK</span><h2>Have a question about the farm?</h2><p>Send us a note and we’ll get back to you.</p></div><a className="button light" href="/contact">Contact Shivratna <ArrowRight size={17}/></a></section>
    </main>
    <footer className="footer"><div className="footer-main"><div><Brand/><p>Broiler contract farming, rooted in daily care.</p></div><div className="footer-links"><div><b>EXPLORE</b><a href="#approach">Our approach</a><a href="#operations">Farm operations</a><a href="#platform">Farmer platform</a></div><div><b>CONNECT</b><a href="/contact">Contact us</a><a href="/login">Sign in</a><a href="/register">Join the community</a></div><div><b>LEARN</b><a href="/knowledge">Knowledge hub</a><a href="/community">Farmer community</a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Shivratna Poultry Farm</span><span>Built around the work that matters.</span></div></footer>
  </>;
}

function App() {
  const location = useLocation();
  if (location.pathname === '/demo') return <Suspense fallback={<div className="farm-loading">Opening sample demo…</div>}><DemoPage/></Suspense>;
  if (location.pathname === '/app' || location.pathname.startsWith('/app/')) return <Suspense fallback={<div className="farm-loading">Opening farm workspace…</div>}><FarmWorkspace/></Suspense>;
  if (location.pathname === '/admin' || location.pathname.startsWith('/admin/')) return <Suspense fallback={<div className="farm-loading">Opening platform tools…</div>}><AdminWorkspace/></Suspense>;
  if (location.pathname === '/') return <PublicSite/>;
  if (location.pathname === '/knowledge' || location.pathname.startsWith('/knowledge/')) return <InteriorPage path="/knowledge"/>;
  if (location.pathname === '/community' || location.pathname.startsWith('/community/')) return <InteriorPage path="/community"/>;
  return <InteriorPage path={pageCopy[location.pathname] ? location.pathname : '/about'} />;
}

export default App;
