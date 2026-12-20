import { site as getSiteConfig } from "../lib/site";
import { getSignals } from "../lib/dataStore";
import { Shell } from "../components/Shell";
import Home from "./Library";
export const dynamic = "force-dynamic";
export default async function Page() {
  const [data, site] = await Promise.all([getSignals(), getSiteConfig()]);
  return (
    <Shell data={data}>
      <Home data={data} site={site} />
    </Shell>
  );
}
