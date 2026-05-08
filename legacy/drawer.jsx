/* global React */
const { useState, useEffect } = React;

function CommunityDrawer({ community, onClose, searchQuery }) {
  const cms = window.useCMS();
  const [tab, setTab] = useState('overview');
  useEffect(() => { setTab('overview'); }, [community?.id]);
  useEffect(() => {
    function esc(e){ if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const open = !!community;
  if (!community) {
    return <>
      <div className="drawer-backdrop" onClick={onClose}></div>
      <aside className="drawer" aria-hidden="true"></aside>
    </>;
  }
  const c = community;
  const hex = window.dirHex(c);
  const dir = c.direction || 'Central';
  const dirInfo = window.DIRECTION[dir];
  const staff = c.staff || [];
  const depts = c.departments || [];

  return (
    <>
      <div className={`drawer-backdrop ${open?'open':''}`} onClick={onClose}></div>
      <aside className={`drawer ${open?'open':''}`} style={{'--region-color':hex}}>
        <button className="drawer-close" onClick={onClose} title="Close (Esc)">✕</button>
        <header className="drawer-hero">
          <div className="drawer-eyebrow">
            <span style={{display:'inline-block',width:8,height:8,borderRadius:'50%',background:hex, border: dir==='North'?'1px solid var(--ink-3)':'none'}}></span>
            <span style={{color:'var(--ink-2)', fontWeight:500}}>{dirInfo.label}</span>
            <span style={{opacity:.5}}>·</span>
            <span>{dirInfo.medicine}</span>
            <span style={{opacity:.5}}>·</span>
            <span>{dirInfo.season}</span>
          </div>
          <div className="drawer-mark-row">
            <div className={`drawer-mark m${c.motif||0} card-mark`} style={{
              background: dir === 'North' ? '#fbf6ec' : hex,
              color: dir === 'North' ? '#1a1612' : 'var(--paper)',
              border: dir === 'North' ? '1px solid #8a7c66' : 'none',
            }}>
              <span>{c.mark}</span>
            </div>
            <div style={{flex:1, minWidth:0}}>
              <h2 className="drawer-title">{c.name.trim()}</h2>
              <div style={{fontFamily:'var(--mono)', fontSize:10, textTransform:'uppercase', letterSpacing:'.14em', color:'var(--ink-3)', marginTop:8}}>
                {c.regionGroup} · {c.orgType}
                {c.sourceRow && <span style={{marginLeft:10,opacity:.5}}>· sheet row {c.sourceRow}</span>}
              </div>
            </div>
          </div>
          <div className="drawer-meta-row">
            {c.population != null && <span><span className="pop-big">{c.population.toLocaleString()}</span> people</span>}
            {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer">Website ↗</a>}
            {staff.length > 0 && <span>{staff.length} staff on file</span>}
            {depts.length > 0 && <span>{depts.length} departments</span>}
            <span>{Math.round(c.completeness*100)}% documented</span>
          </div>
          <div className="pillar-strip">
            {window.PILLARS.map(p => {
              const on = window.pillarOn(c, p.key);
              return (
                <div key={p.key} className={`pillar-cell ${p.key} ${on?'on':''}`}>
                  <div className="ico">{p.icon}</div>
                  <div className="lab">{p.label.split(' ')[0]}</div>
                </div>
              );
            })}
          </div>
        </header>

        <div className="drawer-tabs">
          <button className={`drawer-tab ${tab==='overview'?'on':''}`} onClick={() => setTab('overview')}>Overview</button>
          <button className={`drawer-tab ${tab==='services'?'on':''}`} onClick={() => setTab('services')}>Services
            <span className="badge">{window.PILLARS.filter(p=>window.pillarOn(c,p.key)).length}</span>
          </button>
          <button className={`drawer-tab ${tab==='people'?'on':''}`} onClick={() => setTab('people')}>People & Youth</button>
          <button className={`drawer-tab ${tab==='contact'?'on':''}`} onClick={() => setTab('contact')}>Contact
            {(staff.length+depts.length) > 0 && <span className="badge">{staff.length+depts.length}</span>}
          </button>
        </div>

        <div className="drawer-body">
          {tab==='overview' && <OverviewTab c={c} dirInfo={dirInfo} />}
          {tab==='services' && <ServicesTab c={c} searchQuery={searchQuery} />}
          {tab==='people' && <PeopleTab c={c} searchQuery={searchQuery} />}
          {tab==='contact' && <ContactTab c={c} />}
        </div>
      </aside>
    </>
  );
}

function Section({ title, swatch, children, value, eyebrow, searchQuery, communityId, fieldKey }) {
  const empty = window.NA(value) && !children;
  return (
    <div className="section">
      {(swatch || eyebrow) && (
        <div className="section-eyebrow">
          {swatch && <span className="swatch" style={{background:swatch}}></span>}
          <span>{eyebrow || 'Section'}</span>
        </div>
      )}
      <h3 className="section-title">{title}</h3>
      {empty
        ? <div className="empty-section">Not yet documented — community contributions welcome</div>
        : value && <div className="section-body">{searchQuery ? window.highlight(value, searchQuery) : window.autoLink(value)}</div>}
      {children}
      {communityId && fieldKey && <window.EditableField communityId={communityId} fieldKey={fieldKey} value={value} label={title} />}
    </div>
  );
}

function OverviewTab({ c, dirInfo }) {
  return (
    <>
      <div className="section">
        <div className="section-eyebrow">
          <span className="swatch" style={{background: dirInfo.color, border: c.direction==='North'?'1px solid var(--ink-3)':'none'}}></span>
          <span>Teaching of the {dirInfo.label.split(' · ')[0]}</span>
        </div>
        <p style={{fontFamily:'var(--serif)', fontSize:17, lineHeight:1.5, color:'var(--ink-2)', fontStyle:'italic', margin:'8px 0 14px', fontWeight:400, borderLeft:`2px solid ${dirInfo.color}`, paddingLeft:14}}>
          {dirInfo.season} · {dirInfo.medicine} · {dirInfo.stage}
        </p>
        <p style={{fontFamily:'var(--serif)', fontSize:18, lineHeight:1.45, color:'var(--ink)', margin:'8px 0 12px', fontWeight:400}}>
          {c.orgType === 'Community'
            ? `${c.name.trim()} — part of the ${c.regionGroup} group${c.population ? `, with approximately ${c.population.toLocaleString()} members.` : '.'}`
            : `${c.name.trim()} — a ${c.orgType.toLowerCase()} serving multiple communities.`}
        </p>
        {!window.NA(c.popInfo) && (
          <div className="section-body" style={{fontSize:13, color:'var(--ink-3)', borderLeft:'2px solid var(--line)', paddingLeft:12, marginTop:12}}>
            <div style={{fontFamily:'var(--mono)', fontSize:9.5, textTransform:'uppercase', letterSpacing:'.14em', marginBottom:6, color:'var(--ink-3)'}}>Population notes</div>
            {window.autoLink(c.popInfo)}
          </div>
        )}
        <window.EditableField communityId={c.id} fieldKey="popInfo" value={c.popInfo} label="Population notes" />
      </div>

      <Section eyebrow="Bridge" title="Connecting survivors and youth" value={c.connect} communityId={c.id} fieldKey="connect" />
      <Section eyebrow="Strategy" title="Strategic plan" value={c.strategicPlan} communityId={c.id} fieldKey="strategicPlan" />
      <Section eyebrow="Governance" title="Annual General Meeting" value={c.agm} communityId={c.id} fieldKey="agm" />
      <Section eyebrow="Governance" title="Financial statements" value={c.financials} communityId={c.id} fieldKey="financials" />

      <Section eyebrow="Resources" title="Additional links" value={c.links} communityId={c.id} fieldKey="links" />

      {!window.NA(c.notes) && (
        <div className="section">
          <div className="section-eyebrow"><span>Notes</span></div>
          <h3 className="section-title">Project notes</h3>
          <div className="section-body" style={{fontSize:12.5, fontStyle:'italic', color:'var(--ink-3)'}}>{c.notes}</div>
          <window.EditableField communityId={c.id} fieldKey="notes" value={c.notes} label="Project notes" />
        </div>
      )}
    </>
  );
}

function ServicesTab({ c, searchQuery }) {
  return (
    <div style={{ paddingTop: 22 }}>
      {window.PILLARS.map(p => {
        const value = c[p.key];
        const on = window.pillarOn(c, p.key);
        return (
          <div key={p.key} className={`pillar-card ${p.key}`}>
            <div className="ph">
              <h3>{p.label}</h3>
              <div style={{display:'flex', alignItems:'center', gap:10}}>
                <span style={{fontFamily:'var(--mono)', fontSize:9, textTransform:'uppercase', letterSpacing:'.14em', color:'var(--ink-4)'}}>
                  {p.dir} · {p.medicine}
                </span>
                <span className="tag" style={{background: on ? 'var(--paper-2)' : 'var(--paper-3)', color: on ? p.hex : 'var(--ink-4)'}}>
                  {on ? '● Active' : '○ Not on file'}
                </span>
              </div>
            </div>
            {on
              ? <div className="section-body" style={{fontSize:14}}>{searchQuery ? window.highlight(value, searchQuery) : window.autoLink(value)}</div>
              : <div style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic'}}>No {p.label.toLowerCase()} programming on file for this community.</div>
            }
            <window.EditableField communityId={c.id} fieldKey={p.key} value={value} label={p.label} />
          </div>
        );
      })}
    </div>
  );
}

function PeopleTab({ c, searchQuery }) {
  return (
    <>
      <Section eyebrow="Survivors" title="How are survivors supported?" value={c.survivors} searchQuery={searchQuery} communityId={c.id} fieldKey="survivors" />
      <Section eyebrow="Youth" title="How are youth supported?" value={c.youth} searchQuery={searchQuery} communityId={c.id} fieldKey="youth" />
      <Section eyebrow="Bridge" title="Connecting survivors and youth" value={c.connect} searchQuery={searchQuery} communityId={c.id} fieldKey="connect" />
    </>
  );
}

// ============================================================================
// CONTACT TAB — full real CMS for staff and departments
// ============================================================================
function ContactTab({ c }) {
  const cms = window.useCMS();
  const staff = c.staff || [];
  const depts = c.departments || [];
  const [addingStaff, setAddingStaff] = useState(false);
  const [addingDept, setAddingDept] = useState(false);

  return (
    <>
      {/* DEPARTMENTS */}
      <div className="section">
        <div className="section-eyebrow"><span>Departments</span></div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline'}}>
          <h3 className="section-title">{depts.length === 0 ? 'No departments on file' : `${depts.length} ${depts.length===1?'department':'departments'}`}</h3>
          {cms.isAdmin && !addingDept && (
            <button className="add-btn" onClick={()=>setAddingDept(true)}>+ Add department</button>
          )}
        </div>
        {addingDept && (
          <DeptForm
            onSave={(entry)=>{ cms.addDept(c.id, depts, entry); setAddingDept(false); }}
            onCancel={()=>setAddingDept(false)}
          />
        )}
        {depts.length === 0 && !addingDept
          ? <div className="empty-section">No departments captured. {cms.isAdmin ? 'Add one above.' : 'Sign in as editor to add.'}</div>
          : (
            <div className="dept-grid">
              {depts.map(d => (
                <DeptCard key={d._id} dept={d} community={c} hex={window.dirHex(c)} />
              ))}
            </div>
          )
        }
      </div>

      {/* STAFF / DIRECT CONTACTS */}
      <div className="section">
        <div className="section-eyebrow"><span>Direct contacts</span></div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline'}}>
          <h3 className="section-title">{staff.length > 0 ? `${staff.length} ${staff.length===1?'person':'people'} on file` : 'No staff on file'}</h3>
          {cms.isAdmin && !addingStaff && (
            <button className="add-btn" onClick={()=>setAddingStaff(true)}>+ Add person</button>
          )}
        </div>
        {addingStaff && (
          <StaffForm
            onSave={(entry)=>{ cms.addStaff(c.id, staff, entry); setAddingStaff(false); }}
            onCancel={()=>setAddingStaff(false)}
          />
        )}
        {staff.length === 0 && !addingStaff
          ? <div className="empty-section">No parsed staff records yet. {cms.isAdmin ? 'Add one above.' : 'Sign in as editor to add contacts.'}</div>
          : (
            <div className="staff-grid">
              {staff.map(s => (
                <StaffCard key={s._id} s={s} community={c} hex={window.dirHex(c)} />
              ))}
            </div>
          )
        }
      </div>

      {/* RAW SHEET TEXT */}
      {!window.NA(c.contacts) && (
        <div className="section">
          <div className="section-eyebrow"><span>Original contact text (from sheet)</span></div>
          <h3 className="section-title">As recorded</h3>
          <div style={{whiteSpace:'pre-wrap', fontSize:12.5, lineHeight:1.7, fontFamily:'var(--mono)', background:'var(--paper-2)', padding:'14px 16px', borderLeft:`2px solid ${window.dirHex(c)}`, color:'var(--ink-2)'}}>
            {window.autoLink(c.contacts)}
          </div>
          <window.EditableField communityId={c.id} fieldKey="contacts" value={c.contacts} label="Original contact block" />
        </div>
      )}

      {c.website && (
        <div className="section">
          <div className="section-eyebrow"><span>Website</span></div>
          <h3 className="section-title">Official website</h3>
          <div className="section-body"><a href={c.website} target="_blank" rel="noopener noreferrer">{c.website} ↗</a></div>
          <window.EditableField communityId={c.id} fieldKey="website" value={c.website} label="Website" multiline={false} />
        </div>
      )}
    </>
  );
}

// ----- Staff card with edit/remove -----
function StaffCard({ s, community, hex }) {
  const cms = window.useCMS();
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <div className="staff-card edit-mode" style={{borderLeftColor: hex}}>
        <StaffForm
          initial={s}
          onSave={(patch)=>{ cms.updateStaff(community.id, community.staff, s._id, patch); setEditing(false); }}
          onCancel={()=>setEditing(false)}
          onDelete={()=>{ if (confirm('Delete this contact?')) cms.removeStaff(community.id, community.staff, s._id); }}
        />
      </div>
    );
  }
  return (
    <div className="staff-card" style={{borderLeftColor: hex}}>
      {s.name && <div className="name">{s.name}</div>}
      {s.role && <div className="role">{s.role}</div>}
      {s.dept && <div className="role" style={{color:'var(--ink-3)',fontSize:11}}>{s.dept}</div>}
      {s.phone && (
        <div className="contact-line">
          <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z"/>
          </svg>
          <a href={`tel:${s.phone.replace(/\D/g,'')}`}>{s.phone}</a>
          {s.ext && <span className="ext">ext {s.ext}</span>}
        </div>
      )}
      {s.email && (
        <div className="contact-line">
          <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <path d="M22 6l-10 7L2 6"/>
          </svg>
          <a href={`mailto:${s.email}`}>{s.email}</a>
        </div>
      )}
      {cms.isAdmin && (
        <div className="staff-actions">
          <button className="edit-btn" onClick={()=>setEditing(true)}>✎ Edit</button>
          <button className="edit-btn danger" onClick={()=>{ if (confirm('Delete this contact?')) cms.removeStaff(community.id, community.staff, s._id); }}>✕ Remove</button>
        </div>
      )}
    </div>
  );
}

function StaffForm({ initial = {}, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(initial.name || '');
  const [role, setRole] = useState(initial.role || '');
  const [dept, setDept] = useState(initial.dept || '');
  const [phone, setPhone] = useState(initial.phone || '');
  const [email, setEmail] = useState(initial.email || '');
  return (
    <div className="edit-form staff-form">
      <div className="form-row">
        <div><label>Name</label><input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" autoFocus /></div>
        <div><label>Role / Title</label><input type="text" value={role} onChange={e=>setRole(e.target.value)} placeholder="e.g. Health Director" /></div>
      </div>
      <div className="form-row">
        <div><label>Department</label><input type="text" value={dept} onChange={e=>setDept(e.target.value)} placeholder="e.g. Health & Wellness" /></div>
      </div>
      <div className="form-row">
        <div><label>Phone</label><input type="text" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="(XXX) XXX-XXXX" /></div>
        <div><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@band.ca" /></div>
      </div>
      <div className="edit-actions">
        <button className="primary" onClick={()=>onSave({ name, role, dept, phone, email })}>Save contact</button>
        <button onClick={onCancel}>Cancel</button>
        {onDelete && <button className="danger" onClick={onDelete}>Delete</button>}
      </div>
    </div>
  );
}

// ----- Department card with edit/remove -----
function DeptCard({ dept, community, hex }) {
  const cms = window.useCMS();
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <div className="dept-card edit-mode" style={{borderLeftColor: hex}}>
        <DeptForm
          initial={dept}
          onSave={(patch)=>{ cms.updateDept(community.id, community.departments, dept._id, patch); setEditing(false); }}
          onCancel={()=>setEditing(false)}
          onDelete={()=>{ if (confirm('Delete this department?')) cms.removeDept(community.id, community.departments, dept._id); }}
        />
      </div>
    );
  }
  return (
    <div className="dept-card" style={{borderLeftColor: hex}}>
      <div className="dept-name">{dept.name || 'Untitled department'}</div>
      {dept.head && <div className="dept-head">Lead: <strong>{dept.head}</strong></div>}
      {dept.services && <div className="dept-services">{dept.services}</div>}
      <div className="dept-contact-row">
        {dept.phone && <a href={`tel:${dept.phone.replace(/\D/g,'')}`}>☎ {dept.phone}</a>}
        {dept.email && <a href={`mailto:${dept.email}`}>✉ {dept.email}</a>}
        {dept.address && <span className="dept-addr">📍 {dept.address}</span>}
      </div>
      {cms.isAdmin && (
        <div className="staff-actions">
          <button className="edit-btn" onClick={()=>setEditing(true)}>✎ Edit</button>
          <button className="edit-btn danger" onClick={()=>{ if (confirm('Delete this department?')) cms.removeDept(community.id, community.departments, dept._id); }}>✕ Remove</button>
        </div>
      )}
    </div>
  );
}

function DeptForm({ initial = {}, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(initial.name || '');
  const [head, setHead] = useState(initial.head || '');
  const [phone, setPhone] = useState(initial.phone || '');
  const [email, setEmail] = useState(initial.email || '');
  const [address, setAddress] = useState(initial.address || '');
  const [services, setServices] = useState(initial.services || '');
  return (
    <div className="edit-form dept-form">
      <div className="form-row">
        <div style={{flex:2}}><label>Department name</label><input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Health & Wellness Department" autoFocus /></div>
        <div><label>Lead / Director</label><input type="text" value={head} onChange={e=>setHead(e.target.value)} placeholder="Person in charge" /></div>
      </div>
      <div className="form-row">
        <div><label>Phone</label><input type="text" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="(XXX) XXX-XXXX" /></div>
        <div><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="dept@band.ca" /></div>
      </div>
      <div className="form-row">
        <div style={{flex:2}}><label>Address</label><input type="text" value={address} onChange={e=>setAddress(e.target.value)} placeholder="Street, city, postal code" /></div>
      </div>
      <div className="form-row">
        <div style={{flex:1}}><label>Services & programs</label><textarea value={services} onChange={e=>setServices(e.target.value)} rows={3} placeholder="What this department offers, programs run, hours, etc." /></div>
      </div>
      <div className="edit-actions">
        <button className="primary" onClick={()=>onSave({ name, head, phone, email, address, services })}>Save department</button>
        <button onClick={onCancel}>Cancel</button>
        {onDelete && <button className="danger" onClick={onDelete}>Delete</button>}
      </div>
    </div>
  );
}

window.CommunityDrawer = CommunityDrawer;
