export const siteToStoreConfig = {
  whatsapp: {
    number: "27646104459",
    displayNumber: "064 610 4459",
    message:
      "Hi DoTHost, I'm interested in getting my business online. Please tell me the next step.",
  },
  offer: {
    label: "Reference offer",
    price: "R1,999",
    cadence: "Pay once",
    summary: "Website + Hosting + .co.za Domain + Email",
    note:
      "The price and package shown in the reference artwork are configurable. DoTHost must confirm the final commercial terms before purchase.",
    inclusions: [
      {
        title: "Website design scope",
        body:
          "Business website or online-store design scope to be agreed during consultation.",
      },
      {
        title: "Hosting and domain allowance",
        body:
          "Hosting and a .co.za domain appear in the reference package; the inclusion period is to be confirmed.",
      },
      {
        title: "Email and ongoing renewal costs",
        body:
          "Business email appears in the reference package; mailbox quantity, storage and renewal charges are to be confirmed.",
      },
    ],
    terms: [
      "Hosting and .co.za domain: inclusion period and renewal price to be confirmed.",
      "Email: mailbox quantity, storage and renewal charge to be confirmed.",
      "E-commerce checkout and payment processing are excluded unless confirmed in the final package.",
    ],
  },
} as const;

export function getWhatsAppUrl(
  message: string = siteToStoreConfig.whatsapp.message,
): string {
  return `https://wa.me/${siteToStoreConfig.whatsapp.number}?text=${encodeURIComponent(message)}`;
}
