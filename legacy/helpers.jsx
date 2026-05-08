/* global React */
const { useState, useEffect, useMemo, useRef, createContext, useContext } = React;

// ============================================================================
// Data transform: raw extracted shape → enriched runtime shape used by UI
// ============================================================================

function NA(v) {
  if (v === null || v === undefined) return true;
  const s = String(v).trim().toLowerCase();
  return ['missing information','needs review','duplicate record','no definite value','n/a',''].includes(s) || s.length < 2;
}

const PILLARS = [
  { key: 'physical',  label: 'Physical Health',   color: 'var(--p-physical)',  hex:'#b8351e', icon: '◐', dir: 'South',  medicine: 'Cedar' },
  { key: 'mental',    label: 'Mental Health',     color: 'var(--p-mental)',    hex:'#1a1612', icon: '◍', dir: 'West',   medicine: 'Sage' },
  { key: 'spiritual', label: 'Spiritual Support', color: 'var(--p-spiritual)', hex:'#d4a017', icon: '✦', dir: 'East',   medicine: 'Tobacco' },
  { key: 'emotional', label: 'Emotional Support', color: 'var(--p-emotional)', hex:'#6b8d6b', icon: '♡', dir: 'North',  medicine: 'Sweetgrass' },
];
window.PILLARS = PILLARS;

const ORG_TYPES = ['Community','Health Authority','Indigenous Organization','Friendship Centre','Child & Family Services','Umbrella Organization','Other'];
window.ORG_TYPES = ORG_TYPES;

const DIRECTIONS = ['East','South','West','North','Central'];
window.DIRECTIONS = DIRECTIONS;

const DIRECTION = {
  East:    { label:'East · Spring',  color:'#d4a017', medicine:'Tobacco',    season:'Spring · waaban',    stage:'New beginnings' },
  South:   { label:'South · Summer', color:'#b8351e', medicine:'Cedar',      season:'Summer · niibin',    stage:'Growth · the body' },
  West:    { label:'West · Autumn',  color:'#1a1612', medicine:'Sage',       season:'Autumn · dagwaagin', stage:'Reflection · the mind' },
  North:   { label:'North · Winter', color:'#f6f0e0', medicine:'Sweetgrass', season:'Winter · biboon',    stage:'Wisdom · the heart' },
  Central: { label:'Central',        color:'#6b8d6b', medicine:'Four medicines', season:'All seasons',     stage:'Cross-community' },
};
window.DIRECTION = DIRECTION;

const REGION_KEYS = ['Pilot','Algoma','East','South','West','North','Partner'];
window.REGION_KEYS = REGION_KEYS;

const POP_BUCKETS = [
  { key: 'under500', label: '< 500', test: p => p != null && p < 500 },
  { key: 'mid',      label: '500–1.5k', test: p => p != null && p >= 500 && p < 1500 },
  { key: 'large',    label: '1.5–5k',   test: p => p != null && p >= 1500 && p < 5000 },
  { key: 'xlarge',   label: '5k+',      test: p => p != null && p >= 5000 },
];
window.POP_BUCKETS = POP_BUCKETS;

function popBucket(p) {
  if (p == null) return null;
  if (p < 500) return 'under500';
  if (p < 1500) return 'mid';
  if (p < 5000) return 'large';
  return 'xlarge';
}
window.popBucket = popBucket;

function pillarOn(c, key) { return c['has' + key[0].toUpperCase() + key.slice(1)]; }
window.pillarOn = pillarOn;

function autoLink(text) {
  if (!text) return text;
  const re = /(https?:\/\/[^\s)]+)/g;
  const parts = String(text).split(re);
  return parts.map((p, i) => re.test(p)
    ? <a key={i} href={p} target="_blank" rel="noopener noreferrer">{p.length > 50 ? p.slice(0, 50) + '…' : p}</a>
    : <span key={i}>{p}</span>);
}
window.autoLink = autoLink;

function highlight(text, q) {
  if (!text || !q || q.length < 2) return text;
  const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
  const parts = String(text).split(re);
  return parts.map((p, i) => re.test(p) ? <mark key={i} className="search-hit">{p}</mark> : <span key={i}>{p}</span>);
}
window.highlight = highlight;
window.NA = NA;

// id from name (stable)
function slugify(s) {
  return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
}

// region group from section
function regionGroup(section) {
  if (!section) return 'Partner';
  if (section === 'First 10 (Pilot)') return 'Pilot';
  if (section.startsWith('Algoma')) return 'Algoma';
  if (['East','South','West','North'].includes(section)) return section;
  return 'Partner';
}

