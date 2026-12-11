import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, requireUser } from "@/lib/auth";
import { buildStandaloneSiteZip } from "@/lib/exportUtils";
import { normalizeManifest } from "@/types/manifest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const manifest = normalizeManifest(project.manifestJson, project.name);

  try {
    const zip = await buildStandaloneSiteZip(manifest, project.name);
    const body = new Uint8Array(zip);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${project.subdomain}-nextjs.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to build the export archive." }, { status: 500 });
  }
}
