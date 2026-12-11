import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: auth.user.id },
    include: {
      workspace: {
        include: { projects: { select: { id: true, name: true, subdomain: true, published: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    workspaces: memberships.map((membership) => ({
      id: membership.workspace.id,
      name: membership.workspace.name,
      slug: membership.workspace.slug,
      isAgency: membership.workspace.isAgency,
      role: membership.role,
      projects: membership.workspace.projects,
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: { name?: unknown; isAgency?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 60) {
    return NextResponse.json({ error: "Workspace name must be 2-60 characters." }, { status: 400 });
  }
  const isAgency = body.isAgency === true;

  const slug = `ws-${auth.user.id.slice(-8).toLowerCase()}-${Date.now().toString(36)}`;

  const workspace = await prisma.workspace.create({
    data: {
      name,
      slug,
      isAgency,
      members: { create: { userId: auth.user.id, role: isAgency ? "OWNER" : "OWNER" } },
    },
  });

  return NextResponse.json({ workspace: { id: workspace.id, name: workspace.name, slug: workspace.slug } });
}
