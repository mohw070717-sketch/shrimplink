# ShrimpLink — An Open Agentic Web for Campus Creators

ShrimpLink is a public agentic website built for the **Open Agentic Web Challenge**
(Cognizant × MIT NANDA × Mozilla × AWS). It publishes three specialist agents for
student creators, described as plain JSON next to its pages, and runs them in the
visitor's browser on the visitor's own LLM key.

Author: Hovan.

## The agents

| Agent | Tool | What it does |
| --- | --- | --- |
| `shrimplink_assistant` (front) | `website_get_site_state` + delegation | Routes each request to a specialist |
| `competition_scout` 🔭 | `website_check_competition` | Checks a competition from supplied facts: China exclusion, entry fee against a ¥100 flag, days left, a transparent 0–100 score and verdict, and a registration checklist |
| `deadline_guardian` ⏰ | `website_plan_deadline` | Countdown, status, submit-by date, and a dated five-phase plan |
| `video_workflow_coach` 🎬 | `website_plan_video` | Six-step AI short-video workflow with copy-paste prompts, five-segment timing for 25–45s vertical video, honest failure-vs-success plan |

Every tool is a **read-only calculation**. ShrimpLink never registers anyone,
submits an entry, pays a fee, looks up live rules, generates a video, or stores
anything on a server. The manual forms on the page and the agent tools call the
same `App.page` methods in `script.js`, so both share one set of rules. The page
works fully without an LLM key; the chat needs the visitor's own key, entered in
**⚙ AI model settings** (BYOK, default router Mozilla Otari, default model
`alibaba/qwen3.8-flash`).

## Run it locally

Needs Node.js 22+ and a checkout of the
[agentic-web](https://github.com/cognizant-ai-labs/agentic-web) repository for its
`agentify-website` skill scripts. From this folder:

```shell
# Rebuild the network JSON after editing shrimplink.hocon or agent-manifest.json
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs shrimplink.hocon --manifest agent-manifest.json

# Check the generated files are up to date
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs shrimplink.hocon --manifest agent-manifest.json --check

# Tests
node --test "tests/*.test.mjs"

# Serve (sends the CORS headers other agent sites need)
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

Then open http://127.0.0.1:8080/. On localhost the runtime also keeps saved keys
in a cookie other local pages can read, so use a low-spending-limit key for local
checks, delete the saved setup afterwards, and close the tab.

## File structure

```
index.html                  Page: hero, three agent tabs/forms, assistant mount
styles.css                  Jelly-glass UI + assistant layout variables
script.js                   App.page: the three calculations + manual form wiring
site-actions.js             website_* tool definitions (all effect: "read")
site.js                     Mounts the browser runtime; greeting; no irreversible actions
shrimplink.hocon            Source of truth for the agent network
shrimplink.network.json     Generated network JSON (do not edit by hand)
agent-manifest.json         Discovery manifest: network, front agent, actions
links.json                  Peer links (none: ShrimpLink calls no partner site)
agent-mcp.json              Generated discovery file
.well-known/                Generated nsdeploy discovery files
bridge/                     action-bridge.html + bridge-actions.js share the four
                            read-only tools with any calling site (callerOrigins "*":
                            they return only what the public page computes)
runtime/                    Browser runtime copied unchanged from the
                            agentify-website skill (nsdeploy, Apache-2.0)
tests/shrimplink.test.mjs   Node tests: logic, refusals, registry, bundle consistency
_headers                    CORS/CSP headers for Netlify-style static hosts
```

## Publish on GitHub Pages

1. Create a public repository (for example `shrimplink`) and push this folder's
   contents to the branch GitHub Pages serves (root of `main` works).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a
   branch**, pick that branch and `/ (root)`.
3. The site appears at `https://<username>.github.io/shrimplink/`.
   GitHub Pages serves every file with `Access-Control-Allow-Origin: *`, which is
   what other agent sites need to read `agent-manifest.json`,
   `shrimplink.network.json`, `links.json`, `agent-mcp.json` and the two
   `.well-known` files. Keep the empty `.nojekyll` file at the repository
   root: without it, GitHub Pages' Jekyll build skips dot-folders such as
   `.well-known`. Do not add `X-Frame-Options` or a `frame-ancestors`
   policy: callers load `bridge/action-bridge.html` in a hidden frame.
4. On a host that lets you set headers (Netlify and compatible), the included
   `_headers` file sets the CORS headers above plus a strict CSP for
   `runtime/sandbox-worker.js`. Adjust the paths if the site lives under a subpath.

**Network URL** for other agent sites: the folder that holds
`agent-manifest.json`, then the network name —
`https://<username>.github.io/shrimplink/shrimplink`.
A calling site adds that origin to its `allowed_peers`, the URL to a calling
agent's `tools`, and a `link_labels` entry. Verify any deployment with:

```shell
node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs https://<username>.github.io/shrimplink/shrimplink
```

## Still to do before submitting

- [ ] Publish to GitHub Pages (or another HTTPS static host) and confirm the
      public URL loads and `check_partner.mjs` passes against it.
- [ ] Put the public URL into the Devpost draft's **URL to public site** field.
- [ ] Screenshot the published homepage for the draft's **Screenshot** field.
- [ ] Record the under-2-minute demo video with the creator's own voice
      (not AI-generated), upload it publicly to YouTube, and put the link in
      **Video demo link**. Script: show the three agents, run one tool, open
      `shrimplink.network.json`, and show another agent discovering ShrimpLink.
- [ ] Submit before **2027-01-12 00:00 (Asia/Shanghai)**.

## Limits, honestly

- Static hosting only, with the skill's patched copy of nsdeploy's runtime.
- The chat needs a visitor-supplied LLM key whose provider allows CORS;
  without one, the manual tools still work but the assistant cannot answer.
- The network file, including agent instructions, is public by design.
- ShrimpLink calls no partner site, so it demonstrates being *called* by other
  agents (bridge reads shared with `*`) rather than calling out.
