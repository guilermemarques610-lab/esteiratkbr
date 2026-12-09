<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Analytics date bounds are shared and end-exclusive to prevent day overlap.

- Scope confirmation-page theme overrides to its wrapper so matching a reference never changes storefront or admin styling.
- Render the /rastreio map with the recovered local SVG visual and bounded react-zoom-pan-pinch controls, retaining lazy loading and shared seven-day progress; resolve city/UF through licensed offline coordinates after capability/payment verification, never substitute unknown destinations or persist simulated events, and use a fixed day-one clock only in the public preview. Local artwork avoids blocked external map tiles without changing checkout or other pages.
- Scope tracking-reference tokens to its wrapper; labeled daily simulations use the original order creation timestamp and capability-protected city only after payment verification, never persist as shipment events; manual lookups display real records and demo timestamps stay fixed across reloads.
- Customer order tracking uses hash-only revocable capabilities in URL fragments, independent provider-confirmation provenance, and admin-authored real shipment events; private pages never mount analytics or cart to prevent token leakage and preserve storefront performance.
- Guard server-bundle import.meta.url before minification because Worker execution may omit it and createRequire otherwise prevents startup.
- Keep the active offer in the shared product catalog and version cart storage when switching products so previous offers cannot enter the new checkout.
- Resolve offers through shared catalog IDs and direct purchase; accepted offers auto-Pix after cart/address hydration with normal validation locks. Map the paid main treadmill order directly to Obrigado without showing upsells; retain existing destinations for offer pages opened directly, while unrelated orders retain the tracking redirect.
- Keep paid-order item snapshots and individual tracking capabilities in tab-scoped checkout history; Obrigado links each paid purchase to /rastreio using URL fragments, never the generic preview or analytics, so accepting another offer does not erase earlier purchases.
- Send the enabled immediate panel model through managed React Email after provider verification, using one stable per-order idempotency key and no legacy queue; derive email-only HMAC capabilities bound to each existing revocable access hash so checkout links remain valid and no raw capability is stored. Admin test sends use a fixed recipient and explicit test-only data with a public tracking link, never buyer records. Sender-name overrides are per-send so panel changes do not rebrand unrelated templates.
- Keep reference products in a typed catalog consumed by storefront, product search IDs, cart normalization and exact Pix SKU validation; legacy cooktop links remain available without appearing in the reference storefront.
- Manufacturer videos may use an explicit embedded-video URL; render manufacturer attribution and hide unavailable product reviews instead of reusing unrelated social proof.
- Keep reference-store review totals separate from product review counts so imported marketplace metrics never imply reviews collected by this storefront.
- Record verification entry and continuation separately from product presence; keep the native storefront link and campaign parameters so opening does not depend on React click code.
- Scope visitor identities to the São Paulo reporting day, with an in-memory fallback for blocked storage; count active sessions by last_seen rather than first-ever creation.
- Keep existing first-party admin analytics as the authoritative journey/payment ledger; collect browser actions through bounded server handlers, dedupe by visit/event/path, classify bots/previews before counting, and record payment transitions atomically with database triggers. Separate daily visitor identity from inactivity-bounded tab sessions, use São Paulo server date windows, and paginate admin reads without silent caps; SDK events are complementary, never payment authority.
- Reuse StoreLogo for visual store branding across storefront, products, checkout, verification and admin; derive the favicon from the same uploaded asset so the shop has one consistent identity.
- Reuse OfficialTags for product badges in storefront and product details so both display the same reference artwork.
- Share storefront and product links through one browser-only helper with clipboard fallback so unsupported native sharing never becomes a dead control.
- Reconcile cart selection by changes in item IDs, not quantity updates, so deselected items stay excluded from checkout.
- Normalize quantities through one shared helper and validate payment items against canonical catalog values so cart totals never diverge from charged totals.
- Enforce Pix attempts with a database-unique key, reuse saved codes, and hold ambiguous attempts for reconciliation so retries never blindly issue duplicate charges.
- Compare provider paid amounts in cents with recorded totals before confirming payment; notifications must have deadlines and run only after a usable Pix is stored.
- Use compressed derivatives of uploaded branding and poster images for review videos so initial visits do not download full-resolution logos or offscreen videos.
- Give custom sheets dialog semantics with shared focus management so keyboard navigation stays inside the active sheet.
- Count concurrent dialog scroll locks and restore focus without scrolling; gallery slides must be height-capped for short mobile viewports to keep the full product visible.
- Select payment providers through an admin-authorized atomic RPC; reconcile existing orders with their recorded provider even after switching the active platform.
- Connect securely entered FreePay/HideFy secrets to missing account configurations only inside admin-authorized actions; never expose secret values or activate a provider during connection tests.
- Give admin data short query freshness windows, preserving live polling and mutation invalidation, to reuse recent reads during navigation without weakening authorization.
- Require canonical shippingFee at the gateway boundary and pass it to both preflight validation and creation so paid shipping cannot be rejected before the API request.
- Derive product suggestions from the storefront catalog so every suggestion opens a purchasable product with canonical prices and variants.

