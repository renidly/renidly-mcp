import { getOAuthProtectedResourceMetadataUrl, mcpAuthRouter } from "@modelcontextprotocol/sdk/server/auth/router.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { Renidly } from "renidly";
import { oauthProvider } from "./oauth.js";
import { clientOptions, createServer } from "./server.js";

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3100);
const allowedHosts = (process.env.ALLOWED_HOSTS ?? "mcp.renidly.com").split(",");
const publicUrl = new URL(process.env.PUBLIC_URL ?? "https://mcp.renidly.com");
const resourceUrl = new URL("/mcp", publicUrl);

const provider = oauthProvider({
  secret: process.env.MCP_OAUTH_SECRET ?? "",
  consentUrl: process.env.CONSENT_URL ?? "https://renidly.com/connect",
  backendUrl: process.env.BACKEND_URL ?? "https://renidly.com/api/panel",
});
// Tells OAuth clients (Claude, ChatGPT…) where to sign in.
const challenge = `Bearer resource_metadata="${getOAuthProtectedResourceMetadataUrl(resourceUrl)}"`;

function rpcError(res: any, status: number, message: string) {
  res.status(status).json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null });
}

// The caller's API key: X-renidly-apikey or a raw key as Bearer (developers),
// or the key inside an OAuth access token (Sign in with Renidly).
async function apiKey(req: any): Promise<string | undefined> {
  const header = req.get("x-renidly-apikey")?.trim();
  if (header) return header;
  const bearer = req.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!bearer) return;
  if (/^(rnd|enterprise)-/.test(bearer)) return bearer;
  return provider.verifyAccessToken(bearer).then((a) => a.extra?.key as string, () => undefined);
}

const app = createMcpExpressApp({ host, allowedHosts });
// nginx is the only proxy and sends Cloudflare's client IP; the OAuth rate limits key on it.
app.set("trust proxy", "loopback");
app.use(
  mcpAuthRouter({
    provider,
    issuerUrl: publicUrl,
    resourceServerUrl: resourceUrl,
    resourceName: "Renidly",
    // Registrations are stateless and live as long as the client id, so the secret never expires.
    clientRegistrationOptions: { clientIdGeneration: false, clientSecretExpirySeconds: 0 },
  }),
);

// Stateless: a fresh server per request, so no session state to share or lose between restarts.
app.post("/mcp", async (req: any, res: any) => {
  const key = await apiKey(req);
  if (!key) {
    res.set("WWW-Authenticate", req.get("authorization") ? `${challenge}, error="invalid_token"` : challenge);
    return rpcError(res, 401, "Sign in with Renidly, or send your API key as X-renidly-apikey");
  }

  const server = createServer(new Renidly(key, clientOptions), { phones: false });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) rpcError(res, 500, "Internal server error");
  }
});

app.all("/mcp", (_req: any, res: any) => rpcError(res, 405, "Method not allowed"));

app.listen(port, host, () => console.log(`renidly-mcp remote listening on http://${host}:${port}/mcp`));
