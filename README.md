# Barnabas Road Ministries Studio

A separate, neutral nonprofit site editor for Brian Craighead. The former Astro example was replaced; the original template remains in Git history.

- Public: https://barnabasroadministries.org (.com redirects here)
- Editor: https://editor.barnabasroadministries.org
- Repository: https://github.com/brianRcraighead/barnabasroadministries

## Editing and publishing

Sign in as Bcraighead with the initial password supplied separately. Change password is available in the sidebar (new passwords need 12 characters). Click page text to edit, hover a button for its own link/remove controls, and hover a section for section controls. Internal links use a page/section picker; external links accept a URL. The section library and freeform canvas support individual layouts. Save creates a revision; Publish builds that saved snapshot, keeping later draft edits separate. Versions restore prior drafts without replacing the live site until another publication. To delete a page, select it and use Delete page beside the page heading (also available in Page settings). Home is protected. The confirmation reports content links to that page; Undo restores it. Saving and publishing remain separate.

The starter uses ministry copy adapted from the user-supplied "outling beginnings" outline: mission, discipleship, monthly meetings and retreats, five culture essentials, and meeting leaders Brian and Kelly. The shield-and-cross logo was extracted unchanged from that PDF and appears beside the ministry name in the header. Internal planning questions and leadership instructions were omitted. Contact details, meeting dates, payment address, partner claims and stock photos are not invented. Classic appearance comparison keeps current content; the pre-change checkpoint and revision history remain available.

## Architecture and automation

The editor runs on the barnabas-studio Cloudflare Worker. Its own D1 database stores project JSON, revisions, media, users, encrypted settings and deployment metadata. Public visitors receive static Astro HTML and assets from the barnabasroadministries Worker. No visitor JavaScript or database reads are required. Local Node or this computer is not needed for later publication.

The browser sends an authenticated Publish request; the Worker freezes the saved revision and encrypted destination configuration, then dispatches publish-astro.yml on main. The GitHub runner uses BUILD_CALLBACK_SECRET to retrieve that snapshot, builds Astro, deploys static assets and posts status back. The transient build configuration is erased on completion. GitHub stores no drafts or uploaded media in commits. The runner workspace is disposable and is never uploaded as an artifact. Check runs on push/PR; publication runs only on demand. Both use bounded Linux jobs, no scheduled jobs and no Actions caches/artifacts.

## Secure publishing credentials

The initial setup used a short-lived Cloudflare token only on the setup machine. It is not a live Worker secret or a GitHub secret. The Cloudflare publishing token is configured. Ongoing publication also requires the administrator to open **Deployment & API** and supply the GitHub publishing credential below:

1. Cloudflare publishing API token. Configured on November 26, 2026: `Barnabas Studio - public website publishing`, with Individual Workers Editor restricted to the existing `barnabasroadministries` Worker and Workers Metadata Read-Only for account-level subdomain discovery. No scheduled expiry. It has no DNS, billing, D1, or API-token-management grants, and cannot access the editor Worker code. A static deployment with this exact token passed. The value lives only encrypted in D1; revoke or rotate it through the account API Tokens dashboard, then update Deployment & API.
2. GitHub fine-grained token for this repository only with Actions Read and Write and Metadata Read, authorized by its owner. It dispatches the publishing workflow; it does not need code-write permission.

Both tokens can be saved separately. They are encrypted with AES-GCM in D1, keyed from SESSION_SECRET. The API returns configured flags only, never saved token values. Restrict administrator access. Dashboard links contain public account/resource IDs, no authentication tokens.

Persistent secrets: SESSION_SECRET on the studio Worker, and the same BUILD_CALLBACK_SECRET on the studio Worker and repository Actions secrets. Keep SESSION_SECRET stable; rotating it invalidates sessions and requires reentering encrypted publishing settings. Callback-secret rotation must update both services together. Account setup passwords and temporary API tokens must never enter Git, frontend assets, screenshots or logs.

