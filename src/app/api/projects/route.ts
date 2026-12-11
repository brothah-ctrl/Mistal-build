import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMembership, requireUser } from "@/lib/auth";
import { normalizeManifest } from "@/types/manifest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "app",
  "admin",
  "dashboard",
  "studio",
  "agency",
  "login",
  "register",
  "mail",
  "sites",
]);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: auth.user.id },
    select: { workspaceId: true },
  });

  const projects = await prisma.project.findMany({
    where: { workspaceId: { in: memberships.map((m) => m.workspaceId) } },
    include: { workspace: { select: { name: true, slug: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ projects });
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: {
    workspaceId?: unknown;
    name?: unknown;
    subdomain?: unknown;
    projectType?: unknown;
    manifest?: unknown;
    themeId?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const projectType = body.projectType === "LANDING" || body.projectType === "PORTFOLIO" ? body.projectType : "STORE";
  const themeId = typeof body.themeId === "string" && body.themeId.trim() ? body.themeId.trim() : "electric-midnight";

  if (!workspaceId || !name) {
    return NextResponse.json({ error: "workspaceId and name are required." }, { status: 400 });
  }

  const membership = await getMembership(auth.user.id, workspaceId);
  if (!membership || membership.role === "MEMBER") {
    return NextResponse.json({ error: "You cannot create projects in this workspace." }, { status: 403 });
  }

  let subdomain = typeof body.subdomain === "string" ? slugify(body.subdomain) : "";
  if (!subdomain) subdomain = slugify(name) || "site";
  if (RESERVED_SUBDOMAINS.has(subdomain)) subdomain = `${subdomain}-store`;
  if (!SUBDOMAIN_RE.test(subdomain)) {
    return NextResponse.json(
      { error: "Subdomain may only contain lowercase letters, numbers and hyphens." },
      { status: 400 }
    );
  }

  const clash = await prisma.project.findUnique({ where: { subdomain } });
  if (clash) {
    subdomain = `${subdomain}-${Date.now().toString(36).slice(-4)}`;
  }

  const manifest = normalizeManifest(body.manifest, name);

  const project = await prisma.project.create({
    data: {
      workspaceId,
      name,
      projectType,
      subdomain,
      themeId,
      manifestJson: manifest as unknown as object,
    },
  });

  return NextResponse.json({ project });
}
