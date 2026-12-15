// CA_Screen - which screen the application is on: phone (up to 600px), tablet (601 to 1024px) or
// desktop (1025px and up), the same three names the view's screen= attribute uses. It has no visible
// part. It marks the view's body with data-screen="phone|tablet|desktop" so CSS can react, answers
// getValue() with the current name (a process reads {#App#screen.getValue()}), and fires a "Screen"
// event whenever the window crosses a breakpoint, with the name as the property screen
// ({#App#screen%screen} in the process).
//
// External component (ES module, export class): declared in the manifest as
//   <component name="Screen" tag="screen" class="CA_Screen" href="ui/DesignKit/CA_Screen.js" container="false">
//     <skin href="ui/DesignKit/screen.xsl"/>
//   </component>
// Component, sys and CloneObject are the runtime's globals in the window that imports this module.
// ASCII only: a webshare labels .js files ISO-8859-1.
//
// account="true" (opt-in, off by default): while someone is signed in, a small round button with their initial in
// the window's bottom right corner (56 px up on a phone, over a tab bar); a tap opens "Signed in as <name>" and Sign out. Sign out is the runtime's own
// (sys.logout, as the component kit's accounts contract does it), so the app goes back to its sign-in page. An app
// that has a Sign out of its own leaves the attribute off. signedInText= and signOutText= change the words;
// accountLift="N" lifts the button N px more, where the app's own control sits in that corner.

/** Who is signed in, from the runtime's profile (sys.profile.props): { handle, name, initial }, or null when nobody
 *  is (no username). The name is the profile's name, else its membername, else the username. */
export function dkAccount(props) {
  const p = props || {};
  const handle = String(p.username || '').trim();
  if (!handle) return null;
  const name = String(p.name || p.membername || '').trim() || handle;
  return { handle, name, initial: (Array.from(name)[0] || '?').toUpperCase() };
}

/** Sign out: the runtime's sys.logout(false) where there is one; else the stored session is dropped and the page
 *  reloads (the accounts contract's runtime port does the same). Answers which way it went. */
export function dkSignOut() {
  try { if (typeof sys !== 'undefined' && sys && typeof sys.logout === 'function') { sys.logout(false); return 'runtime'; } } catch (e) { /* by hand below */ }
  let t = '';
  try { t = String((typeof boot !== 'undefined' && boot && boot.tenant) || ''); } catch (e) { t = ''; }
  try { if (t && typeof localStorage !== 'undefined') { localStorage.removeItem(':session_' + t); localStorage.removeItem(':expire_' + t); } } catch (e) { /* nothing kept */ }
  try { if (typeof top !== 'undefined' && top && top.location) { top.location.reload(); return 'reload'; } } catch (e) { /* a parent of another origin */ }
  try { if (typeof location !== 'undefined') location.reload(); } catch (e) { /* nothing to reload */ }
  return 'reload';
}

export class CA_Screen extends Component {
  constructor() {
    super();
    this.onChange = this.onChange.bind(this);
    this.queries = [];
    this.current = '';
  }

  init() {
    this.dom = this.getElement();
    // measure="page" measures the whole page instead of the view's own window: a view opened as a small window
    // (a one-pixel start view) would otherwise always answer phone
    let win = (this.doc && this.doc.defaultView) || window;
    if (this.ui && this.ui.getAttribute('measure') === 'page') {
      try { win = window.top || window; } catch (e) { win = window; }
    }
    this.queries = [
      ['phone', win.matchMedia('(max-width: 600px)')],
      ['tablet', win.matchMedia('(min-width: 601px) and (max-width: 1024px)')]
    ];
    this.queries.forEach(([, q]) => {
      if (q.addEventListener) q.addEventListener('change', this.onChange); else q.addListener(this.onChange);
    });
    this.current = this.measure();
    this.mark();
    if (this.ui && this.ui.getAttribute('account') === 'true') this.account();
  }

  measure() {
    for (const [name, q] of this.queries) if (q.matches) return name;
    return 'desktop';
  }

  mark() {
    if (this.doc && this.doc.body) this.doc.body.setAttribute('data-screen', this.current);
    if (this.dom) this.dom.setAttribute('data-screen', this.current);
  }

  /** The account button (account="true"): once per page, and only while someone is signed in. */
  account() {
    let props = null;
    try { props = typeof sys !== 'undefined' && sys && sys.profile ? sys.profile.props : null; } catch (e) { props = null; }
    const who = dkAccount(props);
    const doc = this.doc || (this.dom && this.dom.ownerDocument) || null;
    if (!who || !doc || !doc.body || doc.getElementById('dk-account')) return;
    const words = (k, d) => (this.ui && this.ui.getAttribute(k)) || d;
    const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text != null) n.textContent = text; return n; };
    const box = el('div', 'dk-account');
    box.id = 'dk-account';
    const lift = Number(this.ui && this.ui.getAttribute('accountLift'));
    if (lift > 0) box.style.setProperty('--dk-account-lift', Math.round(lift) + 'px');
    const btn = el('button', 'dk-account-btn', who.initial);
    btn.type = 'button';
    btn.title = who.name;
    btn.setAttribute('aria-label', words('signedInText', 'Signed in as') + ' ' + who.name);
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    const card = el('div', 'dk-account-card');
    card.hidden = true;
    card.appendChild(el('div', 'dk-account-caption', words('signedInText', 'Signed in as')));
    card.appendChild(el('div', 'dk-account-name', who.name));
    if (who.name !== who.handle) card.appendChild(el('div', 'dk-account-handle', who.handle));
    const out = el('button', 'dk-account-out', words('signOutText', 'Sign out'));
    out.type = 'button';
    card.appendChild(out);
    box.appendChild(btn);
    box.appendChild(card);
    const show = (open) => { card.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    btn.addEventListener('click', () => show(card.hidden));
    out.addEventListener('click', () => { out.disabled = true; dkSignOut(); });
    doc.addEventListener('mousedown', (e) => { if (!card.hidden && !box.contains(e.target)) show(false); });
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { show(false); btn.focus(); } });
    doc.body.appendChild(box);
  }

  getValue() { return this.current || ''; }
  setValue() { /* read-only: the window decides */ }

  onChange(winEvt) {
    const next = this.measure();
    if (next === this.current) return;
    this.current = next;
    this.mark();
    this.setProperty('screen', next, null, true);
    sys.evtMng.notifyListeners(this, 'Screen', CloneObject(winEvt || {}, { screen: next }), null);
  }
}
