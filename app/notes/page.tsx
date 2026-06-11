"use client";
import Sidebar from "@/components/Sidebar";
import { useEffect, useState, useCallback } from "react";
import { Search, Trash2, ArrowLeft } from "lucide-react";

const TYPES = ["ALL", "SOAP", "SBAR", "ASSESSMENT", "DISCHARGE", "GENERAL"];

type Note = {
  id: string;
  note_type: string;
  patient_name?: string;
  patient_identifier?: string;
  ward?: string;
  bed_number?: string;
  attending_physician?: string;
  voice_input: boolean;
  status: string;
  created_at: string;
  raw_input?: string;
  generated_note?: string;
};

const badgeClass = (t: string) =>
  ({
    SOAP: "badge badge-soap",
    SBAR: "badge badge-sbar",
    ASSESSMENT: "badge badge-assessment",
    DISCHARGE: "badge badge-discharge",
    GENERAL: "badge badge-general",
  }[t] || "badge badge-general");

function InputTypePill({ voice }: { voice: boolean }) {
  return (
    <span
      style={{
        fontSize: 11,
        color: "var(--text-muted)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 10,
        padding: "1px 8px",
        fontWeight: 500,
      }}
    >
      {voice ? "Voice" : "Text"}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const isDraft = status === "draft";
  return (
    <span
      style={{
        fontSize: 11,
        color: isDraft ? "var(--amber, #b45309)" : "var(--green, #15803d)",
        background: isDraft ? "rgba(180,83,9,0.08)" : "rgba(21,128,61,0.08)",
        border: `1px solid ${isDraft ? "rgba(180,83,9,0.2)" : "rgba(21,128,61,0.2)"}`,
        borderRadius: 10,
        padding: "1px 8px",
        fontWeight: 500,
        textTransform: "capitalize",
      }}
    >
      {status}
    </span>
  );
}

function RenderNote({ text }: { text: string }) {
  return (
    <div className="note-output">
      {text.split("\n").map((line, i) => {
        const m = line.match(/^\*\*(.+?)\*\*(.*)$/);
        return m ? (
          <div key={i} style={{ marginTop: i > 0 ? 14 : 0 }}>
            <strong
              style={{
                color: "var(--navy)",
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              {m[1]}
            </strong>
            {m[2]}
          </div>
        ) : (
          <div key={i} style={{ minHeight: line.trim() ? undefined : 6 }}>
            {line}
          </div>
        );
      })}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      style={{
        padding: "48px 24px",
        textAlign: "center",
        color: "var(--text-muted)",
        fontSize: 14,
      }}
    >
      {message}
    </div>
  );
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url = filter !== "ALL" ? `/api/notes?type=${filter}` : "/api/notes";
      const r = await fetch(url);
      if (!r.ok) throw new Error("Failed to fetch notes");
      const d = await r.json();
      setNotes(d.notes || []);
    } catch {
      showToast("Failed to load notes.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = notes.filter((n) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      (n.patient_name || "").toLowerCase().includes(s) ||
      (n.patient_identifier || "").toLowerCase().includes(s) ||
      n.note_type.toLowerCase().includes(s)
    );
  });

  async function handleDelete(id: string) {
    if (!confirm("Delete this note? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (selected?.id === id) setSelected(null);
      showToast("Note deleted.");
    } catch {
      showToast("Failed to delete note.");
    } finally {
      setDeleting(false);
    }
  }

  const showDetail = !!selected;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">

        {/* Mobile back button */}
        {showDetail && (
          <button
            className="btn btn-ghost btn-sm mb-3"
            style={{ display: "flex" }}
            onClick={() => setSelected(null)}
          >
            <ArrowLeft size={14} /> Back to list
          </button>
        )}

        {/* List header + filters — hidden on mobile when detail open */}
        <div style={{ display: showDetail ? "none" : "block" }}>
          <div className="page-header">
            <h2>All Notes</h2>
            <p>
              {loading
                ? "Loading…"
                : `${filtered.length} ${filtered.length === 1 ? "note" : "notes"}${
                    search ? " found" : ""
                  }`}
            </p>
          </div>

          <div className="search-wrap mb-3">
            <Search size={14} />
            <input
              className="search-input"
              placeholder="Search patient, MRN, type…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="chips">
            {TYPES.map((t) => (
              <button
                key={t}
                className={`chip ${filter === t ? "active" : ""}`}
                onClick={() => {
                  setFilter(t);
                  setSelected(null);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="notes-layout">
          {/* Note list */}
          <div
            className="card"
            style={{ padding: 0, overflow: "hidden" }}
            id="note-list-col"
          >
            <style>{`@media(max-width:899px){#note-list-col{display:${
              showDetail ? "none" : "block"
            }}}`}</style>

            {loading ? (
              <EmptyState message="Loading notes…" />
            ) : filtered.length === 0 ? (
              <EmptyState
                message={
                  search
                    ? `No notes matching "${search}"`
                    : "No notes in this category."
                }
              />
            ) : (
              <div className="note-list">
                {filtered.map((n) => (
                  <div
                    key={n.id}
                    className={`note-list-item ${
                      selected?.id === n.id ? "selected" : ""
                    }`}
                    onClick={() => setSelected(n)}
                  >
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 14,
                        color: "var(--navy)",
                      }}
                    >
                      {n.patient_name || "Anonymous"}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        marginTop: 5,
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <span className={badgeClass(n.note_type)}>
                        {n.note_type}
                      </span>
                      <span className="text-muted" style={{ fontSize: 11 }}>
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                      <StatusPill status={n.status} />
                      <InputTypePill voice={n.voice_input} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Note detail */}
          {selected && (
            <div className="card detail-scroll">
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 17,
                      color: "var(--navy)",
                    }}
                  >
                    {selected.patient_name || "Anonymous"}
                  </div>

                  <div className="text-muted mt-2" style={{ fontSize: 12 }}>
                    {[
                      selected.patient_identifier &&
                        `MRN: ${selected.patient_identifier}`,
                      selected.ward && `Ward: ${selected.ward}`,
                      selected.bed_number && `Bed: ${selected.bed_number}`,
                      selected.attending_physician &&
                        `${selected.attending_physician}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      marginTop: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <span className={badgeClass(selected.note_type)}>
                      {selected.note_type}
                    </span>
                    <StatusPill status={selected.status} />
                    <InputTypePill voice={selected.voice_input} />
                    <span className="text-muted" style={{ fontSize: 11 }}>
                      {new Date(selected.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(selected.id)}
                  disabled={deleting}
                  title="Delete note"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="divider" />

              {/* Note content */}
              {selected.generated_note ? (
                <RenderNote text={selected.generated_note} />
              ) : (
                <div className="note-output">
                  {selected.raw_input || "No content"}
                </div>
              )}
            </div>
          )}

          {/* Desktop: empty detail state */}
          {!selected && !loading && filtered.length > 0 && (
            <div
              className="card"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted)",
                fontSize: 14,
                minHeight: 200,
              }}
            >
              Select a note to view details
            </div>
          )}
        </div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}