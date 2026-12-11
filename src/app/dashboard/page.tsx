import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import CreateProjectPanel from "@/components/dashboard/CreateProjectPanel";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await requireUser();
  if (!auth) redirect("/login?next=/dashboard");

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: auth.user.id },
    include: {
      workspace: {
        include: { projects: { orderBy: { updatedAt: "desc" } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dothost.co";

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="text-lg font-bold tracking-tight">
          DOTHOST.CO
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="rounded-full border border-white/10 px-3 py-1">
            {auth.user.aiCredits} AI credits
          </span>
          <span className="opacity-75">{auth.user.name}</span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="opacity-75 hover:opacity-100">
              Log out
            </button>
          </form>
        </div>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight">Your projects</h1>
      <p className="mt-1 text-sm opacity-70">
        Workspaces: {memberships.map((m) => m.workspace.name).join(", ") || "none"}
      </p>

      <CreateProjectPanel
        workspaces={memberships.map((m) => ({
          id: m.workspace.id,
          name: m.workspace.name,
          role: m.role,
        }))}
      />

      <section className="mt-10 space-y-8">
        {memberships.map((membership) => (
          <div key={membership.workspace.id}>
            <h2 className="mb-3 text-lg font-semibold">
              {membership.workspace.name}
              {membership.workspace.isAgency && (
                <span className="ml-2 rounded-full border border-white/10 px-2 py-0.5 text-xs opacity-70">
                  Agency
                </span>
              )}
              {membership.role !== "MEMBER" && (
                <Link
                  href="/agency"
                  className="ml-3 text-xs text-[var(--accent)] hover:underline"
                >
                  Invite members
                </Link>
              )}
            </h2>
            {membership.workspace.projects.length === 0 ? (
              <p className="text-sm opacity-60">No projects yet — generate your first site above.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {membership.workspace.projects.map((project) => (
                  <li
                    key={project.id}
                    className="rounded-xl border border-white/10 bg-[var(--surface)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{project.name}</h3>
                      <span
                        className={
                          project.published
                            ? "rounded-full bg-green-500/15 px-2 py-0.5 text-xs text-green-400"
                            : "rounded-full border border-white/10 px-2 py-0.5 text-xs opacity-70"
                        }
                      >
                        {project.published ? "Live" : "Draft"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm opacity-70">
                      {project.subdomain}.{rootDomain}
                      {project.customDomain ? ` · ${project.customDomain}` : ""}
                    </p>
                    <div className="mt-3 flex gap-3 text-sm">
                      <Link href={`/studio/${project.id}`} className="text-[var(--accent)] hover:underline">
                        Open Studio
                      </Link>
                      <a
                        href={`http://${project.subdomain}.${rootDomain}`}
                        target="_blank"
                        rel="noreferrer"
                        className="opacity-75 hover:opacity-100"
                      >
                        View site
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>
    </main>
  );
}
