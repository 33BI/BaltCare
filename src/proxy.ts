import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "./lib/csp";
import { routing } from "./i18n/routing";

const handleIntl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = buildContentSecurityPolicy({
    nonce,
    isDevelopment: process.env.NODE_ENV === "development",
    allowsMapTiles: Boolean(process.env["MAP_STYLE_URL"]),
    allowsGoogleMaps: Boolean(process.env["GOOGLE_MAPS_API_KEY"]),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = handleIntl(new NextRequest(request, { headers: requestHeaders }));
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
