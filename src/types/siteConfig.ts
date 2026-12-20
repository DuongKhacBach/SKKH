export interface SiteConfig {
  footer: {
    brandName: string;
    brandHighlight: string;
    description: string;
    contactTitle: string;
    email: string;
    phone: string;
    address: string;
    referencesTitle: string;
    references: { label: string; url: string }[];
    copyright: string;
    disclaimer: string;
  };
}
