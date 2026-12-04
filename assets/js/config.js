/* Ares Quantum runtime configuration. Same-origin API routes work locally and on Vercel. */
(() => {
  const base = window.location.origin;
  window.ARES_CONFIG = {
    entangleApiBase: 'https://entangle-api.blueplant-079c08a7.spaincentral.azurecontainerapps.io/api/v1',
    entangleProxyBase: `${base}/proxy/entangle`,
    githubApiBase: `${base}/proxy/github`,
    elysiumRpc: 'https://triport.io/public/elysium',
    elysiumRpcProxy: `${base}/proxy/elysium`,
    elysiumPublicRpc: 'https://triport.io/public/elysium',
    elysiumFallbackRpc: 'https://rpc.elysium.kinetiq.xyz',
    elysiumChainId: 99901,
    elysiumChainHex: '0x1863d',
    elysiumNativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
    elysiumExplorer: 'https://elysium.kinetiq.xyz/explorer'
  };
})();
