- Keep presell metrics in a pure cohort reducer over persisted events and session activity; verification success is emitted only by the gate success handler (valid coupon), and abandonment requires inactivity expiry so active attempts are never counted as failures.
- Preserve verification-to-offer identity through a short-lived same-origin storage handoff, never URL identifiers; this keeps native new-tab navigation and campaign parameters intact.
- Vantra uses exact provider charge IDs and a service-only transactional outbox, independent of adapters; validate parent-order capabilities before linking offers and disable legacy TikTok purchases to avoid duplicate conversions.
- Wake managed Vantra retry processing on enqueue and pause its schedule after drain; claim deliveries atomically and preserve pending-before-paid ordering so checkout never depends on successful external delivery.
- Outbound server fetches use redirect "manual", never "error": the Worker runtime rejects "error" before sending, which silently stalled Vantra deliveries in production while sandbox tests passed.
- Give Vantra delivery requests a generous timeout because the provider endpoint itself takes seconds to answer; a tight cap aborts every request and silently stalls the whole outbox.
- Journey panel figures in admin-journey-panels count daily visitors (never tabs/sessions) and reuse the real-order Pix set; scroll depth is measured only over visitors who reached the product page because the presell fits one screen.

- Email history keeps one row per paid order (tests get their own) written around the managed send; openings come from a per-send random token used by a pixel and a click redirect that recomputes the private /rastreio link, so no capability is stored and history failures never block sending.
- Admin lists show bought products by the catalog shortName (order-item-summary), never the full marketing title, so a snapshot with several items stays one readable line.
