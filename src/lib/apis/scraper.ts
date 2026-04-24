// Web scraping utilities
import * as cheerio from "cheerio";

export interface WebsiteInfo {
  title?: string;
  description?: string;
  og_image?: string;
  text_content: string;
  links: string[];
  has_ssl: boolean;
  domain: string;
  error?: string;
}

export async function scrapeWebsite(url: string): Promise<WebsiteInfo> {
  const result: WebsiteInfo = {
    text_content: "",
    links: [],
    has_ssl: url.startsWith("https://"),
    domain: new URL(url).hostname,
  };

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      headers: {
        "User-Agent": "Mozilla/5.0 (Web3Scam Analysis Bot) AppleWebKit/537.36",
      },
      redirect: "follow",
    });
    if (!res.ok) {
      result.error = `HTTP ${res.status}`;
      return result;
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    result.title = $("title").text().trim() || $('meta[property="og:title"]').attr("content");
    result.description = $('meta[name="description"]').attr("content") || $('meta[property="og:description"]').attr("content");
    result.og_image = $('meta[property="og:image"]').attr("content");

    // Extract visible text (limit to 5000 chars for Claude input)
    $("script, style, noscript, iframe").remove();
    result.text_content = $("body").text().replace(/\s+/g, " ").trim().substring(0, 5000);

    // Collect first 30 outgoing links
    const links = new Set<string>();
    $("a[href]").each((_, el) => {
      const href = $(el).attr("href");
      if (href && href.startsWith("http")) links.add(href);
    });
    result.links = Array.from(links).slice(0, 30);
  } catch (e: any) {
    result.error = e.message;
  }

  return result;
}

export async function getDomainAge(domain: string): Promise<number | null> {
  // Use a free WHOIS lookup via rdap.org (no key required)
  try {
    const res = await fetch(`https://rdap.org/domain/${domain}`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const json = await res.json();
    const events = json.events || [];
    const registration = events.find((e: any) => e.eventAction === "registration");
    if (!registration?.eventDate) return null;
    const ageMs = Date.now() - new Date(registration.eventDate).getTime();
    return Math.floor(ageMs / (1000 * 60 * 60 * 24)); // days
  } catch {
    return null;
  }
}
