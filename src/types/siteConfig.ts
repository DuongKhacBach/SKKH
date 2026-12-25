export type Branding = {
  logoUrl: string;
  icon192?: string;
  maskable?: string;
  apple?: string;
  logoAlt?: string;
};
export interface SiteConfig {
  branding?: Branding;
  footer: {
    brandName: string;
    brandHighlight: string;
    headerName?: string;
    footerName?: string;
    heroName?: string;
    heroBadge?: string;
    heroTitle?: string;
    heroDescription?: string;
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

export function brandText(f: SiteConfig["footer"]) {
  return [f.brandName, f.brandHighlight].filter(Boolean).join(" ");
}
