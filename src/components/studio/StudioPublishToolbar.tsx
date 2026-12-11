"use client";

import { useState } from "react";

interface StudioPublishToolbarProps {
  projectId: string;
  subdomain: string;
  customDomain?: string | null;
  published: boolean;
  rootDomain: string;
}

type Provider = "vercel" | "cloudflare";

export default function StudioPublishToolbar({
  projectId,
  subdomain,
  customDomain,
  published,
  rootDomain,
}: StudioPublishToolbarProps) {
  const [provider, setProvider] = useState<Provider>("vercel");
  const [deployOpen, setDeployOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const liveUrl = `http://${subdomain}.${rootDomain}`;

  async function deploy() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, provider }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Deployment failed.");
      } else {
        setMessage(data.message ?? "Deployment triggered.");
      }
    } catch {
      setError("Network error during deployment.");
    } finally {
      setBusy(false);
      setDeployOpen(false);
    }
  }

  async function exportZip() {
    setError("");
    setMessage("Building your Next.js ZIP…");
    try {
      const response = await fetch(`/api/projects/${projectId}/export`);
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Export failed.");
        setMessage("");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${subdomain}-nextjs.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage("Download started.");
    } catch {
      setError("Export failed.");
      setMessage("");
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={
            published
              ? "rounded-full bg-green-500/15 px-3 py-1 text-xs font-medium text-green-400"
              : "rounded-full border border-white/10 px-3 py-1 text-xs opacity-70"
          }
        >
          {published ? "Live" : "Draft"}
        </span>

        <a
          href={liveUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[var(--accent)] hover:underline"
        >
          {liveUrl}
          {customDomain ? ` · ${customDomain}` : ""}
        </a>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            onClick={exportZip}
            disabled={busy}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium disabled:opacity-60"
          >
            Export Next.js ZIP
          </button>

          <div className="relative">
            <button
              onClick={() => setDeployOpen((open) => !open)}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              {published ? "Redeploy" : "Publish Live"} ▾
            </button>
            {deployOpen && (
              <div className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-white/10 bg-[var(--bg)] p-2 shadow-xl">
                <label className="flex items-center gap-2 rounded px-2 py-1.5 text-sm">
                  <input
                    type="radio"
                    checked={provider === "vercel"}
                    onChange={() => setProvider("vercel")}
                  />
                  Vercel
                </label>
                <label className="flex items-center gap-2 rounded px-2 py-1.5 text-sm">
                  <input
                    type="radio"
                    checked={provider === "cloudflare"}
                    onChange={() => setProvider("cloudflare")}
                  />
                  Cloudflare
                </label>
                <button
                  onClick={deploy}
                  disabled={busy}
                  className="mt-1 w-full rounded bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Deploying…" : `Deploy to ${provider}`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {message && <p className="mt-2 text-sm opacity-80">{message}</p>}
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
