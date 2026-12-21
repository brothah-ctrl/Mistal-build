"use client";

import { useState, type ReactNode } from "react";
import { getWhatsAppUrl, siteToStoreConfig } from "@/lib/site-to-store-config";
import FixedScene from "./FixedScene";
import styles from "./site-to-store.module.css";

type IconName =
  | "idea"
  | "cart"
  | "globe"
  | "rocket"
  | "code"
  | "chart"
  | "mail"
  | "check"
  | "arrow"
  | "menu"
  | "close"
  | "whatsapp"
  | "search"
  | "shield";

const iconPaths: Record<IconName, ReactNode> = {
  idea: (
    <>
      <path d="M9 18h6M10 22h4" />
      <path d="M8.2 14.5A6 6 0 1 1 15.8 14.5c-.9.7-1.3 1.5-1.3 2.5h-5c0-1-.4-1.8-1.3-2.5Z" />
      <path d="M12 2V0M4.9 4.9 3.5 3.5M19.1 4.9l1.4-1.4" />
    </>
  ),
  cart: (
    <>
      <circle cx="9" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </>
  ),
  rocket: (
    <>
      <path d="M14 5c3-3 6-2 6-2s1 3-2 6l-5 5-4-4z" />
      <path d="m9 10-5 1-2 3 6 1M14 15l-1 5-3 2-1-6M5 19l-2 2" />
      <circle cx="15.5" cy="6.5" r="1.5" />
    </>
  ),
  code: <path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18" />,
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      <path d="m3 7 6-4 6 5 6-6" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  whatsapp: (
    <>
      <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-4.8A8.5 8.5 0 1 1 20.5 11.5Z" />
      <path d="M8 7.5c.5-.5 1.2-.4 1.5.2l1 2c.2.5 0 1-.4 1.4l-.8.7c.8 1.7 2.1 3 3.8 3.8l.7-.8c.4-.4.9-.6 1.4-.4l2 1c.6.3.7 1 .2 1.5-1 1-2.4 1.4-3.8.9-3.5-1.2-6.3-4-7.5-7.5-.5-1.4-.1-2.8.9-3.8Z" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

function BrandMark() {
  return (
    <span className={styles.brand}>
      <svg
        aria-hidden="true"
        className={styles.brandMark}
        viewBox="0 0 64 64"
        fill="none"
      >
        <ellipse
          cx="32"
          cy="32"
          rx="29"
          ry="12"
          transform="rotate(-25 32 32)"
          stroke="#36d5d0"
          strokeWidth="2"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="25"
          ry="10"
          transform="rotate(28 32 32)"
          stroke="#f5ad24"
          strokeWidth="1.5"
        />
        <path
          d="M19 17h14c11 0 18 6 18 15S44 47 33 47H19V17Zm10 9v12h4c5 0 8-2 8-6s-3-6-8-6h-4Z"
          fill="currentColor"
        />
        <circle cx="54" cy="18" r="3" fill="#36d5d0" />
        <circle cx="12" cy="47" r="3" fill="#f5ad24" />
      </svg>
      <span className={styles.brandWord}>
        DoTHost<span>.CO</span>
      </span>
    </span>
  );
}

function WhatsAppLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

const navItems = [
  { href: "#site-idea", label: "The journey" },
  { href: "#offer", label: "What’s included" },
  { href: "#why", label: "Why DoTHost" },
  { href: "#faq", label: "FAQs" },
];

function SiteNav({ whatsappUrl }: { whatsappUrl: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className={styles.siteHeader}>
      <nav className={styles.nav} aria-label="Site-to-store navigation">
        <a
          href="#top"
          className={styles.brandLink}
          aria-label="DoTHost home"
          onClick={() => setOpen(false)}
        >
          <BrandMark />
        </a>
        <div className={styles.desktopLinks}>
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </div>
        <WhatsAppLink href={whatsappUrl} className={styles.navCta}>
          <Icon name="whatsapp" className={styles.buttonIcon} />
          WhatsApp
        </WhatsAppLink>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls={open ? "site-to-store-menu" : undefined}
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </nav>
      {open ? (
        <div id="site-to-store-menu" className={styles.mobileMenu}>
          {navItems.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
              <Icon name="arrow" className={styles.buttonIcon} />
            </a>
          ))}
          <WhatsAppLink href={whatsappUrl} className={styles.mobileCta}>
            <Icon name="whatsapp" className={styles.buttonIcon} />
            WhatsApp DoTHost · {siteToStoreConfig.whatsapp.displayNumber}
          </WhatsAppLink>
        </div>
      ) : null}
    </header>
  );
}

