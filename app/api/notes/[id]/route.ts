import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sql = getDb();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const limit = Number(searchParams.get("limit") ?? "20");

    const notes = type
      ? await sql`
          SELECT n.*, p.name AS patient_name, p.patient_identifier, p.ward, p.bed_number,
            nu.name AS nurse_name
          FROM nursing_notes n
          LEFT JOIN patients p ON n.patient_id = p.id
          LEFT JOIN nurses nu ON n.nurse_id = nu.id
          WHERE n.note_type = ${type}
          ORDER BY n.created_at DESC LIMIT ${limit}
        `
      : await sql`
          SELECT n.*, p.name AS patient_name, p.patient_identifier, p.ward, p.bed_number,
            nu.name AS nurse_name
          FROM nursing_notes n
          LEFT JOIN patients p ON n.patient_id = p.id
          LEFT JOIN nurses nu ON n.nurse_id = nu.id
          ORDER BY n.created_at DESC LIMIT ${limit}
        `;

    return NextResponse.json({ notes });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sql = getDb();
    const { patientId, nurseId, noteType, rawInput, generatedNote, voiceInput } = await req.json();

    if (!patientId) return NextResponse.json({ error: "patientId required" }, { status: 400 });

    const [note] = await sql`
      INSERT INTO nursing_notes (patient_id, nurse_id, note_type, raw_input, generated_note, voice_input, status)
      VALUES (${patientId}, ${nurseId || null}, ${noteType}, ${rawInput || null}, ${generatedNote || null}, ${Boolean(voiceInput)}, 'draft')
      RETURNING *
    `;

    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}