import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Renidly } from "renidly";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";
import { MAX_CHARS } from "../src/reply.js";

function envelope(data: unknown, credits = { consumed: "1", balance: "99" }) {
  return new Response(JSON.stringify({ success: true, statusCode: 200, data }), {
    status: 200,
    headers: { "content-type": "application/json", "x-credits-consumed": credits.consumed, "x-credits-balance": credits.balance },
  });
}

async function connect(fetch: typeof globalThis.fetch, options = {}) {
  const client = new Client({ name: "test", version: "0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await createServer(new Renidly("rnd-test", { fetch, maxRetries: 0 }), options).connect(a);
  await client.connect(b);
  return client;
}

describe("renidly-mcp", () => {
  it("lists tools with credit costs", async () => {
    const c = await connect(() => Promise.reject(new Error("no network")));
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name)).toContain("live_enrich_people_bulk");
    expect(tools.find((t) => t.name === "get_credits")?.description).toMatch(/FREE/);
    expect(tools.find((t) => t.name === "get_company")?.title).toBe("Get company");
    for (const t of tools) {
      expect(t.annotations, t.name).toEqual({ title: t.title, readOnlyHint: true, destructiveHint: false, openWorldHint: true });
    }
  });

  it("leaves the phone tools out of the hosted server", async () => {
    const names = async (options?: object) =>
      (await (await connect(() => Promise.reject(new Error("no network")), options)).listTools()).tools.map((t) => t.name);
    const all = await names();
    expect(all).toContain("find_phone");
    expect(await names({ phones: false })).toEqual(all.filter((n) => !n.endsWith("_phone")));
  });

  it("returns record JSON plus credits footer", async () => {
    const c = await connect(async (url) => {
      expect(String(url)).toContain("/people/profile?id=prsn_1");
      return envelope({ id: "prsn_1", headline: "CTO" });
    });
    const r = await c.callTool({ name: "get_person", arguments: { id: "prsn_1" } });
    const text = (r.content as { text: string }[])[0].text;
    expect(text).toContain('"headline": "CTO"');
    expect(text).toContain("[credits: consumed 1, remaining 99]");
  });

  it("maps API errors to isError without throwing", async () => {
    const c = await connect(async () =>
      new Response(JSON.stringify({ success: false, statusCode: 402, message: "Insufficient credits" }), { status: 402 }),
    );
    const r = await c.callTool({ name: "verify_email", arguments: { email: "a@b.co" } });
    expect(r.isError).toBe(true);
    expect((r.content as { text: string }[])[0].text).toMatch(/Insufficient credits/);
  });

  it("workforce tools call the workforce routes", async () => {
    const urls: string[] = [];
    const c = await connect(async (url) => {
      urls.push(String(url));
      return envelope({ total: 1, companies: [{ id: "org_a" }] });
    });
    await c.callTool({ name: "get_company_headcount", arguments: { slug: "stripe", by: "department", from: "2024-01" } });
    await c.callTool({ name: "get_workforce_rankings", arguments: { board: "layoffs", country: "US" } });
    const r = await c.callTool({ name: "list_workforce_companies", arguments: { min_staff: 200 } });
    expect(urls[0]).toContain("/api/data/v1/companies/headcount?slug=stripe&by=department&from=2024-01");
    expect(urls[1]).toContain("/api/data/v1/workforce/rankings?country=US&board=layoffs");
    expect(urls[2]).toContain("/api/data/v1/workforce/companies?limit=100&min_staff=200");
    expect((r.content as { text: string }[])[0].text).toContain('"id": "org_a"');
  });

  it("truncates oversized bulk responses", async () => {
    const c = await connect(async () => envelope({ profiles: [{ blob: "x".repeat(MAX_CHARS) }] }, { consumed: "1", balance: "9" }));
    const r = await c.callTool({ name: "live_enrich_people_bulk", arguments: { entityIds: ["e1"] } });
    const text = (r.content as { text: string }[])[0].text;
    expect(text).toMatch(/truncated/);
    expect(text.length).toBeLessThan(MAX_CHARS + 500);
  });
});
