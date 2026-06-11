"use client";
import Sidebar from "@/components/Sidebar";
import { useState, useRef, useEffect } from "react";
import { Mic, MicOff, Copy, Download, Save, RefreshCw, Edit2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
const TYPES = [
  { key: "SOAP",       short: "SOAP"    },
  { key: "SBAR",       short: "SBAR"    },
  { key: "ASSESSMENT", short: "Assess"  },
  { key: "DISCHARGE",  short: "Disch."  },
  { key: "GENERAL",    short: "General" },
];

function RenderNote({ text }: { text: string }) {
  return (
    <div className="note-output">
      {text.split("\n").map((line, i) => {
        const m = line.match(/^\*\*(.+?)\*\*(.*)$/);
        return m
          ? <div key={i} style={{ marginTop: i > 0 ? 14 : 0 }}>
              <strong style={{ color: "var(--navy)", fontSize: 12, letterSpacing: "0.5px", textTransform: "uppercase" }}>{m[1]}</strong>
              {m[2]}
            </div>
          : <div key={i} style={{ minHeight: line.trim() ? undefined : 6 }}>{line}</div>;
      })}
    </div>
  );
}

function encodeWAV(audioBuffer: AudioBuffer): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const samples = audioBuffer.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  function writeStr(offset: number, str: string) {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  }
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE"); writeStr(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, "data"); view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export default function NewNote() {
  const [noteType, setNoteType]           = useState("SOAP");
  const [mode, setMode]                   = useState<"text" | "voice">("text");
  const [rawInput, setRawInput]           = useState("");
  const [recording, setRecording]         = useState(false);
  const [transcribing, setTranscribing]   = useState(false);
  const [generating, setGenerating]       = useState(false);
  const [generated, setGenerated]         = useState("");
  const [editMode, setEditMode]           = useState(false);
  const [editText, setEditText]           = useState("");
  const [saving, setSaving]               = useState(false);
  const [discharging, setDischarging]     = useState(false);
  const [saved, setSaved]                 = useState(false);
  const [toast, setToast]                 = useState("");

  const [nurses, setNurses]               = useState<any[]>([]);
  const [selectedNurse, setSelectedNurse] = useState<any>(null);
  const [patients, setPatients]           = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  const mrRef     = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const [secs, setSecs] = useState(0);

  const toast$ = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  useEffect(() => {
    fetch("/api/nurses").then(r => r.json()).then(d => setNurses(d.nurses || []));
    const p = new URLSearchParams(window.location.search);
    if (p.get("voice") === "1") setMode("voice");
  }, []);

  useEffect(() => {
    if (!selectedNurse) { setPatients([]); setSelectedPatient(null); return; }
    fetch(`/api/patients?nurse_id=${selectedNurse.id}`)
      .then(r => r.json())
      .then(d => setPatients(d.patients || []));
  }, [selectedNurse]);

  async function startRec() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")
        ? "audio/ogg;codecs=opus"
        : "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mrRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 1000) { toast$("Recording too short."); return; }
        setTranscribing(true);
        try {
          const arrayBuffer = await blob.arrayBuffer();
          const audioCtx = new AudioContext({ sampleRate: 16000 });
          let decoded: AudioBuffer;
          try {
            decoded = await audioCtx.decodeAudioData(arrayBuffer);
          } catch {
            await audioCtx.close();
            const fd = new FormData();
            fd.append("audio", blob, "audio.webm");
            const r = await fetch("/api/transcribe", { method: "POST", body: fd });
            const d = await r.json();
            if (d.transcript?.trim()) setRawInput(p => p ? p + " " + d.transcript : d.transcript);
            else toast$("No speech detected.");
            return;
          }
          await audioCtx.close();
          const wavBlob = encodeWAV(decoded);
          const fd = new FormData();
          fd.append("audio", wavBlob, "audio.wav");
          const r = await fetch("/api/transcribe", { method: "POST", body: fd });
          const d = await r.json();
          if (d.transcript?.trim()) setRawInput(p => p ? p + " " + d.transcript : d.transcript);
          else toast$("No speech detected.");
        } catch {
          toast$("Transcription failed.");
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start(250);
      setRecording(true);
      setSecs(0);
      timerRef.current = setInterval(() => setSecs(s => s + 1), 1000);
    } catch {
      toast$("Unable to access microphone.");
    }
  }

  function stopRec() {
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
    if (mrRef.current && mrRef.current.state !== "inactive") {
      mrRef.current.requestData();
      setTimeout(() => {
        if (mrRef.current && mrRef.current.state !== "inactive") mrRef.current.stop();
      }, 200);
    }
  }

  async function generate() {
    if (!rawInput.trim()) return toast$("Enter or record input first.");
    if (!selectedPatient) return toast$("Select a patient first.");
    setGenerating(true);
    try {
      const r = await fetch("/api/generate-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput,
          noteType,
          patientInfo: {
            name: selectedPatient.name,
            patientId: selectedPatient.patient_identifier,
            ward: selectedPatient.ward,
            bedNumber: selectedPatient.bed_number,
            attendingPhysician: selectedPatient.attending_physician,
          },
        }),
      });
      const d = await r.json();
      if (d.generatedNote) {
        setGenerated(d.generatedNote);
        setEditText(d.generatedNote);
        setEditMode(false);
      } else {
        toast$("Generation failed: " + (d.error || "Unknown"));
      }
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!selectedPatient) return toast$("No patient selected.");
    const note = editMode ? editText : generated;
    setSaving(true);
    try {
      const r = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient.id,
          nurseId: selectedNurse?.id || null,
          noteType,
          rawInput,
          generatedNote: note,
          voiceInput: mode === "voice",
        }),
      });
      if (r.ok) setSaved(true);
      else toast$("Save failed.");
    } finally {
      setSaving(false);
    }
  }
  async function discharge() {
    if (!selectedPatient) return toast$("No patient selected.");
    if (!confirm(`Discharge ${selectedPatient.name}? This will mark them as discharged.`)) return;
    setDischarging(true);
    try {
      const r = await fetch("/api/patients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: selectedPatient.id, isdischarged: true }),
      });
      if (r.ok) {
  toast$("Patient discharged successfully.");
  setPatients(prev => prev.filter(p => p.id !== selectedPatient.id));
  setSelectedPatient(null);
  setGenerated("");
  setRawInput("");
  setEditText("");
  setEditMode(false);
  setSaved(false); // forces server components to re-fetch
  } 
  else {
        toast$("Discharge failed.");
      }
    } catch {
      toast$("Discharge failed.");
    } finally {
      setDischarging(false);
    }
  }

  const finalNote = editMode ? editText : generated;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="page-header">
          <h2>New Note</h2>
          <p>Voice or text → structured clinical note</p>
        </div>

        {/* Nurse selector */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>Select Nurse</h3>
          <select
            className="input"
            value={selectedNurse?.id || ""}
            onChange={e => {
              const n = nurses.find(n => n.id === e.target.value) || null;
              setSelectedNurse(n);
              setSelectedPatient(null);
            }}
          >
            <option value="">— Choose nurse —</option>
            {nurses.map(n => (
              <option key={n.id} value={n.id}>{n.name} ({n.employee_id})</option>
            ))}
          </select>
        </div>

        {/* Patient selector */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>
            Select Patient{" "}
            {selectedNurse
              ? <span className="text-muted">(active under {selectedNurse.name})</span>
              : <span className="text-muted">(select a nurse first)</span>}
          </h3>
          {patients.length === 0 && selectedNurse && (
            <p className="text-muted" style={{ fontSize: 13 }}>No active patients found for this nurse.</p>
          )}
          {patients.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {patients.map(p => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPatient(p)}
                  style={{
                    padding: "10px 14px", borderRadius: 8, cursor: "pointer",
                    border: selectedPatient?.id === p.id ? "2px solid var(--navy)" : "1px solid #e2e8f0",
                    background: selectedPatient?.id === p.id ? "rgba(45,46,143,0.05)" : "white",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    MRN: {p.patient_identifier} · Ward: {p.ward} · Bed: {p.bed_number}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Note type */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 10 }}>Note Type</h3>
          <div className="type-grid">
            {TYPES.map(({ key, short }) => (
              <div
                key={key}
                className={`type-card ${noteType === key ? "selected" : ""}`}
                onClick={() => setNoteType(key)}
              >
                <div className="type-abbr">{short[0]}</div>
                <div className="type-name">{short}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="card">
          <div className="btn-row mb-3">
            <button className={`btn ${mode === "text" ? "btn-primary" : "btn-ghost"}`} style={{ flex: 1 }} onClick={() => setMode("text")}>Text</button>
            <button className={`btn ${mode === "voice" ? "btn-primary" : "btn-ghost"}`} style={{ flex: 1 }} onClick={() => setMode("voice")}><Mic size={14} />Voice</button>
          </div>

          {mode === "voice" ? (
            <div style={{ textAlign: "center" }}>
              <button
                className={`voice-btn ${recording ? "recording" : "idle"}`}
                style={{ margin: "0 auto" }}
                onClick={recording ? stopRec : startRec}
              >
                {recording ? <MicOff size={18} /> : <Mic size={18} />}
                {recording ? `Stop (${secs}s)` : "Start Recording"}
              </button>
              {transcribing && <p className="text-muted mt-3">Transcribing…</p>}
              {rawInput && (
                <div className="mt-3">
                  <label className="label">Transcript</label>
                  <textarea className="textarea" value={rawInput} onChange={e => setRawInput(e.target.value)} rows={4} />
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="label">Clinical notes / shorthand</label>
              <textarea
                className="textarea"
                rows={6}
                placeholder="e.g. pt 72F, confused, T 38.9, HR 110, BP 95/60..."
                value={rawInput}
                onChange={e => setRawInput(e.target.value)}
              />
              <div className="text-muted mt-2">{rawInput.length} chars</div>
            </div>
          )}

          <button
            className="btn btn-primary mt-3"
            style={{ width: "100%" }}
            onClick={generate}
            disabled={generating || !rawInput.trim() || !selectedPatient}
          >
            <RefreshCw size={14} style={{ animation: generating ? "spin 1s linear infinite" : undefined }} />
            {generating ? "Generating…" : `Generate ${noteType} Note`}
          </button>
          <style>{`@keyframes spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }`}</style>
        </div>

        {/* Generated note */}
        {generated && (
          <div className="card">
            {saved ? (
              <div style={{ textAlign: "center", padding: "32px 16px" }}>
                <div style={{
                  width: 52, height: 52, borderRadius: "50%",
                  background: "rgba(21,128,61,0.1)", display: "flex",
                  alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px",
                }}>
                  <Save size={22} style={{ color: "var(--green, #15803d)" }} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, color: "var(--navy)", marginBottom: 6 }}>
                  Note Saved
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 24 }}>
                  {noteType} note for <strong>{selectedPatient?.name}</strong> has been saved to records.
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => {
                    setSaved(false); setGenerated(""); setRawInput("");
                    setEditText(""); setEditMode(false); setSelectedPatient(null);
                  }}>
                    New Note
                  </button>
                  {noteType === "DISCHARGE" && (
                    <button
                      className="btn btn-danger"
                      style={{ width: "100%" }}
                      onClick={discharge}
                      disabled={discharging || !selectedPatient}
                    >
                      <LogOut size={14} />{discharging ? "Discharging…" : `Discharge ${selectedPatient?.name || "Patient"}`}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)" }}>Generated Note</h3>
                  <div className="btn-row">
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditMode(!editMode); setEditText(generated); }}>
                      <Edit2 size={13} />{editMode ? "Preview" : "Edit"}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(finalNote).then(() => toast$("Copied."))}>
                      <Copy size={13} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => {
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(new Blob([finalNote], { type: "text/plain" }));
                      a.download = `note-${noteType}-${new Date().toISOString().split("T")[0]}.txt`;
                      a.click();
                    }}>
                      <Download size={13} />
                    </button>
                  </div>
                </div>

                {editMode
                  ? <textarea className="textarea" style={{ fontFamily: "Georgia,serif", fontSize: 14, minHeight: 300 }} value={editText} onChange={e => setEditText(e.target.value)} />
                  : <RenderNote text={finalNote} />
                }

                <button
                  className="btn btn-secondary mt-3"
                  style={{ width: "100%" }}
                  onClick={save}
                  disabled={saving}
                >
                  <Save size={14} />{saving ? "Saving…" : "Save to Records"}
                </button>

                {noteType === "DISCHARGE" && (
                  <button
                    className="btn btn-danger mt-2"
                    style={{ width: "100%" }}
                    onClick={discharge}
                    disabled={discharging || !selectedPatient}
                  >
                    <LogOut size={14} />{discharging ? "Discharging…" : `Discharge ${selectedPatient?.name || "Patient"}`}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}