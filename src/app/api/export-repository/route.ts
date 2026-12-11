import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import fs from "node:fs/promises";
import path from "node:path";
import { requireProjectAccess, requireUser } from "@/lib/auth";
import { REPOSITORY_EXCLUDED_DIRS, REPOSITORY_EXCLUDED_FILES } from "@/lib/exportUtils";
import { normalizeManifest } from "@/types/manifest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROJECT_ROOT = process.cwd();

async function addDirectory(zip: JSZip, dirPath: string, zipPath: string): Promise<void> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".gitignore" && entry.name !== ".env.example") {
      continue;
    }
    const absolute = path.join(dirPath, entry.name);
    const relative = path.join(zipPath, entry.name);
    if (entry.isDirectory()) {
      if (REPOSITORY_EXCLUDED_DIRS.has(entry.name)) continue;
      await addDirectory(zip, absolute, relative);
    } else if (entry.isFile()) {
      if (REPOSITORY_EXCLUDED_FILES.has(entry.name)) continue;
      zip.file(relative.split(path.sep).join("/"), await fs.readFile(absolute));
    }
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const projectId = request.nextUrl.searchParams.get("projectId") ?? "";
  if (!projectId) {
    return NextResponse.json({ error: "projectId query parameter is required." }, { status: 400 });
  }

  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership) {
    return NextResponse.json({ error: "You do not have access to this project." }, { status: 403 });
  }

  void normalizeManifest;

  try {
    const zip = new JSZip();
    await addDirectory(zip, PROJECT_ROOT, path.basename(PROJECT_ROOT));
    const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
    const body = new Uint8Array(buffer);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${project.subdomain}-repository.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to package the repository." }, { status: 500 });
  }
}
