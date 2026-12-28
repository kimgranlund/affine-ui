# The public chat's server

The token editor on GitHub Pages sends its chat here, because a public page can hold no key. It is a Cloudflare Worker (`worker.mjs`) that adds the key, holds the request to what the page needs, and counts each call before it is made (D253). On your own machine `npm run serve` does this instead (`scripts/model-route.mjs`).

## Set it up, once

Claude Code's `/chat-server` skill walks through these steps and does those that need no secret.

1. On Cloudflare: open Workers & Pages once, and choose the account's workers.dev subdomain if it has none. A first deploy fails without it.
2. On GitHub: Settings, Environments, New environment, named `chat-proxy`. Under "Deployment branches and tags" choose "Selected branches and tags" and add `main`.
3. Add three environment secrets to it:

   | Secret | What |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | a Cloudflare token: Account API tokens, Create Token, "Edit Cloudflare Workers", for this one account |
   | `CLOUDFLARE_ACCOUNT_ID` | the account id on Cloudflare's Workers page |
   | `AFFINE_ANTHROPIC_API_KEY` | a key made for this alone, in a Claude Console workspace of its own with a monthly spend limit |

4. Run the workflow `chat-proxy` from `main` (Actions, chat-proxy, Run workflow). Its log prints the Worker's address, `https://affine-chat-proxy.<subdomain>.workers.dev`.
5. Add the repository variable `AFFINE_CHAT_PROXY` with that address and no path (Settings, Secrets and variables, Actions, Variables).
6. The next release publishes the page with the address, and the chat appears.

To turn the chat off at once, disable the Worker on Cloudflare or delete its key there; the page then says that no model answers. To change a cap, edit `wrangler.toml`, merge, and run the workflow again.

## What it costs

- One message takes one to six calls. A visitor has 40 calls a day and everyone together 200 (`wrangler.toml`), counted by UTC day.
- The worst day, all 200 calls at the full 96 KB in and 8,000 tokens out on Sonnet 5.6, the dearer of the two models ($2 in, $2.50 written to the cache and $10 out per million tokens): about $30 at four bytes a token, and about $65 if every byte were a token. A usual message is far less. On Haiku 5.5 ($0.10 in, $0.125 written to the cache, $0.50 out up to 100,000 tokens in) it is about a twentieth.
- The origin check stops other websites, not scripts, which can send any origin. The caps and the workspace's spend limit are what hold the cost. A script can still use up the day's calls, or Cloudflare's free daily requests, and the chat then rests until midnight UTC.

## Rules

- A page may choose Sonnet 5.6 (the default) or Haiku 5.5. The Worker sets the effort, the answer's length and its first instructions. It refuses any other field, tool or kind of content, so nobody can have it fetch an address, a file or an image.
- With a setting missing or wrong, or no way to count, it calls nothing.
- It stores no address (a keyed hash counts a visitor, cleared within two days) and logs a failure's status alone.
- An origin has no path: every page under the same github.io account passes the check.

Run it here: `npx wrangler@4.176.0 dev` in this folder, with `AFFINE_ANTHROPIC_API_KEY=…` and `ALLOWED_ORIGINS=http://localhost:8080` in `.dev.vars`, which git ignores. It is for a request made by hand with that Origin: the page on this machine uses the route of `npm run serve`.
