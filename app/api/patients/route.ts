import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sql = getDb();
    const { searchParams } = new URL(req.url);
    const nurseId = searchParams.get("nurse_id");

    if (!nurseId) return NextResponse.json({ patients: [] });

    const patients = await sql`
      SELECT id, name, patient_identifier, ward, bed_number, attending_physician, is_discharged, discharged_at
      FROM patients
      WHERE nurse_id = ${nurseId} AND is_discharged = false
      ORDER BY name ASC
    `;

    return NextResponse.json({ patients });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sql = getDb();
    const { name, patientIdentifier, ward, bedNumber, attendingPhysician, nurseId } = await req.json();
    const [patient] = await sql`
      INSERT INTO patients (name, patient_identifier, ward, bed_number, attending_physician, nurse_id)
      VALUES (${name}, ${patientIdentifier}, ${ward || null}, ${bedNumber || null}, ${attendingPhysician || null}, ${nurseId || null})
      ON CONFLICT (patient_identifier) DO UPDATE SET
        name = EXCLUDED.name, ward = EXCLUDED.ward,
        bed_number = EXCLUDED.bed_number, attending_physician = EXCLUDED.attending_physician,
        nurse_id = EXCLUDED.nurse_id
      RETURNING *
    `;
    return NextResponse.json({ patient }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sql = getDb();
    const { patientId, isdischarged } = await req.json();
    const [patient] = await sql`
      UPDATE patients SET
        is_discharged = ${isdischarged},
        discharged_at = ${isdischarged ? new Date().toISOString() : null}
      WHERE id = ${patientId}
      RETURNING *
    `;
    return NextResponse.json({ patient });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}