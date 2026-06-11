import { NextRequest, NextResponse } from "next/server";

const PROMPTS: Record<string, string> = {
  SOAP: `You are a professional nursing documentation assistant. Generate a structured SOAP note using ONLY the information provided. Use these exact headers in bold: **SUBJECTIVE:** **OBJECTIVE:** **ASSESSMENT:** **PLAN:** Be concise, clinical, and professional. Output only the note, no preamble.`,
  SBAR: `You are a professional nursing documentation assistant. Generate a structured SBAR handover note. Use these exact headers in bold: **SITUATION:** **BACKGROUND:** **ASSESSMENT:** **RECOMMENDATION:** Be concise and clinical. Output only the note.`,
  ASSESSMENT: `You are a professional nursing documentation assistant. Generate a head-to-toe nursing assessment. Use these exact headers in bold: **PATIENT PRESENTATION:** **SYSTEM ASSESSMENT:** **VITAL SIGNS SUMMARY:** **NURSING DIAGNOSIS:** **NURSING INTERVENTIONS:** Output only the note.`,
  DISCHARGE: `You are a professional nursing documentation assistant. Generate a discharge summary note. Use these exact headers in bold: **PATIENT STATUS AT DISCHARGE:** **DISCHARGE DIAGNOSIS:** **TREATMENT SUMMARY:** **DISCHARGE INSTRUCTIONS:** **MEDICATIONS ON DISCHARGE:** **FOLLOW-UP PLAN:** Output only the note.`,
  GENERAL: `You are a professional nursing documentation assistant. Generate a progress/general nursing note with date context, patient status, nursing interventions, patient response, and notable observations. Use appropriate bold headers. Output only the note.`,
};

export async function POST(req: NextRequest) {
  try {
    const { rawInput, noteType, patientInfo } = await req.json();
    if (!rawInput || !noteType) {
      return NextResponse.json({ error: "rawInput and noteType are required" }, { status: 400 });
    }

    const systemPrompt = PROMPTS[noteType] || PROMPTS.GENERAL;
    const patientContext = patientInfo?.name
      ? `Patient: ${patientInfo.name}${patientInfo.patientId ? ` (MRN: ${patientInfo.patientId})` : ""}${patientInfo.ward ? `, Ward: ${patientInfo.ward}` : ""}${patientInfo.bedNumber ? `, Bed: ${patientInfo.bedNumber}` : ""}${patientInfo.attendingPhysician ? `, Physician: ${patientInfo.attendingPhysician}` : ""}\n\n`
      : "";

    const userPrompt = `${patientContext}Nurse input:\n${rawInput}`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 1500,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: err }, { status: 500 });
    }

    const data = await res.json();
    const generatedNote = data.choices?.[0]?.message?.content || "";
    return NextResponse.json({ generatedNote, noteType });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
