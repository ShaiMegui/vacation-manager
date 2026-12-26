import { APIGatewayProxyStructuredResultV2 } from "commoneventframework";
import { config } from "../config";

/**
 * CEF adds its own routes, without authentication: /context, /dependencies, /info,
 * /parameter-store/*, /doc and /doc/spec. Only the documentation is useful, in development.
 */
export const isClosedRoute = (handlerRef: string): boolean =>
  handlerRef.startsWith("__builtin__/") &&
  !(config.isDevelopment && handlerRef.startsWith("__builtin__/doc"));

const DOC_SCRIPT = 'src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"';
const PINNED_DOC_SCRIPT =
  'src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js" ' +
  'integrity="sha256-Ai3OecS0N3GsPMHi4ljGxiZ+q2g6qgA2npo1iqe6Hs0=" crossorigin="anonymous"';

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

/** Applied to every response, errors included. */
export function secureResponse(response: APIGatewayProxyStructuredResultV2): APIGatewayProxyStructuredResultV2 {
  // CEF opens every response to all origins. The frontend shares ours, so no other one needs access.
  const headers = Object.entries(response.headers ?? {}).filter(
    ([name]) => !name.startsWith("Access-Control-"),
  );
  return {
    ...response,
    headers: { ...Object.fromEntries(headers), ...SECURITY_HEADERS },
    // The documentation page loads the latest version of an outside script, which could act with the
    // session of whoever opens it. The browser only runs this exact version.
    body: response.body?.replace(DOC_SCRIPT, PINNED_DOC_SCRIPT),
  };
}
