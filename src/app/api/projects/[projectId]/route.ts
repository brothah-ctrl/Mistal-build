import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess, requireUser } from "@/lib/auth";
import { normalizeManifest } from "@/types/manifest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;
const CUSTOM_DOMAIN_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { projectId } = await context.params;
  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership) {
    return NextResponse.json({ error: "You do not have access to this project." }, { status: 403 });
  }

  return NextResponse.json({ project });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { projectId } = await context.params;
  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership || membership.role === "MEMBER") {
    return NextResponse.json({ error: "You cannot edit this project." }, { status: 403 });
  }

  let body: {
    name?: unknown;
    subdomain?: unknown;
    customDomain?: unknown;
    manifest?: unknown;
    themeId?: unknown;
    headerVariant?: unknown;
    published?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    data.name = body.name.trim();
  }

  if (typeof body.subdomain === "string") {
    const subdomain = body.subdomain.trim().toLowerCase();
    if (!SUBDOMAIN_RE.test(subdomain)) {
      return NextResponse.json({ error: "Invalid subdomain format." }, { status: 400 });
    }
    data.subdomain = subdomain;
  }

  if (body.customDomain === null || body.customDomain === "") {
    data.customDomain = null;
  } else if (typeof body.customDomain === "string") {
    const domain = body.customDomain.trim().toLowerCase();
    if (!CUSTOM_DOMAIN_RE.test(domain)) {
      return NextResponse.json({ error: "Invalid custom domain format." }, { status: 400 });
    }
    data.customDomain = domain;
  }

  if (body.manifest !== undefined) {
    data.manifestJson = normalizeManifest(body.manifest, project.name) as unknown as object;
  }

  if (typeof body.themeId === "string" && body.themeId.trim()) {
    data.themeId = body.themeId.trim();
  }

  if (typeof body.headerVariant === "string" && body.headerVariant.trim()) {
    data.headerVariant = body.headerVariant.trim();
  }

  if (typeof body.published === "boolean") {
    data.published = body.published;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  if (data.subdomain && data.subdomain !== project.subdomain) {
    const clash = await prisma.project.findUnique({
      where: { subdomain: data.subdomain as string },
    });
    if (clash) {
      return NextResponse.json({ error: "That subdomain is already taken." }, { status: 409 });
    }
  }

  if (data.customDomain) {
    const clash = await prisma.project.findUnique({
      where: { customDomain: data.customDomain as string },
    });
    if (clash) {
      return NextResponse.json({ error: "That custom domain is already in use." }, { status: 409 });
    }
  }

  const updated = await prisma.project.update({
    where: { id: project.id },
    data: data as never,
  });

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { projectId } = await context.params;
  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) {
    return NextResponse.json({ error: "Only owners and admins can delete projects." }, { status: 403 });
  }

  await prisma.project.delete({ where: { id: project.id } });
  return NextResponse.json({ ok: true });
}