// parse population string like "700" or "700 (on-reserve), 350 (off)"
function parsePop(str) {
  if (!str) return null;
  const m = String(str).replace(/,/g,'').match(/\d+/);
  return m ? parseInt(m[0], 10) : null;
}

const ORG_MARK_LETTERS = (name) => {
  const words = name.replace(/[()]/g,'').split(/\s+/).filter(w => w.length > 1);
  return (words[0]?.[0] || '?').toUpperCase() + (words[1]?.[0] || words[0]?.[1] || '').toUpperCase();
};

// Transform raw record from sheet into runtime shape
function enrichRaw(raw, idx) {
  const id = slugify(raw.name) + '-' + idx;
  const pop = parsePop(raw.population);
  const populationNote = raw.populationNote;
  const region = regionGroup(raw.section);
  const dir = raw.direction || (region === 'Pilot' || region === 'Algoma' ? 'North' : (region === 'Partner' ? 'Central' : region));
  const link = raw.link;
  const isWebsite = link && /^https?:\/\//.test(link);
  // service flags
  const hasPhysical = !NA(raw.physical);
  const hasMental = !NA(raw.mental);
  const hasSpiritual = !NA(raw.spiritual);
  const hasEmotional = !NA(raw.emotional);
  const hasYouth = !NA(raw.youth);
  const hasSurvivors = !NA(raw.survivors);
  const hasContacts = !NA(raw.contact);
  // completeness
  const fields = [raw.physical, raw.mental, raw.spiritual, raw.emotional, raw.survivors, raw.youth, raw.connect, raw.contact, raw.strategicPlan];
  const filled = fields.filter(f => !NA(f)).length;
  const completeness = filled / fields.length;

  return {
    id, raw, // keep raw for export
    name: raw.name,
    section: raw.section,
    regionGroup: region,
    orgType: raw.type || 'Community',
    direction: dir,
    population: pop,
    popInfo: populationNote,
    website: isWebsite ? link : null,
    websiteNote: !isWebsite ? link : null,
    contacts: raw.contact,
    physical: raw.physical, mental: raw.mental, spiritual: raw.spiritual, emotional: raw.emotional,
    survivors: raw.survivors, youth: raw.youth, connect: raw.connect,
    strategicPlan: raw.strategicPlan, agm: raw.agm, financials: raw.financials,
    notes: raw.notes, links: raw.additionalLinks,
    hasPhysical, hasMental, hasSpiritual, hasEmotional, hasYouth, hasSurvivors, hasContacts,
    completeness,
    lat: raw.lat, lon: raw.lon, lng: raw.lon,
    staff: Array.isArray(raw.staff) ? raw.staff.map((s,i) => ({...s, _id: s._id || `${id}-s${i}-${Date.now()}`})) : [],
    departments: Array.isArray(raw.departments) ? raw.departments : [],
    mark: ORG_MARK_LETTERS(raw.name),
    motif: idx % 5,
    sourceRow: raw.sourceRow,
  };
}
window.enrichRaw = enrichRaw;

// Build the runtime list (called once)
function buildAll() {
  const raw = window.COMMUNITIES || [];
  return raw.map((r, i) => enrichRaw(r, i));
}
window.buildAll = buildAll;

// ============================================================================
// REAL CMS — overrides applied LIVE on top of base data
// Persisted to localStorage. Supports: edit any field, add/remove/update staff,
// add/remove/update departments, add new community, delete community,
// import/export JSON.
// ============================================================================

const CMS_STORAGE_KEY = 'mino-atlas-cms-v3';
const CMS_PASSWORD = 'mino2025'; // shared admin password (community trust)

function loadCMS() {
  try { return JSON.parse(localStorage.getItem(CMS_STORAGE_KEY) || '{}'); }
  catch { return {}; }
}
function saveCMS(state) {
  try { localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state)); } catch {}
}

// CMS shape:
// {
//   fields: { [communityId]: { fieldName: newValue, ... } },
//   staff:  { [communityId]: [{_id, name, role, phone, email, dept}] },  // overrides ENTIRE list
//   depts:  { [communityId]: [{_id, name, phone, email, head, services}] },
//   added:  [enrichedCommunity, ...],   // new communities created in CMS
//   deleted: [communityId, ...]
// }

const CMSContext = createContext(null);

