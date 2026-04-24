// GoPlus Security API — free, no key required
// Docs: https://docs.gopluslabs.io/reference/api-overview

const CHAIN_IDS: Record<string, string> = {
  ethereum: "1",
  bsc: "56",
  polygon: "137",
  arbitrum: "42161",
  base: "8453",
  optimism: "10",
  avalanche: "43114",
  fantom: "250",
};

export interface GoPlusSecurityResult {
  is_honeypot?: string;
  is_open_source?: string;
  is_proxy?: string;
  is_mintable?: string;
  owner_address?: string;
  can_take_back_ownership?: string;
  owner_change_balance?: string;
  hidden_owner?: string;
  selfdestruct?: string;
  external_call?: string;
  buy_tax?: string;
  sell_tax?: string;
  cannot_buy?: string;
  cannot_sell_all?: string;
  slippage_modifiable?: string;
  is_anti_whale?: string;
  trading_cooldown?: string;
  personal_slippage_modifiable?: string;
  token_name?: string;
  token_symbol?: string;
  total_supply?: string;
  holder_count?: string;
  lp_holder_count?: string;
  lp_total_supply?: string;
  is_in_dex?: string;
  trust_list?: string;
  is_airdrop_scam?: string;
  other_potential_risks?: string;
  note?: string;
  holders?: Array<{ address: string; tag?: string; is_contract: number; balance: string; percent: string; is_locked: number }>;
  dex?: Array<{ name: string; liquidity: string; pair: string }>;
}

export async function getGoPlusSecurity(chain: string, contractAddress: string): Promise<GoPlusSecurityResult | null> {
  const chainId = CHAIN_IDS[chain.toLowerCase()];
  if (!chainId || !contractAddress) return null;

  try {
    const url = `https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${contractAddress.toLowerCase()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const json = await res.json();
    return json.result?.[contractAddress.toLowerCase()] || null;
  } catch (e) {
    console.error("GoPlus error:", e);
    return null;
  }
}

// Interpret GoPlus data into red flags
export function interpretGoPlus(data: GoPlusSecurityResult | null): Array<{ title: string; description: string; severity: number }> {
  if (!data) return [];
  const flags: Array<{ title: string; description: string; severity: number }> = [];

  if (data.is_honeypot === "1") {
    flags.push({ title: "HONEYPOT DETECTED", description: "This contract is a honeypot — you can buy but cannot sell. Do NOT interact.", severity: 5 });
  }
  if (data.is_open_source === "0") {
    flags.push({ title: "Contract source code is NOT verified", description: "The contract code is not published. You cannot audit what it does. Major red flag.", severity: 4 });
  }
  if (data.is_proxy === "1") {
    flags.push({ title: "Upgradeable proxy contract", description: "The contract logic can be changed by the owner at any time.", severity: 3 });
  }
  if (data.is_mintable === "1") {
    flags.push({ title: "Owner can mint unlimited tokens", description: "Token supply can be inflated, destroying your holdings' value.", severity: 4 });
  }
  if (data.can_take_back_ownership === "1") {
    flags.push({ title: "Ownership can be reclaimed", description: "Even if renounced, owner can take control back.", severity: 4 });
  }
  if (data.hidden_owner === "1") {
    flags.push({ title: "Hidden owner detected", description: "There's a secret owner address with privileges — extreme red flag.", severity: 5 });
  }
  if (data.selfdestruct === "1") {
    flags.push({ title: "Contract is self-destructible", description: "Owner can destroy the contract, potentially wiping balances.", severity: 5 });
  }
  if (data.buy_tax && parseFloat(data.buy_tax) > 0.1) {
    flags.push({ title: `High buy tax: ${(parseFloat(data.buy_tax) * 100).toFixed(1)}%`, description: "Excessive buy tax drains your purchase value immediately.", severity: 3 });
  }
  if (data.sell_tax && parseFloat(data.sell_tax) > 0.1) {
    flags.push({ title: `High sell tax: ${(parseFloat(data.sell_tax) * 100).toFixed(1)}%`, description: "Excessive sell tax — you may lose most of your money when exiting.", severity: 4 });
  }
  if (data.cannot_sell_all === "1") {
    flags.push({ title: "Cannot sell 100% of tokens", description: "Contract blocks selling all holdings — classic scam pattern.", severity: 5 });
  }
  if (data.slippage_modifiable === "1") {
    flags.push({ title: "Slippage can be modified by owner", description: "Owner can change trading tax anytime — they could raise it to 100%.", severity: 4 });
  }
  if (data.trading_cooldown === "1") {
    flags.push({ title: "Trading cooldown enabled", description: "Limits how often you can sell — can be used to trap holders.", severity: 2 });
  }
  if (data.is_airdrop_scam === "1") {
    flags.push({ title: "Known airdrop scam token", description: "This token is flagged as part of an airdrop scam operation.", severity: 5 });
  }

  // Holder concentration check
  if (data.holders && data.holders.length > 0) {
    const top1 = parseFloat(data.holders[0].percent || "0");
    if (top1 > 0.5) {
      flags.push({ title: `Top holder owns ${(top1 * 100).toFixed(1)}% of supply`, description: "Extreme holder concentration. A single wallet can crash the price.", severity: 5 });
    } else if (top1 > 0.2) {
      flags.push({ title: `High holder concentration: ${(top1 * 100).toFixed(1)}%`, description: "One wallet owns a significant portion — price manipulation risk.", severity: 3 });
    }
  }

  return flags;
}
