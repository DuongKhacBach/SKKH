import { useId } from "react";
export function BrandLogo({ size = 44 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      className="emblem"
      style={{ width: size, height: size }}
      aria-hidden="true"
      viewBox="0 0 128 128"
    >
      <defs>
        <linearGradient id={uid + "sea"} x2="0" y2="1">
          <stop stopColor="#0E2A47" />
          <stop offset="1" stopColor="#0B1120" />
        </linearGradient>
        <linearGradient id={uid + "rim"} x2=".35" y2="1">
          <stop stopColor="#ffe29a" />
          <stop offset=".55" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#ffcf74" />
        </linearGradient>
        <linearGradient id={uid + "lens"} x2=".4" y2="1">
          <stop stopColor="#a3fbff" />
          <stop offset=".45" stopColor="#06B6D4" />
          <stop offset="1" stopColor="#1869ac" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="29" fill={"url(#" + uid + "sea)"} />
      <path
        d="M64 8Q85 22 109 24V64Q109 100 64 120Q19 100 19 64V24Q43 22 64 8Z"
        fill="#102e4c"
        stroke={"url(#" + uid + "rim)"}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path
        d="M64 16L66.6 22.6L74 23L68.3 27.7L70.3 35L64 31L57.7 35L59.7 27.7L54 23L61.4 22.6Z"
        fill={"url(#" + uid + "rim)"}
      />
      <path
        d="M29 48Q29 40 39 39Q64 34 89 39Q99 40 99 48V59Q99 68 90 70L80 72Q76 72 73 68L68 61Q64 55 60 61L55 68Q52 72 48 72L38 70Q29 68 29 59Z"
        fill="#07192b"
        stroke="#06b6d4"
        strokeWidth="3"
      />
      <path
        d="M34 49Q34 45 40 44Q64 39 88 44Q94 45 94 49V59Q94 64 88 65L81 67Q78 68 76 65L71 58Q64 48 57 58L52 65Q50 68 47 67L40 65Q34 64 34 59Z"
        fill={"url(#" + uid + "lens)"}
      />
      <path
        d="M39 46L58 42L40 63Q34 62 39 46ZM81 44L90 46L76 60L73 56Z"
        fill="#fff"
        opacity=".38"
      />
      <circle
        cx="64"
        cy="78"
        r="10"
        fill="#07192b"
        stroke="#6eb4d1"
        strokeWidth="3"
      />
      <circle cx="64" cy="78" r="5" fill="#06b6d4" />
      <path
        d="M27 71C33 86 47 80 58 93C40 90 28 87 27 71ZM101 71C95 91 79 80 62 96Q52 105 39 95Q55 111 73 96C87 89 101 91 101 71Z"
        fill={"url(#" + uid + "lens)"}
      />
      <path d="M56 106Q64 109 85 95L66 111Z" fill="#06b6d4" />
    </svg>
  );
}
