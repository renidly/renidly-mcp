import { describe, expect, it } from "vitest";
import { oauthProvider, tokens } from "../src/oauth.js";

const secret = "s".repeat(40);
const t = tokens(secret);

// Fake backend: spends generation g once, like apikeys.services.advance_connection.
function backend() {
  let gen = 0;
  const calls: unknown[] = [];
  const fetch = async (url: unknown, init?: RequestInit) => {
    expect(url).toBe("https://renidly.com/api/panel/user/mcp/advance/");
    expect(init?.redirect).toBe("error");
    expect((init?.headers as Record<string, string>).authorization).toBe(`Bearer ${secret}`);
    const body = JSON.parse(String(init?.body));
    calls.push(body);
    if (body.generation !== gen) return new Response("{}", { status: 400 });
    gen += 1;
    return Response.json({ data: { key: "rnd-secret", generation: gen } });
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}

async function connect() {
  const b = backend();
  const p = oauthProvider({ secret, consentUrl: "https://renidly.com/connect", backendUrl: "https://renidly.com/api/panel", fetch: b.fetch });
  const client = await p.clientsStore.registerClient!({ redirect_uris: ["https://claude.ai/cb"], client_name: "Claude", client_secret: "client-secret-value" });
  let location = "";
  await p.authorize(client, { redirectUri: "https://claude.ai/cb", codeChallenge: "cc", state: "st" }, { redirect: (_s: number, u: string) => (location = u) } as never);
  const req = t.verify(new URL(location).searchParams.get("request")!, "authorize")!;
  // What the backend's approve endpoint hands back after the user presses Connect.
  const code = t.sign("code", 60, { c: "key_1", g: 0, ci: req.client_id, ru: req.redirect_uri, cc: req.code_challenge });
  return { p, b, client, req, code };
}

describe("oauth", () => {
  it("registers clients without storage and keeps the secret out of sight", async () => {
    const { p, client, req } = await connect();
    expect(client.client_id).not.toContain("client-secret-value");
    expect((await p.clientsStore.getClient(client.client_id))?.client_secret).toBe("client-secret-value");
    expect(await p.clientsStore.getClient(client.client_id.slice(0, -2) + "AA")).toBeUndefined();
    expect(req).toMatchObject({ client_name: "Claude", redirect_uri: "https://claude.ai/cb", code_challenge: "cc", state: "st" });
  });

  it("exchanges a code once, refreshes with rotation, and the token holds the key", async () => {
    const { p, client, code } = await connect();
    expect(await p.challengeForAuthorizationCode(client, code)).toBe("cc");
    const first = await p.exchangeAuthorizationCode(client, code, undefined, "https://claude.ai/cb");
    expect(first.access_token).not.toContain("rnd-");
    expect(first.expires_in).toBe(300); // short-lived: a deleted connection drops out within minutes
    expect((await p.verifyAccessToken(first.access_token)).extra?.key).toBe("rnd-secret");

    const second = await p.exchangeRefreshToken(client, first.refresh_token!);
    await expect(p.exchangeRefreshToken(client, first.refresh_token!)).rejects.toThrow(/no longer active/); // replay
    await expect(p.exchangeAuthorizationCode(client, code)).rejects.toThrow(/no longer active/);
    expect(second.refresh_token).not.toBe(first.refresh_token);
  });

  it("rejects tampered, foreign and mismatched tokens", async () => {
    const { p, client, code } = await connect();
    const other = await p.clientsStore.registerClient!({ redirect_uris: ["https://evil.example/cb"] });
    await expect(p.challengeForAuthorizationCode(other, code)).rejects.toThrow(/Invalid/);
    await expect(p.exchangeAuthorizationCode(client, code, undefined, "https://evil.example/cb")).rejects.toThrow(/redirect_uri/);
    await expect(p.challengeForAuthorizationCode(client, code.slice(0, -2) + "xx")).rejects.toThrow(/Invalid/);
    await expect(p.verifyAccessToken(t.seal("refresh", 60, { k: "rnd-x" }))).rejects.toThrow(/Invalid/);
    await expect(p.verifyAccessToken(t.seal("access", -1, { k: "rnd-x" }))).rejects.toThrow(/Invalid/);
    expect(() => tokens("short")).toThrow(/32/);
  });
});
