import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess, requireUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DeployRequestBody {
  projectId?: unknown;
  provider?: unknown;
}

function deployWebhookUrl(provider: string): string | null {
  if (provider === "vercel") {
    return process.env.VERCEL_DEPLOY_HOOK_URL?.trim() || null;
  }
  if (provider === "cloudflare") {
    return process.env.CLOUDFLARE_DEPLOY_WEBHOOK_URL?.trim() || null;
  }
  return null;
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: DeployRequestBody;
  try {
    body = (await request.json()) as DeployRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const provider = body.provider === "cloudflare" ? "cloudflare" : body.provider === "vercel" ? "vercel" : "";

  if (!projectId) {
    return NextResponse.json({ error: "projectId is required." }, { status: 400 });
  }
  if (!provider) {
    return NextResponse.json({ error: "provider must be 'vercel' or 'cloudflare'." }, { status: 400 });
  }

  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership || membership.role === "MEMBER") {
    return NextResponse.json({ error: "You cannot deploy this project." }, { status: 403 });
  }

  const webhook = deployWebhookUrl(provider);
  if (!webhook) {
    return NextResponse.json(
      {
        error: `No ${provider} deploy webhook configured. Set ${
          provider === "vercel" ? "VERCEL_DEPLOY_HOOK_URL" : "CLOUDFLARE_DEPLOY_WEBHOOK_URL"
        } and try again.`,
      },
      { status: 400 }
    );
  }

  let triggerOk = false;
  try {
    const response = await fetch(webhook, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
    });
    triggerOk = response.ok;
  } catch {
    triggerOk = false;
  }

  const updated = triggerOk
    ? await prisma.project.update({
        where: { id: project.id },
        data: { published: true },
      })
    : project;

  return NextResponse.json(
    {
      project: { id: updated.id, published: updated.published },
      provider,
      deployTriggered: triggerOk,
      message: triggerOk
        ? `Deployment to ${provider} triggered.`
        : `The ${provider} deploy hook could not be reached. The published state was unchanged.`,
    },
    { status: triggerOk ? 200 : 502 }
  );
}
