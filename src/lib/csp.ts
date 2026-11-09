type PolicyOptions = {
  nonce: string;
  isDevelopment: boolean;
  allowsMapTiles: boolean;
};

export function buildContentSecurityPolicy(options: PolicyOptions): string {
  const scriptSources = ["'self'", `'nonce-${options.nonce}'`, "'strict-dynamic'"];
  if (options.isDevelopment) {
    scriptSources.push("'unsafe-eval'");
  }
  const connectSources = ["'self'"];
  if (options.isDevelopment) {
    connectSources.push("ws:", "wss:");
  }
  if (options.allowsMapTiles) {
    connectSources.push("https:");
  }
  const imageSources = ["'self'", "data:", "blob:"];
  if (options.allowsMapTiles) {
    imageSources.push("https:");
  }

  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", scriptSources],
    ["style-src", ["'self'", `'nonce-${options.nonce}'`]],
    ["style-src-attr", ["'unsafe-inline'"]],
    ["img-src", imageSources],
    ["font-src", ["'self'", "data:"]],
    ["connect-src", connectSources],
    ["worker-src", ["'self'", "blob:"]],
    ["child-src", ["'self'", "blob:"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["frame-ancestors", ["'none'"]],
  ];

  return directives.map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");
}
