"use client";
import { createContext, useContext, useState } from "react";
import Image from "next/image";
import { Waves } from "lucide-react";
import type { Branding } from "../types/siteConfig";
const TextContext = createContext("");
export function BrandText() {
  return <>{useContext(TextContext)}</>;
}
const LogoContext = createContext<Branding>({
  logoUrl: "/icons/icon-512x512.png?v=academy1",
});
export function BrandProvider({
  name,
  value,
  children,
}: {
  name: string;
  value: Branding;
  children: React.ReactNode;
}) {
  return (
    <TextContext.Provider value={name}>
      <LogoContext.Provider value={value}>{children}</LogoContext.Provider>
    </TextContext.Provider>
  );
}
export function BrandLogo({ size = 44, src }: { size?: number; src?: string }) {
  const brand = useContext(LogoContext);
  const url = src ?? brand.logoUrl;
  const [failed, fail] = useState("");
  const style = {
    width: size,
    height: size,
    flexShrink: 0,
    borderRadius: Math.round(size * 0.22),
  };
  const alt = brand.logoAlt || "Logo Tín Hiệu Lặn CNCH";
  return !url || failed === url ? (
    <Waves className="emblem" style={style} aria-label={alt} />
  ) : (
    <Image
      src={url}
      unoptimized
      alt={alt}
      width={size}
      height={size}
      className="emblem object-cover"
      style={style}
      onError={() => fail(url)}
      loading="eager"
      referrerPolicy="no-referrer"
    />
  );
}
