// "Sign in with Renidly" for the hosted server. Stateless: every token is either
// signed (shared with the Renidly backend) or encrypted (only this server reads it).
// The backend owns the connection; this file only checks tokens and asks it for the key.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { InvalidClientMetadataError, InvalidGrantError, InvalidTokenError, ServerError } from "@modelcontextprotocol/sdk/server/auth/errors.js";
import type { OAuthServerProvider } from "@modelcontextprotocol/sdk/server/auth/provider.js";
import type { OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";

const HOUR = 3600;
const DAY = 24 * HOUR;
// Access tokens are never checked against the backend, so a deleted connection
// only drops out of the AI tool when its token expires and the refresh fails.
// Short tokens make that minutes, not an hour.
const ACCESS_TTL = 5 * 60;
const now = () => Math.floor(Date.now() / 1000);
type Claims = Record<string, any>;

export type OAuthConfig = {
  secret: string; // MCP_OAUTH_SECRET, same value as the backend's
  consentUrl: string; // dashboard page where the user picks the org and presses Connect
  backendUrl: string; // Renidly backend API base, e.g. https://renidly.com/api/panel
  fetch?: typeof fetch;
};

export function tokens(secret: string) {
  if (secret.length < 32) throw new Error("MCP_OAUTH_SECRET must be at least 32 characters");
  const mac = (body: string) => createHmac("sha256", secret).update(body).digest("base64url");
  const sealKey = createHash("sha256").update(`seal:${secret}`).digest();
  const fresh = (c: Claims | undefined, typ: string) => (c?.typ === typ && c.exp > now() ? c : undefined);

  return {
    // Same format as the backend's apikeys/mcp_oauth.py: base64url(json).base64url(hmac-sha256)
    sign(typ: string, ttl: number, claims: Claims): string {
      const body = Buffer.from(JSON.stringify({ ...claims, typ, exp: now() + ttl })).toString("base64url");
      return `${body}.${mac(body)}`;
    },
    verify(token: string, typ: string): Claims | undefined {
      const [body, sig, extra] = token.split(".");
      if (!body || !sig || extra !== undefined) return;
      const a = Buffer.from(sig);
      const b = Buffer.from(mac(body));
      if (a.length !== b.length || !timingSafeEqual(a, b)) return;
      try {
        return fresh(JSON.parse(Buffer.from(body, "base64url").toString()), typ);
      } catch {
        return;
      }
    },
    // AES-256-GCM, for tokens that hold secrets (the API key, the client secret).
    seal(typ: string, ttl: number, claims: Claims): string {
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", sealKey, iv);
      const data = Buffer.concat([c.update(JSON.stringify({ ...claims, typ, exp: now() + ttl })), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
    },
    unseal(token: string, typ: string): Claims | undefined {
      try {
        const raw = Buffer.from(token, "base64url");
        const d = createDecipheriv("aes-256-gcm", sealKey, raw.subarray(0, 12), { authTagLength: 16 });
        d.setAuthTag(raw.subarray(12, 28));
        return fresh(JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString()), typ);
      } catch {
        return;
      }
    },
  };
}

export function oauthProvider(cfg: OAuthConfig): OAuthServerProvider {
  const t = tokens(cfg.secret);
  const doFetch = cfg.fetch ?? fetch;

  // Spend a code or refresh token at the backend (single use) and mint the next pair.
  async function grant(connection: string, generation: number, clientId: string): Promise<OAuthTokens> {
    let res: Response;
    try {
      res = await doFetch(`${cfg.backendUrl}/user/mcp/advance/`, {
        method: "POST",
        headers: { authorization: `Bearer ${cfg.secret}`, "content-type": "application/json" },
        body: JSON.stringify({ connection, generation }),
        redirect: "error", // never follow a redirect carrying the shared secret
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new ServerError("Renidly is unreachable, try again");
    }
    if (res.status === 400) throw new InvalidGrantError("This connection is no longer active. Connect Renidly again.");
    if (!res.ok) throw new ServerError("Renidly is unavailable, try again");
    const { data } = (await res.json()) as { data: { key: string; generation: number } };
    return {
      access_token: t.seal("access", ACCESS_TTL, { k: data.key, ci: clientId }),
      token_type: "Bearer",
      expires_in: ACCESS_TTL,
      refresh_token: t.seal("refresh", 30 * DAY, { c: connection, g: data.generation, ci: clientId }),
    };
  }

  function code(clientId: string, value: string): Claims {
    const c = t.verify(value, "code");
    if (!c || c.ci !== clientId) throw new InvalidGrantError("Invalid or expired authorization code");
    return c;
  }

  return {
    // Dynamic client registration with no database: the client id IS the sealed registration.
    clientsStore: {
      getClient(clientId) {
        const m = t.unseal(clientId, "client")?.m;
        return m && { ...m, client_id: clientId };
      },
      registerClient(client) {
        const m = { ...client, client_id_issued_at: now() };
        if (JSON.stringify(m).length > 2000) throw new InvalidClientMetadataError("Client metadata is too large");
        return { ...m, client_id: t.seal("client", 3650 * DAY, { m }) };
      },
    },

    async authorize(client, params, res) {
      const request = t.sign("authorize", 600, {
        client_id: client.client_id,
        client_name: client.client_name ?? "",
        redirect_uri: params.redirectUri,
        code_challenge: params.codeChallenge,
        state: params.state,
      });
      res.redirect(302, `${cfg.consentUrl}?request=${encodeURIComponent(request)}`);
    },

    async challengeForAuthorizationCode(client, authorizationCode) {
      return code(client.client_id, authorizationCode).cc;
    },

    async exchangeAuthorizationCode(client, authorizationCode, _verifier, redirectUri) {
      const c = code(client.client_id, authorizationCode);
      if (redirectUri !== undefined && redirectUri !== c.ru) throw new InvalidGrantError("redirect_uri does not match");
      return grant(c.c, c.g, client.client_id);
    },

    async exchangeRefreshToken(client, refreshToken) {
      const r = t.unseal(refreshToken, "refresh");
      if (!r || r.ci !== client.client_id) throw new InvalidGrantError("Invalid or expired refresh token");
      return grant(r.c, r.g, client.client_id);
    },

    async verifyAccessToken(token) {
      const a = t.unseal(token, "access");
      if (!a) throw new InvalidTokenError("Invalid or expired access token");
      return { token, clientId: a.ci, scopes: [], expiresAt: a.exp, extra: { key: a.k } };
    },
  };
}
