import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  MistralError,
  manifestGenerationSystemPrompt,
  mistralChat,
  parseManifestFromText,
} from "@/lib/mistral";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface GenerateRequestBody {
  prompt?: unknown;
  city?: unknown;
  currency?: unknown;
  themeId?: unknown;
}

const CREDIT_COST = 1;

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: GenerateRequestBody;
  try {
    body = (await request.json()) as GenerateRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (prompt.length < 10) {
    return NextResponse.json(
      { error: "Describe your business in at least 10 characters." },
      { status: 400 }
    );
  }
  if (prompt.length > 4000) {
    return NextResponse.json({ error: "Prompt is too long (max 4000 characters)." }, { status: 400 });
  }

  const city = typeof body.city === "string" && body.city.trim() ? body.city.trim() : "Cape Town";
  const currency =
    typeof body.currency === "string" && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : "ZAR";
  const themeId = typeof body.themeId === "string" && body.themeId.trim() ? body.themeId.trim() : undefined;

  if (auth.user.aiCredits < CREDIT_COST) {
    return NextResponse.json(
      { error: "You are out of AI credits. Upgrade your plan to generate more sites." },
      { status: 402 }
    );
  }

  try {
    const completion = await mistralChat(
      [
        { role: "system", content: manifestGenerationSystemPrompt({ city, currency, themeId }) },
        { role: "user", content: prompt },
      ],
      { temperature: 0.6, maxTokens: 4096 }
    );

    const manifest = parseManifestFromText(completion, "My Store");
    if (!manifest) {
      return NextResponse.json(
        { error: "Mistral returned a response that could not be parsed into a site manifest. Try rephrasing your prompt." },
        { status: 502 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: { aiCredits: { decrement: CREDIT_COST } },
      select: { aiCredits: true },
    });

    return NextResponse.json({
      manifest,
      aiCredits: updated.aiCredits,
    });
  } catch (error) {
    if (error instanceof MistralError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unexpected error while generating the manifest." },
      { status: 500 }
    );
  }
}

export function GET() {
  return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
}

