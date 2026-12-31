# Renidly MCP Server

[![npm version](https://img.shields.io/npm/v/renidly-mcp.svg)](https://www.npmjs.com/package/renidly-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/node/v/renidly-mcp.svg)](https://nodejs.org/)

A [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server for the [Renidly](https://renidly.com) B2B professional data APIs. It lets AI assistants and coding agents such as Claude, ChatGPT, Cursor, VS Code Copilot, Gemini CLI and Codex look up people, companies, universities, skills, job changes and workforce trends, find and verify work emails, and resolve phone numbers.

There are two ways to use it:

- **Hosted:** connect your AI tool to `https://mcp.renidly.com/mcp` and sign in with your Renidly account, or send an API key. Nothing to install or run.
- **Local:** run it on your machine with `npx -y renidly-mcp` and an API key. Needs Node.js 18 or newer.

Both expose the same tools and bill the same way.

## What you can do with it

Ask your assistant, in plain language, to:

- Look up a person's professional profile by id or public handle.
- Search people by title, company, location, skills, seniority, tenure, education or recent job change.
- Pull a company record and list its current or former employees.
- Find who recently joined or left a set of companies.
- Follow how a company grows, hires and loses people: monthly headcount by department, level or country, attrition, a layoff signal, where its people go and come from, and benchmarks against its industry or country.
- Find a person's work email from name and domain, or from a profile URL, and verify deliverability.
- Resolve the person and company behind a business email or a phone number.
- Get the freshest live snapshot of a person or company when the clean dataset isn't recent enough.
- Check the credit balance at any time, for free.

## Get an account

[Sign up at renidly.com](https://renidly.com/signup) to get 100 free credits, no credit card required. Signing in from your AI tool only needs this account. If you connect with an API key instead, or run the server locally, create a key in the dashboard; keys start with `rnd-`. See [API keys](https://renidly.com/docs/api-keys).

## Connect to the hosted server

| Setting | Value |
|---|---|
| URL | `https://mcp.renidly.com/mcp` |
| Transport | Streamable HTTP |
| Auth | Sign in with Renidly (OAuth), or an API key in the `X-renidly-apikey` header |

### Sign in with Renidly (recommended)

1. Add the URL above to your AI tool. Don't add any header.
2. Your browser opens renidly.com. Sign in, choose the organization the tool may use, and click **Connect**.
3. You're sent back to your AI tool, and the Renidly tools are ready.

Good to know:

- You need to be an owner, admin or developer of the organization. Every call is billed to the organization you chose.
- The AI tool never sees an API key. It gets a short-lived, encrypted token that only works with this server.
- Each connection appears in your dashboard under **Connections**, with its own usage and logs. Delete it there to cut the tool off; it stops working within minutes.

### Or use an API key

Send your key in the `X-renidly-apikey` header. Clients that can only send a token can use `Authorization: Bearer rnd-...` or put the key in their token field; the server accepts the key either way. Prefer an environment variable over pasting the key into a file you commit.

### Quick reference

| AI tool | Where to add `https://mcp.renidly.com/mcp` | Sign-in | API key | Official docs |
|---|---|---|---|---|
| Claude (web, Desktop) | Customize → Connectors → Add custom connector | Yes | Yes | [Custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) |
| ChatGPT | Plugins → + → Add custom MCP server | Yes | No | [Custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) |
| Claude Code | `claude mcp add` | Yes | Yes | [Claude Code MCP](https://code.claude.com/docs/en/mcp) |
| Cursor | `~/.cursor/mcp.json` | Yes | Yes | [Cursor MCP](https://docs.grok.com/build/agents-window/mcp) |
| VS Code (Copilot) | `.mcp.json` or `~/.copilot/mcp-config.json` | Yes | Yes | [VS Code MCP configuration](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) |
| Windsurf / Devin Local | `~/.config/devin/mcp_config.json` | Yes | Yes | [Devin Local customizations](https://docs.devin.ai/desktop/devin-local/customizations) |
| Gemini CLI | `gemini mcp add` | Yes | Yes | [Gemini CLI MCP servers](https://geminicli.com/docs/tools/mcp-server/) |
| Codex CLI | `codex mcp add` | Yes | Yes | [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) |
| Zed | `settings.json` → `context_servers` | Yes | Yes | [Zed MCP](https://zed.dev/docs/ai/mcp) |
| JetBrains (Junie) | `~/.junie/mcp/mcp.json` | Yes | Yes | [Junie MCP](https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html) |
| Cline | MCP Servers → Remote Servers | — | Yes | [Cline MCP](https://docs.cline.bot/mcp/mcp-overview) |
| Goose | `goose configure` → Remote Extension | Yes | — | [Goose extensions](https://goose-docs.ai/docs/getting-started/using-extensions/) |
| Mistral Le Chat | Connectors → Add Connector → Custom MCP Connector | Yes | No | [Mistral MCP connectors](https://docs.mistral.ai/vibe/work/web/connectors/mcp-connectors) |
| Perplexity | Plugins → Add custom → Add MCP connector | Yes | No | [Perplexity custom connectors](https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors) |
| Microsoft Copilot Studio | Agent → Tools → Add a tool → Model Context Protocol | Yes | Yes | [Copilot Studio MCP](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent) |
| Claude API | `mcp_servers` in the request | — | Yes | [Claude MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector) |
| OpenAI API (Responses) | `tools` entry of type `mcp` | — | Yes | [OpenAI remote MCP](https://developers.openai.com/api/docs/guides/tools-connectors-mcp) |

Menus change often; if a step below doesn't match what you see, the tool's official docs in the table are the source of truth.

### Claude (web and Claude Desktop)

Custom connectors are available on all Claude plans; Free plans are limited to one.

1. Go to **Customize → Connectors**, click **+ Add**, then **Add custom connector**.
2. Name it `Renidly`, enter the URL `https://mcp.renidly.com/mcp`, and click **Continue**.
3. Keep sign-in on. If asked how Claude should register, choose **Register automatically**.
4. Click **Add**, then sign in to Renidly in the window that opens.

To use an API key instead, choose **No sign in** and add the request header `X-renidly-apikey` with your key. Turn the connector on in a chat from **+ → Connectors**. On Team and Enterprise plans, an Owner adds it under **Organization settings → Connectors**. Details: [Get started with custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

### ChatGPT

Available on Business and Enterprise/Edu plans; Pro supports servers like this one that only read data. On Business, only admins and owners can add it.

1. Open **Plugins** (chatgpt.com/plugins), click **+**, then **Add custom MCP server**.
2. Name it `Renidly` and enter `https://mcp.renidly.com/mcp` as the connection URL.
3. Choose OAuth for authentication, confirm the warning, and click **Create as a plugin**.
4. ChatGPT asks you to sign in to Renidly the first time it uses a Renidly tool.

ChatGPT can't send an API key, so use sign-in. Details: [Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

### Claude Code

```sh
claude mcp add --transport http renidly https://mcp.renidly.com/mcp
```

Then run `/mcp` inside Claude Code, select `renidly` and sign in. Add `--scope user` to make it available in every project.

With an API key instead:

```sh
claude mcp add --transport http renidly https://mcp.renidly.com/mcp \
  --header "X-renidly-apikey: rnd-..."
```

Details: [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp).

### Cursor

Add to `~/.cursor/mcp.json` for all projects, or `.cursor/mcp.json` for one project, then sign in when Cursor asks:

```json
{
  "mcpServers": {
    "renidly": { "url": "https://mcp.renidly.com/mcp" }
  }
}
```

With an API key instead, add `"headers": { "X-renidly-apikey": "${env:RENIDLY_API_KEY}" }`; Cursor fills `${env:...}` from your environment. Details: [Cursor MCP docs](https://docs.grok.com/build/agents-window/mcp).

### VS Code (GitHub Copilot)

Add to `.mcp.json` at the workspace root to share it with your team, or `~/.copilot/mcp-config.json` for your user:

```json
{
  "mcpServers": {
    "renidly": { "type": "http", "url": "https://mcp.renidly.com/mcp" }
  }
}
```

A browser window opens to sign in the first time VS Code connects; you can also use **Authenticate** in the server's actions. With an API key instead, add `"headers": { "X-renidly-apikey": "${RENIDLY_API_KEY}" }`. Details: [VS Code MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration).

### Windsurf / Devin Local

Add to `~/.config/devin/mcp_config.json`, or `.devin/mcp_config.json` in a project:

```json
{
  "mcpServers": {
    "renidly": { "url": "https://mcp.renidly.com/mcp", "transport": "http" }
  }
}
```

You're asked to sign in the first time the server is used; if it shows **Needs authentication**, click **Authenticate**. With an API key instead, add `"headers": { "X-renidly-apikey": "rnd-..." }`, and keep the key in `.devin/mcp_config.local.json` rather than the committed project file. Details: [Devin Local customizations](https://docs.devin.ai/desktop/devin-local/customizations).

### Gemini CLI

```sh
gemini mcp add --transport http renidly https://mcp.renidly.com/mcp
```

Then run `/mcp auth renidly` to sign in. In `settings.json`, use `httpUrl` (not `url`) for this server. With an API key instead, add `--header "X-renidly-apikey: rnd-..."`. Details: [MCP servers with Gemini CLI](https://geminicli.com/docs/tools/mcp-server/).

### Codex CLI

```sh
codex mcp add renidly --url https://mcp.renidly.com/mcp
codex mcp login renidly
```

Or in `~/.codex/config.toml`:

```toml
[mcp_servers.renidly]
url = "https://mcp.renidly.com/mcp"
```

With an API key instead, add `env_http_headers = { "X-renidly-apikey" = "RENIDLY_API_KEY" }` to read the key from that environment variable. Details: [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).

### Zed

In `settings.json`, or from **Settings → AI → MCP Servers → Add Server**:

```json
{
  "context_servers": {
    "renidly": { "url": "https://mcp.renidly.com/mcp" }
  }
}
```

Zed prompts you to sign in when the server has no `Authorization` header. With an API key instead, add `"headers": { "Authorization": "Bearer rnd-..." }`. Details: [Model Context Protocol in Zed](https://zed.dev/docs/ai/mcp).

### JetBrains (Junie)

Add to `~/.junie/mcp/mcp.json`, or `.junie/mcp/mcp.json` in a project:

```json
{
  "mcpServers": {
    "renidly": { "url": "https://mcp.renidly.com/mcp" }
  }
}
```

When Junie shows **Authorization required**, run `/mcp authorize renidly` to sign in. With an API key instead, add `"headers": { "X-renidly-apikey": "rnd-..." }`. Details: [Junie MCP configuration](https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html). AI Assistant users add servers under **Settings → Tools → AI Assistant → Model Context Protocol (MCP)**; see [AI Assistant MCP](https://www.jetbrains.com/help/ai-assistant/mcp.html).

### Cline

Open **MCP Servers → Remote Servers**, enter the name `renidly` and the URL, choose **Streamable HTTP**, and click **Add Server**. Then add your API key in `cline_mcp_settings.json` (**Configure MCP Servers**):

```json
{
  "mcpServers": {
    "renidly": {
      "type": "streamableHttp",
      "url": "https://mcp.renidly.com/mcp",
      "headers": { "X-renidly-apikey": "rnd-..." }
    }
  }
}
```

Keep `"type": "streamableHttp"`; without it Cline uses the legacy SSE transport. Details: [Cline MCP](https://docs.cline.bot/mcp/mcp-overview).

### Goose

Run `goose configure`, choose **Add Extension → Remote Extension (Streamable HTTP)**, and enter `https://mcp.renidly.com/mcp`. In Goose Desktop, use **Extensions → Add custom extension**. Goose registers itself and asks you to sign in to Renidly when the extension connects. Details: [Using extensions](https://goose-docs.ai/docs/getting-started/using-extensions/).

### Mistral Le Chat

Go to **Connectors → + Add Connector → Custom MCP Connector**, name it `renidly` (no spaces), enter `https://mcp.renidly.com/mcp` as the server URL, and click **Connect**, then sign in to Renidly. Adding connectors needs an admin; on Free, Pro and Student plans you are the admin of your own account. Details: [MCP connectors](https://docs.mistral.ai/vibe/work/web/connectors/mcp-connectors).

### Perplexity

Open **Plugins → Add custom → Add MCP connector → Remote**. Name it `Renidly`, enter `https://mcp.renidly.com/mcp`, and under **Advanced** choose OAuth and Streamable HTTP. Confirm, click **Add**, then click the connector card to sign in. In an organization, an admin must first allow members to add custom connectors. Details: [Adding custom remote connectors](https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors).

### Microsoft Copilot Studio

In your agent, go to **Tools → Add a tool → New tool → Model Context Protocol**, and enter a name, a description and the server URL. Choose **OAuth 2.0 → Dynamic discovery**, click **Create**, then **Create a new connection** to sign in, and **Add to agent**. With an API key instead, choose **API key**, type **Header**, header name `X-renidly-apikey`. Details: [Connect your agent to an existing MCP server](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent).

### Claude API

Use the MCP connector and pass your Renidly key as `authorization_token`:

```sh
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2026-10-21" \
  -H "anthropic-beta: mcp-client-2025-11-20" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 4000,
    "messages": [{"role": "user", "content": "Find the CTO of Stripe and verify their work email."}],
    "mcp_servers": [{
      "type": "url",
      "url": "https://mcp.renidly.com/mcp",
      "name": "renidly",
      "authorization_token": "rnd-..."
    }],
    "tools": [{ "type": "mcp_toolset", "mcp_server_name": "renidly" }]
  }'
```

Details: [Claude MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector).

### OpenAI API (Responses)

Add Renidly as a remote MCP tool and pass your key in `authorization`:

```json
{
  "type": "mcp",
  "server_label": "renidly",
  "server_url": "https://mcp.renidly.com/mcp",
  "authorization": "rnd-...",
  "require_approval": "never"
}
```

OpenAI does not store the `authorization` value, so send it with every request. Details: [OpenAI remote MCP guide](https://developers.openai.com/api/docs/guides/tools-connectors-mcp).

## Run it locally instead

The same server runs on your machine over stdio. Your MCP client starts it with `npx`.

**Claude Code**

```sh
claude mcp add renidly -e RENIDLY_API_KEY=rnd-... -- npx -y renidly-mcp
```

**Claude Desktop, Cursor and other clients with a JSON config**

```json
{
  "mcpServers": {
    "renidly": {
      "command": "npx",
      "args": ["-y", "renidly-mcp"],
      "env": { "RENIDLY_API_KEY": "rnd-..." }
    }
  }
}
```

For Claude Desktop, open Settings → Developer → Edit Config and paste this into `claude_desktop_config.json`.

## Tools

### Account

| Tool | Cost | Description |
|---|---|---|
| `get_credits` | free | Current credit balance, tier and per-minute rate limit. |
| `get_route_costs` | free | Per-route credit costs for the whole API. |

### People, companies, institutions, skills (Data API)

| Tool | Cost | Description |
|---|---|---|
| `get_person` | 1 | One professional record by stable `prsn_` id or public handle. |
| `search_people` | 1 per page | Filter people by name, title, company, industry, location, skills, education, tenure, experience, recent job change and more. |
| `get_company` | 1 | One organization by stable `org_` id or public slug. |
| `search_companies` | 1 per page | Filter organizations by name, website, industry, HQ, headcount, followers, founding year. |
| `get_company_employees` | 1 per page | Current or former employees of a company, filterable by title, location and start date. |
| `get_institution` | 1 | One educational institution by normalized name. |
| `search_institutions` | 1 per page | Search institutions by name. |
| `get_institution_alumni` | 1 per page | Alumni and current students of an institution, filterable by degree, field, years and location. |
| `get_skill` | free | One skill by `skl_` id. |
| `search_skills` | free | Search skills by name. |
| `search_job_changes` | 1 per page | Recent joins, departures and title changes, filterable by company, title, location and recency. |

### Emails (Email API)

| Tool | Cost | Description |
|---|---|---|
| `verify_email` | 2 | Deliverability check with catch-all, disposable and role-address flags. |
| `find_email` | 3 | Work email from first name, last name and company domain. |
| `find_email_by_profile_url` | 5 | Work email from a public professional profile URL. |
| `reverse_email` | 5 | The person and company behind a business email address. |
| `get_domain_prospects` | 1 per email returned, 2 for verified only | Known work emails for a company domain, all or verified only. |

### Phones (Phone API)

| Tool | Cost | Description |
|---|---|---|
| `find_phone` | 5 | A person's phone numbers from their profile URL or username. |
| `reverse_phone` | 5 | The people behind a phone number. |

### Live snapshots (Live API)

| Tool | Cost | Description |
|---|---|---|
| `live_enrich_person` | 2 | Freshest full profile of one person by entity id or handle. |
| `live_enrich_people_bulk` | 2 per id | Up to 100 full profiles in a single call, returned immediately. |
| `live_get_company` | 2 | Freshest full profile of one company by numeric id or slug. |
| `live_search_people` | 2 per page | Live discovery search for people by keyword and filters. |
| `live_search_companies` | 2 per page | Live discovery search for companies by keyword and filters. |

Costs are in credits and reflect the price list at the time of writing. The current list is on [Endpoint costs](https://renidly.com/docs/endpoints-cost), and the `get_route_costs` tool returns it live.

## Credits and billing

Billing is identical to calling the REST API directly. Each successful call is charged to the organization you chose when signing in, or that owns the API key, at the standard per-route cost. Failed requests, validation errors, rate-limit rejections and cache hits are not charged. See [Pricing](https://renidly.com/pricing) and [Account & credits](https://renidly.com/docs/account-credits).

To keep agents from spending more than intended:

- Every tool description states its cost, so the model knows the price before it calls.
- Every result ends with `[credits: consumed N, remaining M]`, read from the API's response headers.
- `get_credits` is free and can be called at any time to check the balance.
- The server's instructions tell the model to prefer the cheaper Data API tools and to keep bulk live calls to small batches.
- Responses larger than 100,000 characters are truncated with a notice instead of flooding the model's context.

API errors such as insufficient credits, rate limits or validation failures are returned to the model as tool errors with the API's own message, so it can stop or correct instead of retrying blindly.

## Security

- **Hosted, signed in:** your AI tool never receives an API key. It holds an encrypted access token that expires after five minutes and is renewed in the background; deleting the connection in your dashboard stops it within minutes.
- **Hosted, API key:** your key travels over HTTPS to `mcp.renidly.com`, which uses it to call the Renidly API on your behalf. Each request gets its own server instance; keys are not stored, and request headers are not logged.
- **Local:** the key is read from `RENIDLY_API_KEY` and sent only to `https://renidly.com`. The server opens no network port; it talks to your MCP client over stdin and stdout.
- No telemetry is collected in either mode.
- Prefer environment variables over pasting the key into config files you commit. If a key is exposed, rotate it; see [API keys](https://renidly.com/docs/api-keys).

## Related

- [Renidly documentation](https://renidly.com/docs)
- [Node SDK](https://renidly.com/docs/sdks/node) · [GitHub](https://github.com/renidly/renidly-node)
- [Python SDK](https://renidly.com/docs/sdks/python) · [GitHub](https://github.com/renidly/renidly-python)
- [Model Context Protocol](https://modelcontextprotocol.io)

## License

MIT