function CMSProvider({ children }) {
  const [cms, setCMS] = useState(() => {
    const s = loadCMS();
    return {
      fields: s.fields || {},
      staff: s.staff || {},
      depts: s.depts || {},
      added: s.added || [],
      deleted: s.deleted || [],
    };
  });
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('mino-admin') === '1');

  useEffect(() => { saveCMS(cms); }, [cms]);

  function signIn(password) {
    if (password === CMS_PASSWORD) {
      sessionStorage.setItem('mino-admin', '1');
      setIsAdmin(true);
      return true;
    }
    return false;
  }
  function signOut() {
    sessionStorage.removeItem('mino-admin');
    setIsAdmin(false);
  }

  // ---- field edits ----
  function updateField(communityId, key, value) {
    setCMS(prev => ({
      ...prev,
      fields: {
        ...prev.fields,
        [communityId]: { ...(prev.fields[communityId] || {}), [key]: value }
      }
    }));
  }
  function revertField(communityId, key) {
    setCMS(prev => {
      const next = { ...(prev.fields[communityId] || {}) };
      delete next[key];
      const newFields = { ...prev.fields };
      if (Object.keys(next).length) newFields[communityId] = next;
      else delete newFields[communityId];
      return { ...prev, fields: newFields };
    });
  }

  // ---- staff CRUD ----
  function getStaff(communityId, baseStaff) {
    return cms.staff[communityId] !== undefined ? cms.staff[communityId] : baseStaff;
  }
  function setStaff(communityId, list) {
    setCMS(prev => ({ ...prev, staff: { ...prev.staff, [communityId]: list } }));
  }
  function addStaff(communityId, baseStaff, entry) {
    const current = cms.staff[communityId] !== undefined ? cms.staff[communityId] : [...baseStaff];
    const next = [...current, { ...entry, _id: `s-${Date.now()}-${Math.random().toString(36).slice(2,7)}` }];
    setStaff(communityId, next);
  }
  function updateStaff(communityId, baseStaff, sId, patch) {
    const current = cms.staff[communityId] !== undefined ? cms.staff[communityId] : [...baseStaff];
    setStaff(communityId, current.map(s => s._id === sId ? {...s, ...patch} : s));
  }
  function removeStaff(communityId, baseStaff, sId) {
    const current = cms.staff[communityId] !== undefined ? cms.staff[communityId] : [...baseStaff];
    setStaff(communityId, current.filter(s => s._id !== sId));
  }

  // ---- departments CRUD ----
  function getDepts(communityId, baseDepts) {
    return cms.depts[communityId] !== undefined ? cms.depts[communityId] : baseDepts;
  }
  function setDepts(communityId, list) {
    setCMS(prev => ({ ...prev, depts: { ...prev.depts, [communityId]: list } }));
  }
  function addDept(communityId, baseDepts, entry) {
    const current = cms.depts[communityId] !== undefined ? cms.depts[communityId] : [...(baseDepts||[])];
    setDepts(communityId, [...current, { ...entry, _id: `d-${Date.now()}-${Math.random().toString(36).slice(2,7)}` }]);
  }
  function updateDept(communityId, baseDepts, dId, patch) {
    const current = cms.depts[communityId] !== undefined ? cms.depts[communityId] : [...(baseDepts||[])];
    setDepts(communityId, current.map(d => d._id === dId ? {...d, ...patch} : d));
  }
  function removeDept(communityId, baseDepts, dId) {
    const current = cms.depts[communityId] !== undefined ? cms.depts[communityId] : [...(baseDepts||[])];
    setDepts(communityId, current.filter(d => d._id !== dId));
  }

  // ---- import / export / reset ----
  function exportJSON() {
    const json = JSON.stringify(cms, null, 2);
    const blob = new Blob([json], { type:'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `mino-atlas-cms-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function importJSON(json) {
    try {
      const obj = JSON.parse(json);
      setCMS({
        fields: obj.fields || {},
        staff: obj.staff || {},
        depts: obj.depts || {},
        added: obj.added || [],
        deleted: obj.deleted || [],
      });
      return true;
    } catch (e) { return false; }
  }
  function resetAll() {
    setCMS({ fields:{}, staff:{}, depts:{}, added:[], deleted:[] });
  }
  function editCount() {
    return Object.keys(cms.fields).length
      + Object.values(cms.staff).reduce((a,l)=>a+l.length,0)
      + Object.values(cms.depts).reduce((a,l)=>a+l.length,0)
      + cms.added.length;
  }

  // ---- apply overrides to a community ----
  function applyOverrides(c) {
    const fieldOv = cms.fields[c.id] || {};
    const staffOv = cms.staff[c.id];
    const deptOv = cms.depts[c.id];
    const merged = { ...c, ...fieldOv };
    if (staffOv !== undefined) merged.staff = staffOv;
    if (deptOv !== undefined) merged.departments = deptOv;
    // refresh derived flags from possibly-edited values
    merged.hasPhysical = !NA(merged.physical);
    merged.hasMental = !NA(merged.mental);
    merged.hasSpiritual = !NA(merged.spiritual);
    merged.hasEmotional = !NA(merged.emotional);
    merged.hasYouth = !NA(merged.youth);
    merged.hasSurvivors = !NA(merged.survivors);
    return merged;
  }

  return (
    <CMSContext.Provider value={{
      isAdmin, signIn, signOut,
      cms,
      updateField, revertField,
      addStaff, updateStaff, removeStaff,
      addDept, updateDept, removeDept,
      exportJSON, importJSON, resetAll, editCount,
      applyOverrides,
    }}>{children}</CMSContext.Provider>
  );
}
window.CMSProvider = CMSProvider;
window.useCMS = () => useContext(CMSContext);

// ============================================================================
// AdminToolbar — sign-in pill + status
// ============================================================================

function AdminToolbar() {
  const cms = window.useCMS();
  const [showLogin, setShowLogin] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(false);
  const fileRef = useRef(null);

  function tryLogin() {
    if (cms.signIn(pw)) { setShowLogin(false); setPw(''); setErr(false); }
    else { setErr(true); setPw(''); }
  }

  function onImport(e) {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const ok = cms.importJSON(r.result);
      alert(ok ? 'Edits imported.' : 'Import failed — invalid JSON.');
    };
    r.readAsText(f);
  }

  if (!cms.isAdmin) {
    return (
      <div className="admin-toolbar">
        {showLogin ? (
          <div className="admin-login">
            <input
              type="password" placeholder="Editor password" value={pw}
              onChange={e=>{setPw(e.target.value); setErr(false);}}
              onKeyDown={e=>e.key==='Enter' && tryLogin()}
              autoFocus
              className={err?'err':''}
            />
            <button onClick={tryLogin}>Sign in</button>
            <button className="ghost" onClick={()=>{setShowLogin(false); setPw(''); setErr(false);}}>Cancel</button>
          </div>
        ) : (
          <button className="admin-pill" onClick={()=>setShowLogin(true)} title="Editor sign-in">
            <span className="dot"></span> Editor sign-in
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="admin-toolbar admin-active">
      <span className="admin-pill on">
        <span className="dot live"></span> Editor mode · {cms.editCount()} edit{cms.editCount()===1?'':'s'}
      </span>
      <button className="admin-action" onClick={cms.exportJSON} title="Download all edits as JSON">↓ Export</button>
      <button className="admin-action" onClick={()=>fileRef.current?.click()} title="Load previously exported edits">↑ Import</button>
      <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
      <button className="admin-action" onClick={()=>{ if (confirm('Discard all your edits?')) cms.resetAll(); }} title="Discard all edits">⟲ Reset</button>
      <button className="admin-action" onClick={cms.signOut} title="Sign out">Sign out</button>
    </div>
  );
}
window.AdminToolbar = AdminToolbar;

// ============================================================================
// GreetingBanner — rotating Anishinaabe greetings + season
// ============================================================================

const GREETINGS = [
  { word:'Aaniin', syl:'ᐋᓃᓐ', mean:'Hello / How are you?' },
  { word:'Boozhoo', syl:'ᐴᔓ', mean:'Greetings (formal)' },
  { word:'Mino-giizhigad', syl:'ᒥᓄ ᑮᔑᑲᑦ', mean:'It is a good day' },
  { word:'Miigwech', syl:'ᒦᒃᐌᒡ', mean:'Thank you' },
  { word:'Bama pii', syl:'ᐸᒪ ᐲ', mean:'Until later' },
  { word:'Wachiya', syl:'ᐗᒋᔭ', mean:'Hello (Cree)' },
  { word:'She:kon', syl:'', mean:'Hello (Mohawk / Kanienʼkéha)' },
];
function currentSeason() {
  const m = new Date().getMonth();
  if (m <= 1 || m === 11) return { en:'Winter · biboon', dir:'North', med:'Sweetgrass · wiingashk' };
  if (m <= 4) return { en:'Spring · ziigwan', dir:'East', med:'Tobacco · asemaa' };
  if (m <= 7) return { en:'Summer · niibin', dir:'South', med:'Cedar · giizhik' };
  return { en:'Autumn · dagwaagin', dir:'West', med:'Sage · mashkodewashk' };
}
function GreetingBanner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI(p => (p+1) % GREETINGS.length), 5000);
    return () => clearInterval(t);
  }, []);
  const g = GREETINGS[i];
  const s = currentSeason();
  return (
    <div className="greeting-banner">
      <div className="banner-inner">
        <div className="banner-left">
          <div className="g-word">{g.word}{g.syl && <span className="g-syl"> · {g.syl}</span>}</div>
          <div className="g-mean">{g.mean}</div>
        </div>
        <div className="banner-mid">
          <span className="ack">We acknowledge that this work takes place across the territories of the Anishinaabe, Cree, Haudenosaunee, Métis and many First Nations. Treaties hold us all.</span>
        </div>
        <div className="banner-right">
          <div className="season">{s.en}</div>
          <div className="med">{s.med}</div>
        </div>
      </div>
    </div>
  );
}
window.GreetingBanner = GreetingBanner;

