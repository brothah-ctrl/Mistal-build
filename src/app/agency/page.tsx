"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Workspace {
  id: string;
  name: string;
  slug: string;
  isAgency: boolean;
  role: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AgencyPage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [workspaceId, setWorkspaceId] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/workspaces")
      .then((response) => (response.ok ? response.json() : { workspaces: [] }))
      .then((data: { workspaces?: Workspace[] }) => {
        setWorkspaces(data.workspaces ?? []);
        setWorkspaceId(data.workspaces?.[0]?.id ?? "");
      })
      .catch(() => setError("Could not load workspaces."))
      .finally(() => setLoading(false));
  }, []);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!EMAIL_RE.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Invite failed.");
      } else {
        setMessage(`Invite sent to ${email}.`);
        setEmail("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function createWorkspace(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (name.trim().length < 2) {
      setError("Workspace name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), isAgency: true }),
      });
      const data = (await response.json()) as { workspace?: Workspace; error?: string };
      if (!response.ok || !data.workspace) {
        setError(data.error ?? "Could not create the workspace.");
      } else {
        setMessage(`Workspace "${data.workspace.name}" created.`);
        setName("");
        const refreshed = await fetch("/api/workspaces");
        if (refreshed.ok) {
          const list = (await refreshed.json()) as { workspaces?: Workspace[] };
          setWorkspaces(list.workspaces ?? []);
          setWorkspaceId(data.workspace.id);
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <nav className="mb-8 flex items-center justify-between">
        <Link href="/dashboard" className="text-sm opacity-75 hover:opacity-100">
          ← Dashboard
        </Link>
        <span className="text-lg font-bold tracking-tight">Agency workspace</span>
      </nav>

      <section className="rounded-xl border border-white/10 bg-[var(--surface)] p-6">
        <h1 className="font-semibold">Invite a teammate</h1>
        <p className="mt-1 text-sm opacity-70">
          Teammates receive an email invite via Resend and join your workspace after registering.
        </p>
        {loading ? (
          <p className="mt-4 text-sm opacity-60">Loading workspaces…</p>
        ) : workspaces.length === 0 ? (
          <p className="mt-4 text-sm opacity-60">No workspaces available.</p>
        ) : (
          <form onSubmit={invite} className="mt-4 space-y-3">
            <select
              value={workspaceId}
              onChange={(event) => setWorkspaceId(event.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name} ({workspace.role})
                </option>
              ))}
            </select>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="teammate@studio.co.za"
              className="w-full rounded-lg border border-white/10 bg-[var(--bg)] px-4 py-3 outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[var(--accent)] px-6 py-2.5 font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send invite"}
            </button>
          </form>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-white/10 bg-[var(--surface)] p-6">
        <h2 className="font-semibold">Create an agency workspace</h2>
        <form onSubmit={createWorkspace} className="mt-4 flex gap-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Soweto Digital Studio"
            className="flex-1 rounded-lg border border-white/10 bg-[var(--bg)] px-4 py-3 outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg border border-white/15 px-6 py-3 font-medium disabled:opacity-60"
          >
            Create
          </button>
        </form>
      </section>

      {message && <p className="mt-4 text-sm opacity-85">{message}</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
    </main>
  );
}
