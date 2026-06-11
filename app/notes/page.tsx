"use client";
import Sidebar from "@/components/Sidebar";
import { useEffect, useState, useCallback } from "react";
import { Search, Trash2, Mic, ArrowLeft } from "lucide-react";

const TYPES = ["ALL","SOAP","SBAR","ASSESSMENT","DISCHARGE","GENERAL"];
type Note = { id:string; note_type:string; patient_name?:string; patient_identifier?:string; ward?:string; bed_number?:string; attending_physician?:string; voice_input:boolean; status:string; created_at:string; raw_input?:string; generated_note?:string; };
const badgeClass = (t:string) => ({SOAP:"badge badge-soap",SBAR:"badge badge-sbar",ASSESSMENT:"badge badge-assessment",DISCHARGE:"badge badge-discharge",GENERAL:"badge badge-general"}[t]||"badge badge-general");

function RenderNote({text}:{text:string}) {
  return (
    <div className="note-output">
      {text.split("\n").map((line,i)=>{
        const m=line.match(/^\*\*(.+?)\*\*(.*)$/);
        return m
          ? <div key={i} style={{marginTop:i>0?14:0}}><strong style={{color:"var(--navy)",fontSize:12,textTransform:"uppercase",letterSpacing:"0.5px"}}>{m[1]}</strong>{m[2]}</div>
          : <div key={i} style={{minHeight:line.trim()?undefined:6}}>{line}</div>;
      })}
    </div>
  );
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note|null>(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const toast$ = (m:string)=>{setToast(m);setTimeout(()=>setToast(""),3000);};

  const load = useCallback(async()=>{
    setLoading(true);
    try {
      const r = await fetch(filter!=="ALL"?`/api/notes?type=${filter}`:"/api/notes");
      const d = await r.json();
      setNotes(d.notes||[]);
    } finally { setLoading(false); }
  },[filter]);

  useEffect(()=>{ load(); },[load]);

  const filtered = notes.filter(n=>{
    if(!search) return true;
    const s=search.toLowerCase();
    return (n.patient_name||"").toLowerCase().includes(s)||(n.patient_identifier||"").toLowerCase().includes(s)||n.note_type.toLowerCase().includes(s);
  });

  async function del(id:string) {
    if(!confirm("Delete this note?")) return;
    await fetch(`/api/notes/${id}`,{method:"DELETE"});
    setNotes(p=>p.filter(n=>n.id!==id));
    if(selected?.id===id) setSelected(null);
    toast$("Note deleted.");
  }

  // On mobile, show detail view when a note is selected
  const showDetail = !!selected;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">

        {/* Mobile: back button when viewing detail */}
        {showDetail && (
          <button className="btn btn-ghost btn-sm mb-3" style={{display:"flex"}} onClick={()=>setSelected(null)}>
            <ArrowLeft size={14}/> Back to list
          </button>
        )}

        {/* Hide list on mobile when detail is open */}
        <div style={{display: showDetail ? "none" : "block"}} id="list-panel">
          <div className="page-header"><h2>All Notes</h2><p>{notes.length} notes</p></div>
          <div className="search-wrap mb-3">
            <Search size={14}/>
            <input className="search-input" placeholder="Search patient, MRN, type…" value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div className="chips">
            {TYPES.map(t=>(
              <button key={t} className={`chip ${filter===t?"active":""}`} onClick={()=>{setFilter(t);setSelected(null);}}>{t}</button>
            ))}
          </div>
        </div>

        {/* On desktop always show both; on mobile switch */}
        <div className="notes-layout">
          {/* List — hidden on mobile when detail open */}
          <div className="card" style={{padding:0,overflow:"hidden",display: showDetail ? undefined : undefined}}>
            <style>{`@media(max-width:899px){#note-list-col{display:${showDetail?"none":"block"}}}`}</style>
            <div id="note-list-col">
              {loading ? <div className="empty">Loading…</div>
               : filtered.length===0 ? <div className="empty">No notes found.</div>
               : <div className="note-list">
                  {filtered.map(n=>(
                    <div key={n.id} className={`note-list-item ${selected?.id===n.id?"selected":""}`} onClick={()=>setSelected(n)}>
                      <div style={{fontWeight:600,fontSize:14}}>
                        {n.patient_name||"Anonymous"}
                        {n.voice_input&&<Mic size={11} style={{marginLeft:6,color:"var(--blue)",display:"inline"}}/>}
                      </div>
                      <div style={{display:"flex",gap:8,marginTop:4,alignItems:"center"}}>
                        <span className={badgeClass(n.note_type)}>{n.note_type}</span>
                        <span className="text-muted">{new Date(n.created_at).toLocaleDateString()}</span>
                        <span style={{fontSize:11,color:"var(--text-muted)",textTransform:"capitalize"}}>{n.status}</span>
                      </div>
                    </div>
                  ))}
                </div>}
            </div>
          </div>

          {/* Detail */}
          {selected && (
            <div className="card detail-scroll">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
                <div>
                  <div style={{fontWeight:700,fontSize:17,color:"var(--navy)"}}>{selected.patient_name||"Anonymous"}</div>
                  <div className="text-muted mt-2">
                    {[selected.patient_identifier&&`MRN: ${selected.patient_identifier}`,selected.ward&&`Ward: ${selected.ward}`,selected.bed_number&&`Bed: ${selected.bed_number}`,selected.attending_physician&&`Dr. ${selected.attending_physician}`].filter(Boolean).join(" · ")}
                  </div>
                  <div style={{display:"flex",gap:8,marginTop:8,alignItems:"center",flexWrap:"wrap"}}>
                    <span className={badgeClass(selected.note_type)}>{selected.note_type}</span>
                    {selected.voice_input&&<span style={{fontSize:12,color:"var(--blue)"}}><Mic size={11} style={{display:"inline"}}/> Voice</span>}
                    <span className="text-muted">{new Date(selected.created_at).toLocaleString()}</span>
                  </div>
                </div>
                <button className="btn btn-danger btn-sm" onClick={()=>del(selected.id)}><Trash2 size={13}/></button>
              </div>
              <div className="divider"/>
              {selected.generated_note
                ? <RenderNote text={selected.generated_note}/>
                : <div className="note-output">{selected.raw_input||"No content"}</div>}
            </div>
          )}
        </div>
      </main>
      {toast&&<div className="toast">{toast}</div>}
    </div>
  );
}