## Development

Node 24: npm ci; npm test; npm run check; npm run build:site.

For local editor: node scripts/configure-local.mjs; npm run db:local; node scripts/provision-accounts.mjs --local; npx wrangler dev --config wrangler.local.jsonc. The generated local password lives only in ignored .env.accounts. The smoke helper rejects non-local targets.

Public deployment: npm run build:site then npm run deploy. Editor deployment: npm run deploy:studio. Remote D1 migrations: npm run db:remote. Use an account-scoped token through environment variables, never command arguments. The public and studio Wrangler configs are intentionally separate. Preserve existing custom domains, .com redirect Worker, and email DNS.

## Cost and privacy

A public repository keeps standard GitHub-hosted runner compute free. This project deliberately uploads no Actions artifacts or caches; public repositories do not make every storage/product free. Keep paid-product budgets at zero if a strict no-overage policy is wanted. Cloudflare usage remains subject to the account plan and its quotas. Credentials and private data belong in the Worker/D1, not repository files. Making this repository private is optional; that changes runner billing and is not a substitute for secret hygiene.

## Recovery and boundaries

Export project JSON and retain D1 backups before destructive work. Revisions and the custom-layout checkpoint support content rollback. Worker deployments support code rollback. Only publish-astro.yml publishes content; ordinary code checks do not deploy the studio. An existing Cloudflare Git integration may separately deploy the public Worker from main, so review that integration before pushing unrelated code. Never reuse Pathway of Hope account IDs, tokens, people, media or production data. This deployment is isolated.

## Ministry themes

Organization & style includes Quiet Way, Rooted, Fellowship and Scripture, with previews of the current draft on desktop and phone. Applying a theme changes only formatting; Save and Publish remain separate. The original blue and other palettes stay available. See [design references and theme behavior](docs/THEMES.md).

## Contextual formatting (November 29, 2026)

Click editable page text to keep the in-place cursor and open Design & formatting. Text, Section, and Site theme tabs expose fonts, heading/paragraph semantics, text color, responsive maximum text size, weight, alignment, line spacing, section background/text colors, site colors and heading/body fonts. Fonts, colors & themes also opens the panel directly. Text changes apply to the whole selected text element, not individual words. Formatting uses system fonts with no external downloads. Reset controls return to the base theme. Save up to ten named custom themes (including the base theme), and apply them to the current draft without replacing content. All changes use the existing Undo, draft, version and explicit publication flow.

Formatting values are bounded and validated by the server/shared renderer. Preview, exports and Astro use the same safe CSS; public pages still include no visitor JavaScript. Base themes remain in Organization & style. Existing freeform canvas positioning/font controls remain available.

## Public deployment guard (November 29, 2026)

Account-owned maintenance tokens work for Workers deployment and D1 but are rejected by the separate Workers Builds management API; Cloudflare documents that API as user-token-only. The maintenance credential remains local and is not copied into live publishing settings. S3 credentials are not needed.

The inherited Cloudflare Git integration is separate from the editor publishing workflow. Generic `npm run build` and the root public Wrangler config now require the authenticated saved-revision job before building/deploying. A bare source push is deliberately blocked before it can replace the published website with starter/QA content. The runner deployment also checks its destination and generated page content hashes against the frozen snapshot. Use `npm run build:site` for local/CI verification; use Publish site for production. Studio deployment continues independently with `wrangler.studio.jsonc`. No DNS, email, database schema or runtime publishing credentials are changed.

The inherited Cloudflare Builds integration can still report a blocked/failed build on source pushes. Disabling that redundant integration requires a user-owned token with Workers Builds Configuration Edit or an authenticated Cloudflare dashboard session. The application Check workflow and saved-revision publish workflow are the authoritative validation/deployment paths; the guard protects live content until the redundant integration is disconnected.

## Pathway feature parity

