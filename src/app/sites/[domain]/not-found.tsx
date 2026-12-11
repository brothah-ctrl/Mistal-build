import Link from "next/link";

export default function TenantNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[var(--surface)] p-8 text-center">
        <p className="text-sm opacity-60">This domain is not claimed yet.</p>
        <h1 className="mt-2 text-2xl font-bold">Nothing lives here… yet</h1>
        <p className="mt-2 text-sm opacity-75">
          This subdomain or custom domain is not mapped to a DOTHOST.CO site. It could be yours.
        </p>
        <Link
          href="/register"
          className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-6 py-3 font-semibold text-white"
        >
          Claim this domain on DOTHOST.CO
        </Link>
        <p className="mt-4 text-xs opacity-50">Powered by DOTHOST.CO</p>
      </div>
    </main>
  );
}
