import Sidebar from "@/components/Sidebar";
import { getDb } from "@/lib/db";

async function getNurses() {
  try {
    const sql = getDb();
    const nurses = await sql`
      SELECT n.*,
        COUNT(p.id) FILTER (WHERE p.is_discharged = false)::int AS active_patients
      FROM nurses n
      LEFT JOIN patients p ON p.nurse_id = n.id
      GROUP BY n.id
      ORDER BY n.name ASC
    `;
    return nurses as any[];
  } catch { return []; }
}

export default async function NursesPage() {
  const nurses = await getNurses();

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <div className="page-header">
          <h2>Nurses</h2>
          <p>{nurses.length} staff members</p>
        </div>

        {nurses.length === 0 ? (
          <div className="card">
            <div className="empty">No nurses found.</div>
          </div>
        ) : (
          <>
            {/* Desktop View: Full Data Table (Hidden on Mobile) */}
            <div className="card hidden md:block">
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--border)" }}>
                      {["Name", "Employee ID", "Ward", "Active Patients"].map((h) => (
                        <th key={h} style={{ padding: "12px 8px", textAlign: "left", color: "var(--navy)", fontWeight: 700 }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {nurses.map((n) => (
                      <tr key={n.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "12px 8px", fontWeight: 600, color: "var(--navy)" }}>{n.name}</td>
                        <td style={{ padding: "12px 8px" }}>{n.employee_id}</td>
                        <td style={{ padding: "12px 8px" }}>{n.ward || "—"}</td>
                        <td style={{ padding: "12px 8px" }}>
                          <span style={{
                            background: "rgba(45,46,143,0.1)",
                            color: "var(--navy)",
                            padding: "2px 10px",
                            borderRadius: 12,
                            fontWeight: 600,
                            fontSize: 12
                          }}>
                            {n.active_patients}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile View: Flexible Card List (Hidden on Desktop) */}
            <div className="block md:hidden space-y-3">
              {nurses.map((n) => (
                <div key={n.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: "var(--navy)" }}>
                        {n.name}
                      </div>
                      <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                        ID: {n.employee_id}
                      </div>
                    </div>
                    {n.ward && (
                      <span className="badge badge-general" style={{ textTransform: "uppercase" }}>
                        {n.ward}
                      </span>
                    )}
                  </div>
                  
                  <div className="divider" style={{ margin: "10px 0" }} />
                  
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="text-muted" style={{ fontSize: 13 }}>Active Patients</span>
                    <span style={{
                      background: "rgba(45,46,143,0.1)",
                      color: "var(--navy)",
                      padding: "3px 12px",
                      borderRadius: 12,
                      fontWeight: 700,
                      fontSize: 13
                    }}>
                      {n.active_patients}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}