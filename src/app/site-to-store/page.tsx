import type { Metadata } from "next";
import SiteToStorePage from "@/components/site-to-store/SiteToStorePage";

export const metadata: Metadata = {
  title: "From Site Idea to Live Store | DoTHost",
  description:
    "Build your business website, get online and start selling with DoTHost. Explore websites, hosting, .co.za domains, business email and WhatsApp ordering.",
};

export default function Page() {
  return <SiteToStorePage />;
}
