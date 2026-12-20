import { BrandLogo, BrandText } from "../components/BrandLogo";
export default function Loading() {
  return (
    <div className="splash" role="status">
      <BrandLogo size={104} />
      <BrandText />
    </div>
  );
}