See [the feature comparison](docs/FEATURE-COMPARISON.md) for the November 29 audit, additions to Barnabas, and suggested changes to Pathway. Barnabas now retains complete photo proportions, supports drag/keyboard item reordering and stable previews, makes partner additions/removals easier, and derives SEO/sharing metadata from its own content. Themes, starter blocks, logo, contacts and deployment identity remain Barnabas-specific. No Pathway content or account configuration is imported.

### Contextual formatting and fonts

Click editable text to open the compact floating toolbar beside it. Font, size, heading level, bold, italic, underline, text color, and alignment apply to that text element. More contains weight, line spacing, and reset. Section and Site theme tabs retain background colors, site fonts, and saved themes. Escape or the close button dismisses the toolbar. Save draft and publish as usual.

The font menu includes 12 self-hosted variable families plus the five existing system fonts. Versioned WOFF2 assets and licenses are in `public/fonts`, with source package metadata and hashes in `SOURCES.json`. The editor declares all families but loads fonts on demand. Static publication and downloaded website ZIPs include only actively selected families and their licenses; saved, unused themes add no public font files. Fonts use immutable caching and require no external font service or public JavaScript. `scripts/prepare-fonts.mjs` refreshes the generated, ignored Astro font assets on each build.

The bundled ministry logo renders inline from its original checked-in JPEG in preview, exported HTML, and Astro pages. This avoids an extra request to the editor domain (which could fail or be blocked on a visitor device). Only the known bundled logo URLs are normalized; custom logos and intentional removal are preserved, and saved project content is unchanged.

### Login bot protection (December 7, 2026)

The editor sign-in form uses a managed Cloudflare Turnstile widget. `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are Worker secrets; only the public site key is returned by `/api/login-config`. Verification checks the returned hostname and `studio-login` action, uses an eight-second timeout, and fails closed before credential checks. Tokens expire and are single-use; failed login attempts reset the widget. Existing sessions, saved content, and authenticated publishing callbacks are unchanged. No widget is injected into the public site. Local development without either key retains password-only login; partial configuration fails closed. Rotate the widget secret through Cloudflare and update the Worker secret together; never commit it.

Both Barnabas zones now require TLS 1.2 and redirect HTTP to HTTPS. Bot Fight Mode (including required JavaScript detections) and AI Labyrinth are enabled at the zone edge. Free Bot Fight Mode cannot use WAF skip exceptions; if legitimate hosted publishing traffic is challenged, investigate events and disable that edge feature explicitly rather than bypassing application authentication. Prior settings are retained locally in ignored `artifacts/security-before-changes.json`. MFA was left unchanged at Thomas's direction. Both domains serve security.txt with `mailto:sales@athsrueas.site`, English as preferred language, and an expiry of December 1, 2027. Renew that file before expiry. The mailbox was confirmed by Thomas as routing to the ERP; this task made no mail DNS changes.

### Publishing with bot protection enabled

Astro and GitHub Actions remain the production publishing path. `STUDIO_URL` identifies media saved by the browser; `STUDIO_BUILD_URL` points the runner at the existing `barnabas-studio.bcraighead70.workers.dev` address of the same Worker. Snapshot/status requests still require the existing callback secret. Selected library images/PDFs are downloaded through that same build address, then copied into public static assets. Neither sign-in authentication nor the public/editor domain bot settings are bypassed or changed. The origin helper accepts only the two existing Barnabas origins and refuses external hosts/credentials. Redirects and failed/oversized downloads fail the build before publication. No new Cloudflare resources or paid plans are needed.

A GitHub run that cannot report failure may leave a stale queued row. Check the matching GitHub run before marking only that deployment failed and clearing its encrypted transient configuration. Never retry by publishing a local QA snapshot or resetting the user's saved draft.

Publishing errors now appear inside the confirmation dialog as an accessible alert, so a blocked/failed request cannot look like an unresponsive button.
