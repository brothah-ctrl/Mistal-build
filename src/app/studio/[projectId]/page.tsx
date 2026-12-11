import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProjectAccess, requireUser } from "@/lib/auth";
import { normalizeManifest } from "@/types/manifest";
import BuilderWorkspace from "@/components/studio/BuilderWorkspace";
import StudioPublishToolbar from "@/components/studio/StudioPublishToolbar";

export const dynamic = "force-dynamic";

interface StudioPageProps {
  params: Promise<{ projectId: string }>;
}

export default async function StudioPage({ params }: StudioPageProps) {
  const auth = await requireUser();
  const { projectId } = await params;
  if (!auth) redirect(`/login?next=/studio/${projectId}`);

  const { project, membership } = await requireProjectAccess(projectId, auth!.user.id);
  if (!project) {
    return (
      <main className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Project not found</h1>
        <Link href="/dashboard" className="mt-4 inline-block text-[var(--accent)]">
          Back to dashboard
        </Link>
      </main>
    );
  }
  if (!membership) redirect("/dashboard");

  const manifest = normalizeManifest(project.manifestJson, project.name);
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dothost.co";

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-6 flex items-center justify-between">
        <Link href="/dashboard" className="text-sm opacity-75 hover:opacity-100">
          ← Dashboard
        </Link>
        <span className="text-lg font-bold tracking-tight">DOTHOST.CO Studio</span>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
      <p className="mb-4 text-sm opacity-70">
        {project.subdomain}.{rootDomain}
        {project.customDomain ? ` · ${project.customDomain}` : ""}
      </p>

      <StudioPublishToolbar
        projectId={project.id}
        subdomain={project.subdomain}
        customDomain={project.customDomain}
        published={project.published}
        rootDomain={rootDomain}
      />

      <div className="mt-6">
        <BuilderWorkspace projectId={project.id} initialManifest={manifest} />
      </div>
    </main>
  );
}
