import Sidebar from "@/components/Sidebar";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { PlusCircle, FileText, Mic, UserPlus } from "lucide-react";
export const revalidate = 0;
async function getStats() {
  try {
    const sql = getDb();

    const totalResult = (await sql`
      SELECT COUNT(*)::int AS c
      FROM nursing_notes
    `) as any[];

    const todayResult = (await sql`
      SELECT COUNT(*)::int AS c
      FROM nursing_notes
      WHERE created_at::date = CURRENT_DATE
    `) as any[];

    const soapResult = (await sql`
      SELECT COUNT(*)::int AS c
      FROM nursing_notes
      WHERE note_type = 'SOAP'
    `) as any[];

    const sbarResult = (await sql`
      SELECT COUNT(*)::int AS c
      FROM nursing_notes
      WHERE note_type = 'SBAR'
    `) as any[];

    const recent = (await sql`
      SELECT
        n.id,
        n.note_type,
        n.voice_input,
        n.status,
        n.created_at,
        p.name AS patient_name
      FROM nursing_notes n
      LEFT JOIN patients p
        ON n.patient_id = p.id
      ORDER BY n.created_at DESC
      LIMIT 6
    `) as any[];

    return {
      total: totalResult?.[0]?.c ?? 0,
      today: todayResult?.[0]?.c ?? 0,
      soap: soapResult?.[0]?.c ?? 0,
      sbar: sbarResult?.[0]?.c ?? 0,
      recent,
    };
  } catch (err) {
    console.error(err);

    return {
      total: 0,
      today: 0,
      soap: 0,
      sbar: 0,
      recent: [],
    };
  }
}

function badgeClass(type: string) {
  switch (type) {
    case "SOAP":
      return "badge badge-soap";
    case "SBAR":
      return "badge badge-sbar";
    case "ASSESSMENT":
      return "badge badge-assessment";
    case "DISCHARGE":
      return "badge badge-discharge";
    default:
      return "badge badge-general";
  }
}

export default async function Dashboard() {
  const s = await getStats();

  return (
    <div className="layout">
      <Sidebar />

      <main className="main">
        <div className="page-header">
          <h2>Dashboard</h2>
          <p>Clinical documentation overview</p>
        </div>

        <div className="stats-grid">
          <div
            className="card"
            style={{ textAlign: "center", marginBottom: 0 }}
          >
            <div className="stat-num">{s.total}</div>
            <div className="stat-label">Total Notes</div>
          </div>

          <div
            className="card"
            style={{ textAlign: "center", marginBottom: 0 }}
          >
            <div className="stat-num">{s.today}</div>
            <div className="stat-label">Today</div>
          </div>

          <div
            className="card"
            style={{ textAlign: "center", marginBottom: 0 }}
          >
            <div className="stat-num">{s.soap}</div>
            <div className="stat-label">SOAP</div>
          </div>

          <div
            className="card"
            style={{ textAlign: "center", marginBottom: 0 }}
          >
            <div className="stat-num">{s.sbar}</div>
            <div className="stat-label">SBAR</div>
          </div>
        </div>

        <div className="btn-row mb-3">
  <Link href="/new-note" className="btn btn-primary">
    <PlusCircle size={15}/>New Note
  </Link>
  <Link href="/admit" className="btn btn-secondary">
    <UserPlus size={15}/>Admit
  </Link>
  <Link href="/new-note?voice=1" className="btn btn-ghost">
    <Mic size={15}/>Voice
  </Link>
  <Link href="/notes" className="btn btn-ghost">
    <FileText size={15}/>All Notes
  </Link>
</div>

        <div className="card">
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: "var(--navy)",
              marginBottom: 14,
            }}
          >
            Recent Notes
          </h3>

          {s.recent.length === 0 ? (
            <div className="empty">
              No notes yet. Create your first note.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "2px solid var(--border)",
                    }}
                  >
                    <th style={{ padding: "8px" }}>Patient</th>
                    <th style={{ padding: "8px" }}>Type</th>
                    <th style={{ padding: "8px" }}>Via</th>
                    <th style={{ padding: "8px" }}>Status</th>
                    <th style={{ padding: "8px" }}>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {s.recent.map((note: any) => (
                    <tr key={note.id}>
                      <td style={{ padding: "8px" }}>
                        {note.patient_name || "—"}
                      </td>

                      <td style={{ padding: "8px" }}>
                        <span className={badgeClass(note.note_type)}>
                          {note.note_type}
                        </span>
                      </td>

                      <td style={{ padding: "8px" }}>
                        {note.voice_input ? "voice" : "text"}
                      </td>

                      <td style={{ padding: "8px" }}>{note.status}</td>

                      <td style={{ padding: "8px" }}>
                        {new Date(note.created_at).toLocaleDateString()}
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