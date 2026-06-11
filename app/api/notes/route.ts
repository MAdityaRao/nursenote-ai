import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sql = getDb();

    const { searchParams } = new URL(req.url);

    const type = searchParams.get("type");
    const limit = Number(searchParams.get("limit") ?? "20");

    let notes: any[];

    if (type) {
      notes = (await sql`
        SELECT
          n.*,
          p.name AS patient_name,
          p.patient_identifier,
          p.ward,
          p.bed_number
        FROM nursing_notes n
        LEFT JOIN patients p
          ON n.patient_id = p.id
        WHERE n.note_type = ${type}
        ORDER BY n.created_at DESC
        LIMIT ${limit}
      `) as any[];
    } else {
      notes = (await sql`
        SELECT
          n.*,
          p.name AS patient_name,
          p.patient_identifier,
          p.ward,
          p.bed_number
        FROM nursing_notes n
        LEFT JOIN patients p
          ON n.patient_id = p.id
        ORDER BY n.created_at DESC
        LIMIT ${limit}
      `) as any[];
    }

    return NextResponse.json({
      notes,
    });
  } catch (err: unknown) {
    console.error(err);

    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : String(err),
      },
      {
        status: 500,
      }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const sql = getDb();

    const body = await req.json();

    const {
      patientName,
      patientIdentifier,
      ward,
      bedNumber,
      attendingPhysician,
      noteType,
      rawInput,
      generatedNote,
      voiceInput,
    } = body;

    let patientId: string | null = null;

    if (patientName || patientIdentifier) {
      const identifier =
        patientIdentifier || `ANON-${Date.now()}`;

      const result = (await sql`
        INSERT INTO patients (
          name,
          patient_identifier,
          ward,
          bed_number,
          attending_physician
        )
        VALUES (
          ${patientName || null},
          ${identifier},
          ${ward || null},
          ${bedNumber || null},
          ${attendingPhysician || null}
        )
        ON CONFLICT (patient_identifier)
        DO UPDATE SET
          name = EXCLUDED.name,
          ward = EXCLUDED.ward,
          bed_number = EXCLUDED.bed_number,
          attending_physician = EXCLUDED.attending_physician
        RETURNING id
      `) as any[];

      if (result.length > 0) {
        patientId = result[0].id;
      }
    }

    const note = (await sql`
      INSERT INTO nursing_notes (
        patient_id,
        note_type,
        raw_input,
        generated_note,
        voice_input,
        status
      )
      VALUES (
        ${patientId},
        ${noteType},
        ${rawInput || null},
        ${generatedNote || null},
        ${Boolean(voiceInput)},
        'draft'
      )
      RETURNING *
    `) as any[];

    return NextResponse.json(
      {
        note: note.length > 0 ? note[0] : null,
      },
      {
        status: 201,
      }
    );
  } catch (err: unknown) {
    console.error(err);

    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : String(err),
      },
      {
        status: 500,
      }
    );
  }
}