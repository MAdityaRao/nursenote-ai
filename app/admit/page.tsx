"use client";
import Sidebar from "@/components/Sidebar";
import { useState, useEffect } from "react";
import { UserPlus } from "lucide-react";

export default function AdmitPatient() {
  const [nurses, setNurses] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({
    name: "",
    patientIdentifier: "",
    ward: "",
    bedNumber: "",
    attendingPhysician: "",
    nurseId: "",
  });

  const toast$ = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3500); };

  useEffect(() => {
    fetch("/api/nurses").then(r => r.json()).then(d => setNurses(d.nurses || []));
  }, []);

  function set(key: string, val: string) {
    setForm(p => ({ ...p, [key]: val }));
  }

  const selectedNurse = nurses.find(n => n.id === form.nurseId);

  async function admit() {
    if (!form.name.trim()) return toast$("Patient name is required.");
    if (!form.patientIdentifier.trim()) return toast$("MRN / ID is required.");
    if (!form.nurseId) return toast$("Please assign a nurse.");
    setSaving(true);
    try {
      const r = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          patientIdentifier: form.patientIdentifier,
          ward: form.ward || selectedNurse?.ward || "",
          bedNumber: form.bedNumber,
          attendingPhysician: form.attendingPhysician,
          nurseId: form.nurseId,
        }),
      });
      const d = await r.json();
      if (r.ok && d.patient) {
        toast$("Patient admitted successfully.");
        setForm({ name: "", patientIdentifier: "", ward: "", bedNumber: "", attendingPhysician: "", nurseId: "" });
      } else {
        toast$("Error: " + (d.error || "Unknown error"));
      }
    } catch {
      toast$("Network connection failure.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="page-header">
          <h2>Admit Patient</h2>
          <p>Register a new patient and assign a nurse</p>
        </div>

        {/* Nurse assignment */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>Assign Nurse</h3>
          <label className="label">Nurse</label>
          <select 
            className="input" 
            value={form.nurseId} 
            onChange={e => {
              const nurse = nurses.find(n => n.id === e.target.value);
              set("nurseId", e.target.value);
              if (nurse?.ward && !form.ward) set("ward", nurse.ward);
            }}
          >
            <option value="">— Select nurse —</option>
            {nurses.map(n => (
              <option key={n.id} value={n.id}>{n.name} — {n.ward} ({n.employee_id})</option>
            ))}
          </select>

          {selectedNurse && (
            <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, background: "rgba(45,46,143,0.05)", border: "1px solid rgba(45,46,143,0.15)" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--navy)" }}>{selectedNurse.name}</div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Ward: {selectedNurse.ward} · ID: {selectedNurse.employee_id}</div>
            </div>
          )}
        </div>

        {/* Patient details */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>Patient Details</h3>
          <div className="form-grid">
            <div>
              <label className="label">Patient Name <span style={{ color: "red" }}>*</span></label>
              <input className="input" placeholder="Full name" value={form.name} onChange={e => set("name", e.target.value)} />
            </div>
            <div>
              <label className="label">MRN / ID <span style={{ color: "red" }}>*</span></label>
              <input className="input" placeholder="e.g. MRN031" value={form.patientIdentifier} onChange={e => set("patientIdentifier", e.target.value)} />
            </div>
            <div>
              <label className="label">Ward</label>
              <input className="input" placeholder="e.g. General Ward" value={form.ward} onChange={e => set("ward", e.target.value)} />
            </div>
            <div>
              <label className="label">Bed Number</label>
              <input className="input" placeholder="e.g. G-04" value={form.bedNumber} onChange={e => set("bedNumber", e.target.value)} />
            </div>
            <div style={{ gridColumn: "1/-1" }}>
              <label className="label">Attending Physician</label>
              <input className="input" placeholder="e.g. Dr. Anil Mehta" value={form.attendingPhysician} onChange={e => set("attendingPhysician", e.target.value)} />
            </div>
          </div>
        </div>

        {/* Summary */}
        {form.name && form.patientIdentifier && selectedNurse && (
          <div className="card" style={{ background: "rgba(45,46,143,0.03)", border: "1px solid rgba(45,46,143,0.12)" }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--navy)", marginBottom: 10 }}>Admission Summary</h3>
            <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 6, color: "#334155" }}>
              <div><strong>Patient:</strong> {form.name} ({form.patientIdentifier})</div>
              <div><strong>Ward:</strong> {form.ward || selectedNurse.ward || "—"} · <strong>Bed:</strong> {form.bedNumber || "—"}</div>
              <div><strong>Physician:</strong> {form.attendingPhysician || "—"}</div>
              <div><strong>Assigned Nurse:</strong> {selectedNurse.name} ({selectedNurse.employee_id})</div>
            </div>
          </div>
        )}

        <button className="btn btn-primary" style={{ width: "100%", marginBottom: 32 }} onClick={admit} disabled={saving}>
          <UserPlus size={15} />
          {saving ? "Admitting…" : "Admit Patient"}
        </button>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}