// ============================================================================
// Seven Grandfather Teachings ribbon
// ============================================================================
const TEACHINGS = [
  { en:'Wisdom',   on:'Nibwaakaawin', animal:'Beaver',  desc:'To cherish knowledge and use it for the people.' },
  { en:'Love',     on:'Zaagidwin',    animal:'Eagle',   desc:'To know peace; to love yourself and the Creator.' },
  { en:'Respect',  on:'Manaaji\'idiwin', animal:'Buffalo', desc:'To honour all of creation.' },
  { en:'Bravery',  on:'Aakode\'ewin', animal:'Bear',    desc:'To face life with integrity and conviction.' },
  { en:'Honesty',  on:'Gwayakwaadiziwin', animal:'Sabe (Sasquatch)', desc:'To always be honest in word and action.' },
  { en:'Humility', on:'Dabaadendiziwin', animal:'Wolf',  desc:'To know that you are equal to all of creation.' },
  { en:'Truth',    on:'Debwewin',     animal:'Turtle',  desc:'To know all of these things.' },
];
function TeachingsRibbon() {
  return (
    <div className="teachings-ribbon">
      <div className="tr-inner">
        <div className="tr-eyebrow">Niizhwaaswi Mishomis Kinoomaagewinawan · The Seven Grandfather Teachings</div>
        <div className="tr-grid">
          {TEACHINGS.map(t => (
            <div key={t.en} className="tr-cell" tabIndex={0}>
              <div className="tr-en">{t.en}</div>
              <div className="tr-on">{t.on}</div>
              <div className="tr-animal">{t.animal}</div>
              <div className="tr-desc">{t.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
window.TeachingsRibbon = TeachingsRibbon;

// ============================================================================
// EditableField — inline editor used in admin mode
// ============================================================================
function EditableField({ communityId, fieldKey, value, multiline = true, label, placeholder = '' }) {
  const cms = window.useCMS();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  useEffect(() => { setDraft(value || ''); }, [value]);
  const isOverridden = cms.cms.fields[communityId]?.[fieldKey] !== undefined;

  if (!cms.isAdmin) return null;

  if (!editing) {
    return (
      <div className="editable-row">
        <button className="edit-btn" onClick={()=>setEditing(true)} title={`Edit ${label}`}>
          ✎ Edit
        </button>
        {isOverridden && (
          <button className="edit-btn revert" onClick={()=>cms.revertField(communityId, fieldKey)} title="Revert to original">
            ⟲ Revert
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="edit-form">
      <div className="edit-label">{label}</div>
      {multiline
        ? <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={placeholder} rows={5} autoFocus />
        : <input type="text" value={draft} onChange={e=>setDraft(e.target.value)} placeholder={placeholder} autoFocus />
      }
      <div className="edit-actions">
        <button className="primary" onClick={()=>{ cms.updateField(communityId, fieldKey, draft); setEditing(false); }}>Save</button>
        <button onClick={()=>{ setDraft(value || ''); setEditing(false); }}>Cancel</button>
      </div>
    </div>
  );
}
window.EditableField = EditableField;

// stable hex per direction
window.dirHex = function(c) {
  const d = c.direction || 'Central';
  return DIRECTION[d]?.color || '#6b8d6b';
};

// count-up
function useCountUp(target, duration = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, start;
    function step(ts) {
      if (!start) start = ts;
      const t = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setV(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}
window.useCountUp = useCountUp;
