import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const sql = getDb();
    const nurses = await sql`SELECT id, name, employee_id, ward FROM nurses ORDER BY name ASC`;
    return NextResponse.json({ nurses });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sql = getDb();
    const { name, employeeId, ward } = await req.json();
    const [nurse] = await sql`
      INSERT INTO nurses (name, employee_id, ward)
      VALUES (${name}, ${employeeId}, ${ward || null})
      ON CONFLICT (employee_id) DO UPDATE SET name = EXCLUDED.name, ward = EXCLUDED.ward
      RETURNING *
    `;
    return NextResponse.json({ nurse }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}