- CPF/CNPJ is required in checkout and payment-customer checks: Speed Pag's acquirer returned 424 "Erro na adquirente" without a document and succeeded with one; never synthesize or auto-fill a document.
- Checkout navigation must not await tracking, and local shipping options must not simulate network loading.
- Read active payment provider and its credentials in one server-only query; historical orders still resolve their recorded provider independently so switching never breaks reconciliation.
- Keep the payment gateway input typed and normalize customer document aliases at its boundary; credential lookup errors must abort rather than fall back, so each adapter receives only its own validated configuration.
- Fail closed on ambiguous active-provider reads and reject cross-provider credential rows or saved Pix reuse; preserve the shared attempt key so switching cannot duplicate an unresolved charge.
- Never follow payment API redirects with credentials or repeat transaction POSTs; classify response failures with allowlisted categories only, including Kirvus rejection fields, without retaining or logging raw payloads or token-bearing URLs.
- Run noncritical payment notifications with the request lifetime extension when available, awaiting safely otherwise; saved Pix results must not fail because notification delivery failed.
- Expose cart storage readiness and disable purchase actions until hydration so initial rendering cannot present an empty saved cart or an inert purchase button.
- Lazy-load catalog-dependent cart and fallback product views outside verification/admin so those pages do not pay storefront startup costs.
- Bound generated-Pix notification attempts tightly on hosts without lifetime extension so saved codes are not held behind slow notification delivery.
- Persist confirmed checkout addresses in tab-scoped session storage with an in-memory fallback, restoring only after hydration and independently of cart changes to preserve buyer input without long-lived shared-device storage.
- Keep the verification gate at the site root and the public storefront at /loja; old /verificar campaign links redirect to the root preserving search and hash, while Search, Visit and Store links clear product trails, and product Back pops the shared campaign-preserving trail before returning to the menu, so sequential browsing and public shopping both remain available.
- Validate PUBLIC_SITE_URL as https before building payment callback URLs and fall back to the published store; an invalid value makes providers reject the charge. Confirmed provider rejections must let checkout retry with a fresh attempt key.
- Copy actions must fall back to a hidden-textarea execCommand when the async clipboard is blocked, and the copied string must be byte-identical to the code shown on screen so buyers never paste a truncated Pix.
- Keep checkout-to-tracking E2E tests isolated by intercepting every server-function call and external request; use synthetic fixtures and never emit real charges, orders, payment confirmations, analytics or integration events.
- Decode intercepted server-function ids as base64url of "file.ts#name" (falling back to the legacy JSON "export" form) so E2E mocks keep matching after the framework changes its id encoding; an unmatched id silently returns null and fakes a payment failure.
- Keep images placed inside pointer-drag controls non-draggable (draggable={false} plus user-drag: none); a native image drag fires pointercancel and silently kills the drag gesture.
- /acompanhar-pedido uses a service-only normalized-email lookup of provider-verified paid orders, issues revocable per-order HMAC capabilities, rate-limits by keyed email/IP hashes, and never depends on browser storage or returns customer/payment records.
- Variations may carry a `group` (e.g. kit size): the option sheet shows groups first and only that group's variations, while cart/checkout ids stay the flat variation index so pricing and validation need no dependent-option logic. Keep title + variation name within the 120-char order title so kit and colours survive in order snapshots.
- A description line written as `![alt](url)` renders as an image between text blocks; it stays plain text so the store editor round-trips it.
- Kits whose variations carry `units` show one colour selector per unit and resolve the picks to the flat variation with the same colour composition (unit-selection.ts); changing kit clears the picks and purchase stays disabled until every unit has a colour, so stale or partial choices never reach the cart.
