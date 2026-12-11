import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMistralApiKey, getMistralModel } from "@/lib/mistral";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ServiceStatus {
  ok: boolean;
  detail: string;
}

async function checkDatabase(): Promise<ServiceStatus> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, detail: "connected" };
  } catch {
    return { ok: false, detail: "database unreachable" };
  }
}

export async function GET() {
  const database = await checkDatabase();

  const mistral: ServiceStatus = getMistralApiKey()
    ? { ok: true, detail: `configured (${getMistralModel()})` }
    : { ok: false, detail: "MISTRAL_API_KEY missing" };

  const resend: ServiceStatus = process.env.RESEND_API_KEY
    ? { ok: true, detail: "configured" }
    : { ok: false, detail: "RESEND_API_KEY missing" };

  const payments: ServiceStatus = process.env.PAYSTACK_SECRET_KEY || process.env.STRIPE_SECRET_KEY
    ? { ok: true, detail: "configured" }
    : { ok: false, detail: "no payment keys configured (optional)" };

  const healthy = database.ok;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "dothost",
      timestamp: new Date().toISOString(),
      checks: { database, mistral, resend, payments },
    },
    { status: healthy ? 200 : 503 }
  );
}
