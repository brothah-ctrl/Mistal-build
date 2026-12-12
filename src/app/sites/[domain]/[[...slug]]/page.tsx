import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { normalizeManifest } from "@/types/manifest";
import { themeCssVars } from "@/lib/themes";
import Storefront from "@/components/storefront/Storefront";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ domain: string; slug?: string[] }>;
}

const resolveProject = cache(async (domain: string) => {
  try {
    if (domain.startsWith("custom-")) {
      const hostname = domain.slice("custom-".length);
      return await prisma.project.findFirst({
        where: { OR: [{ customDomain: hostname }, { subdomain: domain }] },
        include: { workspace: { select: { name: true, customDomain: true } } },
      });
    }
    return await prisma.project.findUnique({
      where: { subdomain: domain },
      include: { workspace: { select: { name: true, customDomain: true } } },
    });
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { domain } = await params;
  const project = await resolveProject(domain);
  if (!project) return { title: "Site not found · DOTHOST.CO" };
  const manifest = normalizeManifest(project.manifestJson, project.name);
  return {
    title: `${manifest.meta.brandName} · ${manifest.meta.city}`,
    description: manifest.hero.subheadline,
  };
}

export default async function TenantSitePage({ params }: PageProps) {
  const { domain } = await params;
  const project = await resolveProject(domain);
  if (!project) notFound();

  const manifest = normalizeManifest(project.manifestJson, project.name);
  const cssVars = themeCssVars(project.themeId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: manifest.meta.brandName,
    address: {
      "@type": "PostalAddress",
      addressLocality: manifest.meta.city,
      addressCountry: manifest.meta.countryCode ?? "ZA",
    },
    telephone: `+${manifest.meta.whatsappNumber}`,
    priceRange: manifest.meta.currency,
  };

  return (
    <div style={cssVars as React.CSSProperties}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Storefront manifest={manifest} />
    </div>
  );
}
