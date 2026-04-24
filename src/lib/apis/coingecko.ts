// CoinGecko public API — free, no key required
// Docs: https://www.coingecko.com/en/api/documentation

const PLATFORM_MAP: Record<string, string> = {
  ethereum: "ethereum",
  bsc: "binance-smart-chain",
  polygon: "polygon-pos",
  arbitrum: "arbitrum-one",
  base: "base",
  optimism: "optimistic-ethereum",
  avalanche: "avalanche",
  fantom: "fantom",
};

export interface MarketInfo {
  listed_on_coingecko: boolean;
  name?: string;
  symbol?: string;
  market_cap_usd?: number;
  total_volume_usd?: number;
  price_usd?: number;
  price_change_24h?: number;
  community_score?: number;
  developer_score?: number;
  liquidity_score?: number;
  ath?: number;
  ath_change_percentage?: number;
  categories?: string[];
  homepage?: string[];
}

export async function getCoinGeckoInfo(chain: string, contractAddress: string): Promise<MarketInfo | null> {
  const platform = PLATFORM_MAP[chain.toLowerCase()];
  if (!platform || !contractAddress) return { listed_on_coingecko: false };

  try {
    const url = `https://api.coingecko.com/api/v3/coins/${platform}/contract/${contractAddress.toLowerCase()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      // 404 means not listed — valid info, not an error
      return { listed_on_coingecko: false };
    }
    const json = await res.json();
    return {
      listed_on_coingecko: true,
      name: json.name,
      symbol: json.symbol,
      market_cap_usd: json.market_data?.market_cap?.usd,
      total_volume_usd: json.market_data?.total_volume?.usd,
      price_usd: json.market_data?.current_price?.usd,
      price_change_24h: json.market_data?.price_change_percentage_24h,
      community_score: json.community_score,
      developer_score: json.developer_score,
      liquidity_score: json.liquidity_score,
      ath: json.market_data?.ath?.usd,
      ath_change_percentage: json.market_data?.ath_change_percentage?.usd,
      categories: json.categories,
      homepage: json.links?.homepage?.filter((h: string) => h) || [],
    };
  } catch (e) {
    console.error("CoinGecko error:", e);
    return { listed_on_coingecko: false };
  }
}
