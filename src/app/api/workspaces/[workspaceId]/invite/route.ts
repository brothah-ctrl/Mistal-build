import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMembership, requireUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { workspaceId } = await context.params;
  const membership = await getMembership(auth.user.id, workspaceId);
  if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) {
    return NextResponse.json({ error: "Only owners and admins can invite members." }, { status: 403 });
  }

  let body: { email?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim() || "DOTHOST <onboarding@resend.dev>";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  if (!apiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured. Invites cannot be sent." },
      { status: 503 }
    );
  }

  let sent = false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `You're invited to ${workspace.name} on DOTHOST.CO`,
        html: [
          `<p>Hi,</p>`,
          `<p><strong>${auth.user.name}</strong> invited you to collaborate on <strong>${workspace.name}</strong> in DOTHOST.CO.</p>`,
          `<p><a href="${appUrl}/register">Create your account</a> to join the workspace.</p>`,
        ].join(""),
      }),
    });
    sent = response.ok;
  } catch {
    sent = false;
  }

  if (!sent) {
    return NextResponse.json({ error: "Failed to send the invite email." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
