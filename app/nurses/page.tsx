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

        <div className="card">
          {nurses.length === 0 ? <div className="empty">No nurses found.</div> : (
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                <thead>
                  <tr style={{ borderBottom:"2px solid var(--border)" }}>
                    {["Name","Employee ID","Ward","Active Patients"].map(h => (
                      <th key={h} style={{ padding:"8px", textAlign:"left" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {nurses.map(n => (
                    <tr key={n.id} style={{ borderBottom:"1px solid var(--border)" }}>
                      <td style={{ padding:"8px", fontWeight:600 }}>{n.name}</td>
                      <td style={{ padding:"8px" }}>{n.employee_id}</td>
                      <td style={{ padding:"8px" }}>{n.ward}</td>
                      <td style={{ padding:"8px" }}>
                        <span style={{
                          background:"rgba(45,46,143,0.1)", color:"var(--navy)",
                          padding:"2px 10px", borderRadius:12, fontWeight:600, fontSize:12
                        }}>
                          {n.active_patients}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}