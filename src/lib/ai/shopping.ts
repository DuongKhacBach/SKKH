import { marker, type Citation, shopPages } from "./citations";
import { normalize } from "../knowledgeRouter";

type Listing = { title: string; uri: string; price: number };
type Product = {
  "@type"?: string;
  name?: string;
  offers?: Offer | Offer[];
  "@graph"?: Product[];
};
type Offer = {
  price?: string | number;
  priceCurrency?: string;
  availability?: string;
  priceValidUntil?: string;
  url?: string;
};

export function readOffer(html: string, uri: string): Listing | undefined {
  for (const tag of html.matchAll(
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const schema = JSON.parse(tag[1]) as Product | Product[];
      const entries = Array.isArray(schema)
        ? schema
        : (schema["@graph"] ?? [schema]);
      for (const p of entries) {
        if (
          p["@type"] !== "Product" ||
          typeof p.name !== "string" ||
          !normalize(p.name).includes("ao phao") ||
          !p.offers
        )
          continue;
        for (const o of [p.offers].flat()) {
          const price = Number(o.price);
          if (
            o.priceCurrency !== "VND" ||
            !Number.isSafeInteger(price) ||
            price <= 0 ||
            !/^https?:\/\/schema.org\/InStock$/.test(o.availability ?? "")
          )
            continue;
          if (
            o.priceValidUntil &&
            o.priceValidUntil < new Date().toISOString().slice(0, 10)
          )
            continue;
          if (o.url && new URL(o.url, uri).href !== uri) continue;
          return {
            uri,
            title: p.name.replace(/[\r\n\[\]]/g, " ").slice(0, 115),
            price,
          };
        }
      }
    } catch {
      continue;
    }
  }
}

// Fetch only the fixed catalog, never user input or URLs emitted by the model.
export async function checkShops(signal: AbortSignal, topic: string) {
  const inflatable = /\b(tu thoi|bom hoi|j8|l141)\b/.test(topic);
  const child = /\b(tre em|tre nho|cho be)\b/.test(topic);
  const pages = shopPages.filter(
    (uri) =>
      (!child || uri.includes("tre-em")) &&
      (!inflatable || /tu-thoi|bom-hoi/.test(uri)) &&
      (!topic.includes("j8") || uri.includes("j8")) &&
      (!topic.includes("l141") || uri.includes("l141")),
  );
  const results = await Promise.all(
    pages.map(async (uri) => {
      try {
        const res = await fetch(uri, {
          signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
          redirect: "error",
          next: { revalidate: 300 },
        });
        if (!res.ok || !res.headers.get("content-type")?.includes("text/html"))
          return;
        return readOffer(await res.text(), uri);
      } catch {
        return;
      }
    }),
  );
  return results
    .filter((p): p is Listing => !!p)
    .sort((a, b) => a.price - b.price);
}

export function searchLink(query: string, shopping: boolean): Citation {
  const u = new URL("https://www.google.com/search");
  u.searchParams.set("q", query.slice(0, 240));
  u.searchParams.set("hl", "vi");
  u.searchParams.set("gl", "vn");
  if (shopping) u.searchParams.set("tbm", "shop");
  return {
    title: shopping
      ? "So sánh trên Google Mua sắm Việt Nam"
      : "Mở tìm kiếm Google",
    uri: u.href,
  };
}

export function searchReply(
  query: string,
  shopping: boolean,
  listings: Listing[],
  grounded?: { text: string; refs: Citation[] },
) {
  const lines: string[] = [];
  const links: Citation[] = [];
  const vnd = (p: Listing) => p.price.toLocaleString("vi-VN") + " đ";
  if (listings.length) {
    const cheapest = listings[0];
    lines.push(
      (listings.length > 1
        ? "Giá niêm yết thấp nhất trong " +
          listings.length +
          " trang tôi kiểm tra được"
        : "Tôi kiểm tra được một mức giá niêm yết") +
        " là " +
        vnd(cheapest) +
        " cho " +
        cheapest.title +
        ".",
    );
    for (const p of listings)
      links.push({
        title: vnd(p) + " · " + p.title + " · " + new URL(p.uri).hostname,
        uri: p.uri,
      });
    lines.push(
      "Các mẫu và cỡ áo có thể khác nhau. Giá chưa tính vận chuyển. Đồng chí kiểm tra tải trọng, tiêu chuẩn và tình trạng hàng trước khi mua.",
    );
  }
  if (grounded) {
    lines.push(grounded.text);
    links.push(...grounded.refs);
  } else if (!listings.length) {
    lines.push(
      shopping
        ? "Tôi chưa xác minh được giá và nơi bán hiện tại. Đồng chí có thể xem các lựa chọn tại Việt Nam qua liên kết bên dưới."
        : "Tôi chưa truy cập được kết quả Google trực tiếp cho câu hỏi này. Đồng chí có thể mở liên kết bên dưới để kiểm tra thông tin mới nhất.",
    );
  }
  if (
    !listings.length &&
    !grounded &&
    shopping &&
    query.startsWith("áo phao cứu sinh")
  )
    links.push({
      title: "Xem áo phao cứu sinh tại PCCC Gia Phạm (chưa xác minh giá)",
      uri: shopPages[0],
    });
  if (shopping || !grounded) links.push(searchLink(query, shopping));
  return lines.join("\n\n") + marker + JSON.stringify(links);
}
