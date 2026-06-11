import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audio = formData.get("audio") as Blob | null;

    if (!audio) {
      return NextResponse.json(
        { error: "No audio received" },
        { status: 400 }
      );
    }

    console.log("Audio Type:", audio.type);
    console.log("Audio Size:", audio.size);

    const file = new File([audio], "audio.wav", { type: "audio/wav" });

  const sarvamForm = new FormData();
  sarvamForm.append("file", file);
  sarvamForm.append("model", "saarika:v2.5");
  sarvamForm.append("language_code", "en-IN");

    const response = await fetch(
      "https://api.sarvam.ai/speech-to-text",
      {
        method: "POST",
        headers: {
          "api-subscription-key": process.env.SARVAM_API_KEY!,
        },
        body: sarvamForm,
      }
    );

    const text = await response.text();

    console.log("Status:", response.status);
    console.log("Sarvam Response:", text);

    if (!response.ok) {
      return NextResponse.json(
        {
          error: text,
        },
        {
          status: response.status,
        }
      );
    }

    const data = JSON.parse(text);

    return NextResponse.json({
      transcript:
        data.transcript ??
        data.text ??
        data.output ??
        "",
    });
  } catch (e) {
    console.error(e);

    return NextResponse.json(
      {
        error: String(e),
      },
      {
        status: 500,
      }
    );
  }
}