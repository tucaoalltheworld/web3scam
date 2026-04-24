// Etherscan V2 API — single key for all chains
// Docs: https://docs.etherscan.io/etherscan-v2

const CHAIN_IDS: Record<string, number> = {
  ethereum: 1,
  bsc: 56,
  polygon: 137,
  arbitrum: 42161,
  base: 8453,
  optimism: 10,
  avalanche: 43114,
};

function getApiKey(chain: string): string {
  // Etherscan V2 uses single API key across all chains
  return process.env.ETHERSCAN_API_KEY || process.env.BSCSCAN_API_KEY || "";
}

export interface ContractInfo {
  is_verified: boolean;
  contract_name?: string;
  compiler_version?: string;
  source_code?: string;
  creator_address?: string;
  creation_tx?: string;
  creation_timestamp?: number;
}

export interface WalletActivity {
  tx_count: number;
  first_tx_time?: number;
  last_tx_time?: number;
  eth_balance?: string;
  token_count?: number;
}

export async function getContractInfo(chain: string, contractAddress: string): Promise<ContractInfo | null> {
  const chainId = CHAIN_IDS[chain.toLowerCase()];
  if (!chainId || !contractAddress) return null;
  const key = getApiKey(chain);
  if (!key) return null;

  try {
    // Use V2 unified endpoint
    const base = `https://api.etherscan.io/v2/api?chainid=${chainId}`;

    // Get source code (includes verification status)
    const sourceUrl = `${base}&module=contract&action=getsourcecode&address=${contractAddress}&apikey=${key}`;
    const sourceRes = await fetch(sourceUrl, { signal: AbortSignal.timeout(10000) });
    const sourceJson = await sourceRes.json();
    const source = sourceJson.result?.[0];

    if (!source) return null;

    const info: ContractInfo = {
      is_verified: source.SourceCode !== "" && source.SourceCode !== undefined,
      contract_name: source.ContractName || undefined,
      compiler_version: source.CompilerVersion || undefined,
      source_code: source.SourceCode ? String(source.SourceCode).substring(0, 5000) : undefined, // cap size
    };

    // Get contract creator
    try {
      const creatorUrl = `${base}&module=contract&action=getcontractcreation&contractaddresses=${contractAddress}&apikey=${key}`;
      const creatorRes = await fetch(creatorUrl, { signal: AbortSignal.timeout(10000) });
      const creatorJson = await creatorRes.json();
      if (creatorJson.result?.[0]) {
        info.creator_address = creatorJson.result[0].contractCreator;
        info.creation_tx = creatorJson.result[0].txHash;
      }
    } catch {}

    return info;
  } catch (e) {
    console.error("Etherscan error:", e);
    return null;
  }
}

export async function getWalletActivity(chain: string, wallet: string): Promise<WalletActivity | null> {
  const chainId = CHAIN_IDS[chain.toLowerCase()];
  if (!chainId || !wallet) return null;
  const key = getApiKey(chain);
  if (!key) return null;

  try {
    const base = `https://api.etherscan.io/v2/api?chainid=${chainId}`;

    // Get latest tx list (we use this to know tx count + timing)
    const txUrl = `${base}&module=account&action=txlist&address=${wallet}&page=1&offset=100&sort=asc&apikey=${key}`;
    const balanceUrl = `${base}&module=account&action=balance&address=${wallet}&apikey=${key}`;

    const [txRes, balRes] = await Promise.all([
      fetch(txUrl, { signal: AbortSignal.timeout(10000) }),
      fetch(balanceUrl, { signal: AbortSignal.timeout(10000) }),
    ]);

    const txJson = await txRes.json();
    const balJson = await balRes.json();

    const txs = Array.isArray(txJson.result) ? txJson.result : [];
    const activity: WalletActivity = {
      tx_count: txs.length,
      first_tx_time: txs[0]?.timeStamp ? parseInt(txs[0].timeStamp) : undefined,
      last_tx_time: txs[txs.length - 1]?.timeStamp ? parseInt(txs[txs.length - 1].timeStamp) : undefined,
      eth_balance: balJson.result || "0",
    };

    return activity;
  } catch (e) {
    console.error("Etherscan wallet error:", e);
    return null;
  }
}

export function analyzeCreatorWallet(activity: WalletActivity | null): Array<{ title: string; description: string; severity: number }> {
  const flags: Array<{ title: string; description: string; severity: number }> = [];
  if (!activity) return flags;

  const now = Date.now() / 1000;
  const accountAge = activity.first_tx_time ? (now - activity.first_tx_time) / 86400 : 0;

  if (accountAge < 7) {
    flags.push({ title: "Contract creator wallet is less than 7 days old", description: "Fresh wallets deploying contracts are a classic rugpull pattern.", severity: 4 });
  } else if (accountAge < 30) {
    flags.push({ title: "Creator wallet less than 30 days old", description: "Short wallet history is concerning. Established devs usually have old wallets.", severity: 3 });
  }

  if (activity.tx_count < 5) {
    flags.push({ title: "Creator wallet has very few transactions", description: `Only ${activity.tx_count} transactions total — looks disposable.`, severity: 3 });
  }

  return flags;
}
