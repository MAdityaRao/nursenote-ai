import Sidebar from "@/components/Sidebar";
import { getDb } from "@/lib/db";

async function getPatients() {
  try {
    const sql = getDb();
    const patients = await sql`
      SELECT p.*, n.name AS nurse_name, n.employee_id AS nurse_emp_id
      FROM patients p
      LEFT JOIN nurses n ON p.nurse_id = n.id
      ORDER BY p.created_at DESC
    `;
    return patients as any[];
  } catch { return []; }
}

export default async function PatientsPage() {
  const patients = await getPatients();
  const active = patients.filter(p => !p.is_discharged);
  const discharged = patients.filter(p => p.is_discharged);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="page-header">
          <h2>Patients</h2>
          <p>{active.length} active · {discharged.length} discharged</p>
        </div>

        {/* Active Patients Section */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>Active Patients</h3>
          {active.length === 0 ? <div className="empty">No active patients.</div> : (
            <>
              {/* Desktop Grid Layout (Hidden on Mobile) */}
              <div className="hidden md:block" style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--border)" }}>
                      {["Name","MRN","Ward","Bed","Physician","Nurse","Admitted"].map(h => (
                        <th key={h} style={{ padding: "8px", textAlign: "left" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {active.map(p => (
                      <tr key={p.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "8px", fontWeight: 600 }}>{p.name}</td>
                        <td style={{ padding: "8px" }}>{p.patient_identifier}</td>
                        <td style={{ padding: "8px" }}>{p.ward}</td>
                        <td style={{ padding: "8px" }}>{p.bed_number}</td>
                        <td style={{ padding: "8px" }}>{p.attending_physician}</td>
                        <td style={{ padding: "8px" }}>{p.nurse_name || "—"}</td>
                        <td style={{ padding: "8px" }}>{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Flex Cards Layout (Hidden on Desktop) */}
              <div className="block md:hidden" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {active.map(p => (
                  <div key={p.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, background: "var(--cream)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "var(--navy)" }}>{p.name}</div>
                      <span className="badge badge-general" style={{ fontSize: 11 }}>MRN: {p.patient_identifier}</span>
                    </div>
                    
                    <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 4 }} className="text-muted">
                      <div><strong>Location:</strong> Ward {p.ward || "—"} · Bed {p.bed_number || "—"}</div>
                      <div><strong>Physician:</strong> {p.attending_physician || "—"}</div>
                      <div><strong>Assigned Nurse:</strong> {p.nurse_name || "—"}</div>
                      <div style={{ marginTop: 4, fontSize: 11, borderTop: "1px dashed var(--border)", paddingTop: 4 }}>
                        <strong>Admitted:</strong> {new Date(p.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Discharged Patients Section */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--navy)", marginBottom: 12 }}>Discharged Patients</h3>
          {discharged.length === 0 ? <div className="empty">No discharged patients.</div> : (
            <>
              {/* Desktop Grid Layout (Hidden on Mobile) */}
              <div className="hidden md:block" style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--border)" }}>
                      {["Name","MRN","Ward","Nurse","Discharged On"].map(h => (
                        <th key={h} style={{ padding: "8px", textAlign: "left" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {discharged.map(p => (
                      <tr key={p.id} style={{ borderBottom: "1px solid var(--border)", opacity: 0.6 }}>
                        <td style={{ padding: "8px", fontWeight: 600 }}>{p.name}</td>
                        <td style={{ padding: "8px" }}>{p.patient_identifier}</td>
                        <td style={{ padding: "8px" }}>{p.ward}</td>
                        <td style={{ padding: "8px" }}>{p.nurse_name || "—"}</td>
                        <td style={{ padding: "8px" }}>{p.discharged_at ? new Date(p.discharged_at).toLocaleDateString() : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Flex Cards Layout (Hidden on Desktop) */}
              <div className="block md:hidden" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {discharged.map(p => (
                  <div key={p.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, background: "#fff", opacity: 0.75 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "var(--navy)" }}>{p.name}</div>
                      <span className="badge badge-general" style={{ fontSize: 11 }}>MRN: {p.patient_identifier}</span>
                    </div>
                    
                    <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 4 }} className="text-muted">
                      <div><strong>Ward:</strong> {p.ward || "—"}</div>
                      <div><strong>Assigned Nurse:</strong> {p.nurse_name || "—"}</div>
                      <div style={{ marginTop: 4, fontSize: 11, borderTop: "1px dashed var(--border)", paddingTop: 4 }}>
                        <strong>Discharged On:</strong> {p.discharged_at ? new Date(p.discharged_at).toLocaleDateString() : "—"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}