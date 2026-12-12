"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteManifest } from "@/types/manifest";
import { themeCssVars } from "@/lib/themes";
import Storefront from "@/components/storefront/Storefront";

interface BuilderWorkspaceProps {
  projectId: string;
  initialManifest: SiteManifest;
}

interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

type Viewport = "desktop" | "tablet" | "mobile";

const VIEWPORT_WIDTHS: Record<Viewport, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "390px",
};

const SUGGESTIONS = [
  "Rename the brand to Vuyo's Kitchen",
  "Change all prices up by 10%",
  "Add a category called Drinks with 3 items",
  "Make the headline more energetic",
];

export default function BuilderWorkspace({ projectId, initialManifest }: BuilderWorkspaceProps) {
  const [manifest, setManifest] = useState<SiteManifest>(initialManifest);
  const [prompt, setPrompt] = useState("");
  const [streamText, setStreamText] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [streamText]);

  const send = useCallback(
    async (text: string) => {
      const request = text.trim();
      if (!request || busy) return;

      setBusy(true);
      setError("");
      setStreamText("");
      setPrompt("");

      try {
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, prompt: request, currentManifest: manifest, history }),
        });

        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          setError(data.error ?? "The AI request failed.");
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          setError("Streaming is not supported by this connection.");
          return;
        }

        const decoder = new TextDecoder();
        let collected = "";
        let visibleStreamText = "";
        let updated = false;

        for (;;) {
          const { done, value } = await reader.read();
          if (done) {
            collected += decoder.decode();
            if (collected.length > 0) {
              visibleStreamText += collected;
              setStreamText(visibleStreamText);
            }
            break;
          }
          collected += decoder.decode(value, { stream: true });

          while (collected.length > 0) {
            const manifestIndex = collected.indexOf("\u0000MANIFEST:");
            const errorIndex = collected.indexOf("\u0000ERROR:");
            const markerIndexes = [manifestIndex, errorIndex].filter((index) => index >= 0);
            const markerIndex = markerIndexes.length > 0 ? Math.min(...markerIndexes) : -1;

            if (markerIndex === -1) {
              const markers = ["\u0000MANIFEST:", "\u0000ERROR:"];
              let retainedPrefixLength = 0;
              for (const marker of markers) {
                for (let length = 1; length < marker.length && length <= collected.length; length++) {
                  if (marker.startsWith(collected.slice(-length))) {
                    retainedPrefixLength = Math.max(retainedPrefixLength, length);
                  }
                }
              }
              const visibleChunk =
                retainedPrefixLength > 0
                  ? collected.slice(0, -retainedPrefixLength)
                  : collected;
              visibleStreamText += visibleChunk;
              setStreamText(visibleStreamText);
              collected =
                retainedPrefixLength > 0
                  ? collected.slice(-retainedPrefixLength)
                  : "";
              break;
            }

            if (markerIndex > 0) {
              visibleStreamText += collected.slice(0, markerIndex);
              setStreamText(visibleStreamText);
            }

            const isManifest = collected.startsWith("\u0000MANIFEST:", markerIndex);
            const payloadStart = markerIndex + (isManifest ? "\u0000MANIFEST:".length : "\u0000ERROR:".length);
            const payloadEnd = collected.indexOf("\u0000", payloadStart);
            if (payloadEnd === -1) {
              collected = collected.slice(markerIndex);
              break;
            }

            const payloadText = collected.slice(payloadStart, payloadEnd);
            collected = collected.slice(payloadEnd + 1);

            try {
              if (isManifest) {
                const next = JSON.parse(payloadText) as SiteManifest;
                setManifest(next);
                setHistory((prev) => [
                  ...prev.slice(-5),
                  { role: "user", content: request },
                  { role: "assistant", content: visibleStreamText.trim() || request },
                ]);
                updated = true;
              } else {
                const payload = JSON.parse(payloadText) as { error?: string };
                setError(payload.error ?? "The AI reply could not be applied.");
                updated = true;
              }
            } catch {
              setError("The AI reply contained invalid data.");
              updated = true;
            }
          }
        }

        if (!updated) {
          setError("The AI reply did not include a valid manifest. Try rephrasing.");
        }
      } catch {
        setError("Connection interrupted. No changes were saved.");
      } finally {
        setBusy(false);
        setStreamText("");
      }
    },
    [busy, history, manifest, projectId]
  );

  return (
    <div className="flex min-h-[70vh] flex-col gap-4 lg:flex-row">
      <div className="flex w-full flex-col lg:w-96">
        <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
          <h2 className="font-semibold">Ask Mistral to edit your site</h2>
          <p className="mt-1 text-xs opacity-70">
            Changes stream live and are saved to the manifest automatically.
          </p>
          <div ref={logRef} className="mt-3 max-h-40 overflow-y-auto text-sm">
            {history.map((entry, index) => (
              <p key={index} className={entry.role === "user" ? "mt-2 opacity-90" : "mt-2 opacity-60"}>
                {entry.role === "user" ? "You: " : "Mistral: "}
                {entry.content}
              </p>
            ))}
            {streamText && <p className="mt-2 opacity-80">Mistral: {streamText}▍</p>}
          </div>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(prompt);
            }}
            className="mt-3 space-y-2"
          >
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={2}
              disabled={busy}
              placeholder="e.g. Add a category called Sides with 3 items under R40"
              className="w-full rounded-lg border border-white/10 bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[var(--accent)] py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Mistral is editing…" : "Send edit (1 credit)"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => void send(suggestion)}
                disabled={busy}
                className="rounded-full border border-white/10 px-2.5 py-1 text-xs opacity-80 hover:opacity-100 disabled:opacity-40"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold">Manifest preview</h3>
          <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-[var(--bg)] p-3 text-xs opacity-80">
            {JSON.stringify(manifest, null, 2)}
          </pre>
        </div>
      </div>

      <div className="flex-1">
        <div className="mb-2 flex items-center gap-2">
          {(["desktop", "tablet", "mobile"] as Viewport[]).map((option) => (
            <button
              key={option}
              onClick={() => setViewport(option)}
              className={
                viewport === option
                  ? "rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white capitalize"
                  : "rounded-lg border border-white/10 px-3 py-1.5 text-xs capitalize opacity-80"
              }
            >
              {option}
            </button>
          ))}
        </div>
        <div
          className="mx-auto overflow-hidden rounded-xl border border-white/10 transition-all"
          style={{ width: VIEWPORT_WIDTHS[viewport], maxWidth: "100%" }}
        >
          <div style={themeCssVars(manifest.theme?.themeId) as React.CSSProperties}>
            <Storefront manifest={manifest} />
          </div>
        </div>
      </div>
    </div>
  );
}
