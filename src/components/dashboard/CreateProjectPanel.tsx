"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEMO_TEMPLATE_MANIFEST } from "@/lib/demoManifest";

interface WorkspaceOption {
  id: string;
  name: string;
  role: string;
}

const THEME_OPTIONS = [
  { id: "electric-midnight", label: "Electric Midnight" },
  { id: "obsidian-gold", label: "Obsidian Gold" },
  { id: "titanium-light", label: "Titanium Light" },
];

export default function CreateProjectPanel({ workspaces }: { workspaces: WorkspaceOption[] }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [themeId, setThemeId] = useState("electric-midnight");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (!workspaceId) {
      setError("Create a workspace first.");
      return;
    }
    if (prompt.trim().length < 10) {
      setError("Describe your business in at least 10 characters.");
      return;
    }

    setLoading(true);
    setStatus("Mistral is designing your storefront…");
    try {
      const genResponse = await fetch("/api/ai/generate-manifest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, themeId, city: city.trim() || "Cape Town", currency: "ZAR" }),
      });
      const genData = (await genResponse.json()) as { manifest?: unknown; error?: string };
      if (!genResponse.ok || !genData.manifest) {
        setError(genData.error ?? "Generation failed.");
        setStatus("");
        return;
      }

      setStatus("Saving your project…");
      const manifest = genData.manifest as { meta?: { brandName?: string } };
      const createResponse = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          name: manifest.meta?.brandName ?? "My Store",
          manifest: genData.manifest,
          themeId,
        }),
      });
      const createData = (await createResponse.json()) as {
        project?: { id: string };
        error?: string;
      };
      if (!createResponse.ok || !createData.project) {
        setError(createData.error ?? "Could not save the project.");
        setStatus("");
        return;
      }

      router.push(`/studio/${createData.project.id}`);
    } catch {
      setError("Network error. Please try again.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  async function createFromTemplate(event: React.MouseEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (!workspaceId) {
      setError("Create a workspace first.");
      return;
    }
    setLoading(true);
    setStatus("Creating a demo storefront from the template…");
    try {
      const createResponse = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          name: DEMO_TEMPLATE_MANIFEST.meta.brandName,
          subdomain: "kasi-threads",
          manifest: DEMO_TEMPLATE_MANIFEST,
          themeId: DEMO_TEMPLATE_MANIFEST.theme?.themeId,
        }),
      });
      const createData = (await createResponse.json()) as {
        project?: { id: string };
        error?: string;
      };
      if (!createResponse.ok || !createData.project) {
        setError(createData.error ?? "Could not save the project.");
        setStatus("");
        return;
      }
      router.push(`/studio/${createData.project.id}`);
    } catch {
      setError("Network error. Please try again.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-white/10 bg-[var(--surface)] p-6">
      <h2 className="font-semibold">Generate a new storefront</h2>
      <p className="mt-1 text-sm opacity-70">
        One sentence is enough — e.g. “Vintage sneaker resale store in Soweto, delivery across Gauteng.”
      </p>
      <form onSubmit={generate} className="mt-4 space-y-3">
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          rows={3}
          placeholder="Describe your business…"
          className="w-full rounded-lg border border-white/10 bg-[var(--bg)] px-4 py-3 outline-none focus:border-[var(--accent)]"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
            className="rounded-lg border border-white/10 bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
          <select
            value={themeId}
            onChange={(event) => setThemeId(event.target.value)}
            className="rounded-lg border border-white/10 bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            {THEME_OPTIONS.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.label}
              </option>
            ))}
          </select>
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="City (default: Cape Town)"
            className="rounded-lg border border-white/10 bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {status && !error && <p className="text-sm opacity-80">{status}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[var(--accent)] px-6 py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Working…" : "Generate with Mistral (1 credit)"}
          </button>
          <button
            type="button"
            onClick={createFromTemplate}
            disabled={loading}
            className="rounded-lg border border-white/15 px-6 py-3 font-medium disabled:opacity-60"
          >
            Use demo template (no AI)
          </button>
        </div>
      </form>
    </section>
  );
}
