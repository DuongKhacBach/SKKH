import { BrandLogo } from "./BrandLogo";
import Link from "next/link";
import { LockKeyhole, Mail, Phone, MapPin } from "lucide-react";
import type { SiteConfig } from "../types/siteConfig";
export function Footer({
  footer: f,
  availability,
  home,
}: {
  footer: SiteConfig["footer"];
  availability?: React.ReactNode;
  home?: () => void;
}) {
  const brand = (
    <>
      <BrandLogo size={44} />
      <span>
        {f.footerName || (
          <>
            {f.brandName}{" "}
            <span className="text-[#06B6D4]">{f.brandHighlight}</span>
          </>
        )}
      </span>
    </>
  );
  return (
    <footer className="siteFooter bg-[#071E36] px-6 pt-10 pb-24 lg:pb-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          <div>
            <Link
              href="/"
              onClick={
                home
                  ? (e) => {
                      e.preventDefault();
                      home();
                    }
                  : undefined
              }
              className="inline-flex items-center gap-3 text-2xl font-bold text-[#F8FAFC]"
            >
              {brand}
            </Link>
            <div className="mt-4 max-w-xs leading-relaxed">{f.description}</div>
          </div>
          <div>
            <h3>{f.contactTitle}</h3>
            <a href={"mailto:" + f.email}>
              <Mail />
              Email: {f.email}
            </a>
            <a href={"tel:" + f.phone}>
              <Phone />
              SĐT: {f.phone}
            </a>
            <div className="flex gap-2 py-1">
              <MapPin />
              Địa chỉ: {f.address}
            </div>
          </div>
          <div>
            <h3>{f.referencesTitle}</h3>
            <ul>
              {f.references.map(({ label, url }, i) => (
                <li key={i}>
                  {/^https?:\/\//i.test(url) ? (
                    <a target="_blank" rel="noopener noreferrer" href={url}>
                      {label}
                    </a>
                  ) : (
                    <div className="py-1">{label}</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            {f.copyright}
            <div className="mt-2 text-xs text-slate-400">{f.disclaimer}</div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {availability}
            <a href="/admin" className="whitespace-nowrap">
              <LockKeyhole />
              Quản trị
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