function ProcessCard({
  number,
  title,
  body,
  icon,
  className,
}: {
  number: string;
  title: string;
  body: string;
  icon: IconName;
  className: string;
}) {
  return (
    <div className={`${styles.processCard} ${className}`}>
      <div className={styles.processCardTop}>
        <span className={styles.processIcon}>
          <Icon name={icon} />
        </span>
        <span className={styles.processNumber}>{number}</span>
      </div>
      <p className={styles.processTitle}>{title}</p>
      <p className={styles.processBody}>{body}</p>
    </div>
  );
}

function ProductArt({ variant }: { variant: "shoe" | "watch" | "bag" | "bottle" }) {
  if (variant === "shoe") {
    return (
      <svg aria-hidden="true" viewBox="0 0 240 150" className={styles.productArt}>
        <path d="M25 100c25-5 42-20 58-48l25 12 18 25c18 8 43 9 70 22 12 6 18 14 18 25H25Z" fill="#e7edef" />
        <path d="M83 52l25 12 18 25c-22 4-42 1-61-8z" fill="#b7c8cc" />
        <path d="M25 112h179v14H25z" fill="#36d5d0" />
        <path d="m102 66 22 8M94 76l25 9M86 86l28 9" stroke="#6c858c" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === "watch") {
    return (
      <svg aria-hidden="true" viewBox="0 0 240 150" className={styles.productArt}>
        <path d="M100 10h40l8 40h-56zM100 100h40l8 40h-56z" fill="#33484f" />
        <circle cx="120" cy="75" r="40" fill="#d7e1e3" stroke="#6c858c" strokeWidth="5" />
        <circle cx="120" cy="75" r="28" fill="#14262d" />
        <path d="M120 55v22l15 10" stroke="#36d5d0" strokeWidth="4" strokeLinecap="round" />
        <circle cx="120" cy="75" r="4" fill="#f5ad24" />
      </svg>
    );
  }
  if (variant === "bag") {
    return (
      <svg aria-hidden="true" viewBox="0 0 240 150" className={styles.productArt}>
        <path d="M65 45h110l20 90H45z" fill="#26383e" stroke="#8ba0a4" strokeWidth="3" />
        <path d="M90 55V35c0-35 60-35 60 0v20" fill="none" stroke="#a9bdc1" strokeWidth="7" />
        <path d="M65 75h110" stroke="#36d5d0" strokeWidth="4" />
        <circle cx="120" cy="100" r="12" fill="#f5ad24" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 240 150" className={styles.productArt}>
      <path d="M95 20h50v25H95z" fill="#33484f" />
      <path d="M85 45h70l15 90H70z" fill="#d7e1e3" stroke="#8ba0a4" strokeWidth="3" />
      <path d="M82 75h76v35H82z" fill="#14262d" />
      <path d="M95 88h50M95 98h35" stroke="#36d5d0" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function ProductCard({ variant, name }: { variant: "shoe" | "watch" | "bag" | "bottle"; name: string }) {
  return (
    <div className={styles.productCard}>
      <div className={styles.productImage}>
        <ProductArt variant={variant} />
      </div>
      <p>{name}</p>
      <span>Preview</span>
    </div>
  );
}

function StoreMonitor() {
  return (
    <div className={styles.monitor} data-testid="store-monitor">
      <div className={styles.monitorFrame}>
        <div className={styles.browserBar}>
          <span className={styles.windowDots} aria-hidden="true">
            <i /><i /><i />
          </span>
          <span className={styles.addressBar}>www.yourstore.co.za</span>
          <span className={styles.previewBadge}>STORE CONCEPT</span>
        </div>
        <div className={styles.storeScreen}>
          <div className={styles.storeNav}>
            <span className={styles.storeBrand}>
              <span className={styles.storeBrandMark}>D</span>
              YOUR STORE
            </span>
            <span className={styles.storeLinks}>Home&nbsp;&nbsp; Shop&nbsp;&nbsp; About&nbsp;&nbsp; Contact</span>
            <span className={styles.storeTools} aria-hidden="true">
              <Icon name="search" /><Icon name="cart" />
            </span>
          </div>
          <div className={styles.storeHero}>
            <div className={styles.storeHeroCopy}>
              <p className={styles.storeKicker}>NEW SEASON ESSENTIALS</p>
              <p className={styles.storeHeadline}>Premium Products.<br />Delivered.</p>
              <p className={styles.storeDescription}>
                Shop our curated range online, anytime, anywhere in South Africa.
              </p>
              <span className={styles.storeButton}>Shop now</span>
            </div>
            <div className={styles.storeHeroArt}>
              <ProductArt variant="shoe" />
              <ProductArt variant="bottle" />
            </div>
          </div>
          <div className={styles.productGrid}>
            <ProductCard variant="watch" name="Sample watch" />
            <ProductCard variant="shoe" name="Sample sneaker" />
            <ProductCard variant="bag" name="Sample bag" />
            <ProductCard variant="bottle" name="Sample bottle" />
          </div>
          <div className={styles.storeAssurance}>
            <span><Icon name="shield" /> Checkout options</span>
            <span><Icon name="globe" /> Nationwide delivery</span>
            <span><Icon name="check" /> Local support</span>
          </div>
        </div>
      </div>
      <div className={styles.monitorStand} aria-hidden="true"><span /></div>
    </div>
  );
}

function Hero({ whatsappUrl }: { whatsappUrl: string }) {
  const { offer, whatsapp } = siteToStoreConfig;

  return (
    <section id="top" className={styles.hero} aria-labelledby="site-to-store-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Websites · Hosting · E-commerce</p>
        <h1 id="site-to-store-title">
          From Site Idea <span>to Live Store</span>
        </h1>
        <p className={styles.lead}>
          Build your business website, get online and start selling with DoTHost.
        </p>
        <div className={styles.heroActions}>
          <WhatsAppLink href={whatsappUrl} className={styles.primaryButton}>
            <Icon name="whatsapp" className={styles.buttonIcon} />
            WhatsApp DoTHost · {whatsapp.displayNumber}
          </WhatsAppLink>
          <a href="#offer" className={styles.secondaryButton}>
            Explore the offer <Icon name="arrow" className={styles.buttonIcon} />
          </a>
        </div>
      </div>
      <div className={styles.heroStage}>
        <StoreMonitor />
        <ProcessCard
          number="01"
          title="SITE IDEA"
          body="Your vision, planned & designed"
          icon="idea"
          className={styles.cardOne}
        />
        <ProcessCard
          number="02"
          title="DESIGN & BUILD"
          body="Modern, mobile-ready website"
          icon="code"
          className={styles.cardTwo}
        />
        <ProcessCard
          number="03"
          title="HOSTING & DOMAIN"
          body="Domain, hosting & email setup"
          icon="globe"
          className={styles.cardThree}
        />
        <ProcessCard
          number="04"
          title="LIVE STORE"
          body="Products, cart & order journey"
          icon="rocket"
          className={styles.cardFour}
        />
      </div>
      <div className={styles.offerRibbon}>
        <span>{offer.summary}</span>
        <strong>{offer.price} <small>{offer.cadence}</small></strong>
      </div>
      <p className={styles.finePrint}>
        Reference offer · final inclusions and renewal terms to be confirmed.
      </p>
      <a href="#site-idea" className={styles.scrollCue}>
        Discover the journey <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}

type ChapterData = {
  id: string;
  number: string;
  label: string;
  title: string;
  intro: string;
  items: { title: string; body: string }[];
};

function SectionHeading({
  chapter,
  id,
}: {
  chapter: Omit<ChapterData, "items">;
  id: string;
}) {
  return (
    <div className={styles.sectionHeading}>
      <p className={styles.eyebrow}>{chapter.number} / {chapter.label}</p>
      <h2 id={id}>{chapter.title}</h2>
      <p className={styles.sectionIntro}>{chapter.intro}</p>
    </div>
  );
}

function Chapter({ chapter }: { chapter: ChapterData }) {
  const headingId = `${chapter.id}-title`;

  return (
    <section id={chapter.id} className={styles.chapter} aria-labelledby={headingId}>
      <SectionHeading chapter={chapter} id={headingId} />
      <div className={styles.cardGrid}>
        {chapter.items.map((item, index) => (
          <article className={styles.contentCard} key={item.title}>
            <span className={styles.cardIndex}>{String(index + 1).padStart(2, "0")}</span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const siteIdeaChapter: ChapterData = {
  id: "site-idea",
  number: "01",
  label: "Discover",
  title: "Start with your site idea",
  intro:
    "Tell us what your business does and what you want customers to do next. We will turn that idea into a clear, practical plan.",
  items: [
    {
      title: "Business website planning",
      body: "Map your services, pages and enquiry path before design begins.",
    },
    {
      title: "Online store requirements",
      body: "Identify the products, catalogues and checkout features your business actually needs.",
    },
    {
      title: "Brand and digital strategy",
      body: "Align your colors, messaging and content with a professional South African identity.",
    },
  ],
};

const designChapter: ChapterData = {
  id: "design",
  number: "02",
  label: "Create",
  title: "Professional website design and build",
  intro:
    "Your site should feel considered on every screen and make the next step obvious for your customers.",
  items: [
    {
      title: "Responsive website design",
      body: "Thoughtful layouts for phones, tablets and desktops, with readable content and clear navigation.",
    },
    {
      title: "E-commerce and product catalogues",
      body: "Present products and services clearly, with cart and checkout functionality where it is included.",
    },
    {
      title: "Enquiry forms and WhatsApp integration",
      body: "Give visitors an easy way to ask a question or continue the conversation on WhatsApp.",
    },
  ],
};

const hostingChapter: ChapterData = {
  id: "hosting",
  number: "03",
  label: "Connect",
  title: "Hosting, domain and business email",
  intro:
    "The technical essentials work together so your business can be found, accessed and contacted with confidence.",
  items: [
    {
      title: ".co.za domain setup",
      body: "A local web address that gives your business a clear and credible online home.",
    },
    {
      title: "Website hosting and SSL",
      body: "Hosting and secure-connection foundations, with renewal terms explained before purchase.",
    },
    {
      title: "Professional business email",
      body: "A branded email address for enquiries, with mailbox and storage details confirmed up front.",
    },
  ],
};

const liveStoreChapter: ChapterData = {
  id: "live-store",
  number: "04",
  label: "Launch",
  title: "Launch your live online store",
  intro:
    "Bring your products and services together in one experience, then make orders and enquiries straightforward.",
  items: [
    {
      title: "Product and service presentation",
      body: "Show what you offer with clear descriptions, imagery and a focused buying journey.",
    },
    {
      title: "Shopping cart and checkout, where included",
      body: "Add cart and checkout features only when they are part of the confirmed package.",
    },
    {
      title: "Orders and customer enquiries",
      body: "Choose a practical way to receive orders and respond to customers, including WhatsApp.",
    },
  ],
};

const whyChapter: ChapterData = {
  id: "why",
  number: "06",
  label: "Get found",
  title: "Why build with DoTHost?",
  intro:
    "A local partner for the practical details of getting online, with an emphasis on usable foundations rather than empty promises.",
  items: [
    {
      title: "South African business support",
      body: "Plain-language guidance and local context for businesses taking their first steps online.",
    },
    {
      title: "Mobile-first development",
      body: "Responsive experiences designed around the way customers browse and enquire on their phones.",
    },
    {
      title: "Search visibility foundations",
      body: "Clean structure, descriptive content and technical basics. No guaranteed rankings or outcomes.",
    },
  ],
};

const processChapter: ChapterData = {
  id: "process",
  number: "07",
  label: "Deliver",
  title: "How the process works",
  intro:
    "A clear, collaborative path from the first conversation to launch and handover.",
  items: [
    {
      title: "Consultation and requirements",
      body: "We discuss your business, goals, content and the features you need.",
    },
    {
      title: "Design approval and development",
      body: "Review the direction, approve the design and build the agreed scope.",
    },
    {
      title: "Testing, launch and handover",
      body: "Check the experience, launch when ready and explain the next steps.",
    },
  ],
};

const faqChapter: ChapterData = {
  id: "faq",
  number: "08",
  label: "Good to know",
  title: "Frequently asked questions",
  intro:
    "Straight answers about timing, payment and the ongoing costs of being online.",
  items: [
    {
      title: "How long does a website take?",
      body: "Timing depends on scope, content readiness and approvals. DoTHost will confirm a practical timeline during consultation.",
    },
    {
      title: "What do I pay upfront?",
      body: "The reference offer shows R1,999 pay once. Final upfront and recurring charges must be confirmed before you commit.",
    },
    {
      title: "Are hosting and domains renewed annually?",
      body: "Hosting and domain renewal terms vary by provider. DoTHost will explain the inclusion period and renewal price before purchase.",
    },
  ],
};

function OfferSection({ whatsappUrl }: { whatsappUrl: string }) {
  const { offer } = siteToStoreConfig;

  return (
    <section id="offer" className={styles.chapter} aria-labelledby="offer-title">
      <SectionHeading
        chapter={{
          id: "offer",
          number: "05",
          label: "Offer",
          title: "What is included in the DoTHost offer?",
          intro:
            "A concise view of the reference package, with the commercial details that still need confirmation clearly separated.",
        }}
        id="offer-title"
      />
      <div className={styles.offerPanel}>
        <div className={styles.priceBlock}>
          <p className={styles.priceLabel}>{offer.label}</p>
          <p className={styles.price}>{offer.price}</p>
          <p className={styles.cadence}>{offer.cadence}</p>
          <p className={styles.priceSummary}>{offer.summary}</p>
          <WhatsAppLink href={whatsappUrl} className={styles.priceCta}>
            <Icon name="whatsapp" className={styles.buttonIcon} />
            Ask about this offer
          </WhatsAppLink>
        </div>
        <div className={styles.offerDetails}>
          <p className={styles.termsNote}>{offer.note}</p>
          <div className={styles.offerGrid}>
            {offer.inclusions.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <ul className={styles.termsList}>
            {offer.terms.map((term) => <li key={term}>{term}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function FinalSection({ whatsappUrl }: { whatsappUrl: string }) {
  return (
    <section id="contact" className={styles.finalSection} aria-labelledby="contact-title">
      <p className={styles.eyebrow}>09 / Next step</p>
      <h2 id="contact-title">Ready to get your business online?</h2>
      <p className={styles.sectionIntro}>
        Start with a conversation. No account creation, long questionnaire or unnecessary personal details.
      </p>
      <div className={styles.finalGrid}>
        <article>
          <h3>Request your website consultation</h3>
          <p>Tell DoTHost what you are building and we will help you identify the next step.</p>
          <WhatsAppLink href={whatsappUrl} className={styles.primaryButton}>
            <Icon name="whatsapp" className={styles.buttonIcon} />
            Request a consultation
          </WhatsAppLink>
        </article>
        <article>
          <h3>Contact DoTHost on WhatsApp</h3>
          <p>Use the one-tap link to start a conversation with DoTHost directly.</p>
          <WhatsAppLink href={whatsappUrl} className={styles.secondaryButton}>
            <Icon name="whatsapp" className={styles.buttonIcon} />
            WhatsApp {siteToStoreConfig.whatsapp.displayNumber}
          </WhatsAppLink>
        </article>
      </div>
    </section>
  );
}

export default function SiteToStorePage() {
  const whatsappUrl = getWhatsAppUrl();

  return (
    <div className={styles.siteShell}>
      <a href="#main-content" className={styles.skipLink}>Skip to content</a>
      <FixedScene />
      <SiteNav whatsappUrl={whatsappUrl} />
      <main id="main-content" className={styles.page} tabIndex={-1}>
        <Hero whatsappUrl={whatsappUrl} />
        <Chapter chapter={siteIdeaChapter} />
        <Chapter chapter={designChapter} />
        <Chapter chapter={hostingChapter} />
        <Chapter chapter={liveStoreChapter} />
        <OfferSection whatsappUrl={whatsappUrl} />
        <Chapter chapter={whyChapter} />
        <Chapter chapter={processChapter} />
        <Chapter chapter={faqChapter} />
        <FinalSection whatsappUrl={whatsappUrl} />
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <BrandMark />
          <p>Websites, hosting and online store guidance for South African businesses.</p>
          <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </footer>
    </div>
  );
}
