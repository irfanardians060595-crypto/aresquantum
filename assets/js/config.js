/* Ares Quantum runtime configuration. Local Node server proxies external APIs. */
(() => {
  const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const localBase = window.location.origin;
  window.ARES_CONFIG = {
    entangleApiBase: 'https://entangle-api.blueplant-079c08a7.spaincentral.azurecontainerapps.io/api/v1',
    entangleProxyBase: localHost ? `${localBase}/proxy/entangle` : null,
    githubApiBase: localHost ? `${localBase}/proxy/github` : 'https://api.github.com/search',
    elysiumRpc: 'https://triport.io/public/elysium',
    elysiumRpcProxy: localHost ? `${localBase}/proxy/elysium` : null,
    elysiumPublicRpc: 'https://triport.io/public/elysium',
    elysiumFallbackRpc: 'https://rpc.elysium.kinetiq.xyz',
    elysiumChainId: 99901,
    elysiumChainHex: '0x1863d',
    elysiumNativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
    elysiumExplorer: 'https://elysium.kinetiq.xyz/explorer'
  };
})();
