import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess, requireUser } from "@/lib/auth";
import {
  MistralError,
  manifestPatchSystemPrompt,
  mistralChatStream,
  parseManifestFromText,
  readMistralStream,
} from "@/lib/mistral";
import { SiteManifest, normalizeManifest } from "@/types/manifest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  projectId?: unknown;
  prompt?: unknown;
  currentManifest?: unknown;
  history?: unknown;
}

interface HistoryEntry {
  role: unknown;
  content: unknown;
}

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";

  if (!projectId) {
    return Response.json({ error: "projectId is required." }, { status: 400 });
  }
  if (prompt.length === 0) {
    return Response.json({ error: "prompt is required." }, { status: 400 });
  }
  if (prompt.length > 2000) {
    return Response.json({ error: "prompt is too long (max 2000 characters)." }, { status: 400 });
  }

  const { project, membership } = await requireProjectAccess(projectId, auth.user.id);
  if (!project) {
    return Response.json({ error: "Project not found." }, { status: 404 });
  }
  if (!membership) {
    return Response.json({ error: "You do not have access to this project." }, { status: 403 });
  }

  if (auth.user.aiCredits < 1) {
    return Response.json({ error: "You are out of AI credits." }, { status: 402 });
  }

  const fallbackBrand = project.name;
  const currentManifest: SiteManifest = normalizeManifest(
    body.currentManifest ?? project.manifestJson,
    fallbackBrand
  );

  const historyMessages: Array<{ role: "user" | "assistant"; content: string }> = [];
  if (Array.isArray(body.history)) {
    for (const entry of (body.history as HistoryEntry[]).slice(-6)) {
      if (!entry || typeof entry !== "object") continue;
      const role = entry.role === "assistant" ? "assistant" : entry.role === "user" ? "user" : null;
      const content = typeof entry.content === "string" ? entry.content.trim() : "";
      if (role && content.length > 0 && content.length <= 4000) {
        historyMessages.push({ role, content });
      }
    }
  }

  let upstream: ReadableStream<Uint8Array>;
  try {
    upstream = await mistralChatStream([
      { role: "system", content: manifestPatchSystemPrompt() },
      ...historyMessages,
      {
        role: "user",
        content: [
          "Current manifest JSON:",
          JSON.stringify(currentManifest, null, 2),
          "",
          `Requested change: ${prompt}`,
        ].join("\n"),
      },
    ]);
  } catch (error) {
    if (error instanceof MistralError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Failed to start Mistral streaming." }, { status: 502 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let collected = "";
      try {
        await readMistralStream(upstream, (delta) => {
          collected += delta;
          controller.enqueue(encoder.encode(delta));
        });

        const updated = parseManifestFromText(collected, fallbackBrand);
        if (updated) {
          await prisma.project.update({
            where: { id: project.id },
            data: {
              manifestJson: updated as unknown as object,
              themeId: updated.theme?.themeId ?? project.themeId,
              headerVariant: updated.theme?.headerVariant ?? project.headerVariant,
            },
          });
          await prisma.user.update({
            where: { id: auth.user.id },
            data: { aiCredits: { decrement: 1 } },
          });
          controller.enqueue(
            encoder.encode(`\u0000MANIFEST:${JSON.stringify(updated)}\u0000`)
          );
        } else {
          controller.enqueue(
            encoder.encode(
              `\u0000ERROR:${JSON.stringify({
                error: "Mistral's reply could not be parsed into a valid manifest. No changes were saved.",
              })}\u0000`
            )
          );
        }
      } catch {
        try {
          controller.enqueue(
            encoder.encode(
              `\u0000ERROR:${JSON.stringify({ error: "Streaming failed mid-response. No changes were saved." })}\u0000`
            )
          );
        } catch {
          controller.close();
          return;
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      void upstream.cancel();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
