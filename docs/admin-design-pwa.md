# BG GREEN YARD — admin experience update

This update extends the existing Supabase CMS. Authentication, data tables,
public design, prices, inquiry forms and existing Google Analytics tags are
retained. The owner confirmed a fresh off-site backup before implementation.

## Everyday workflow (RU / BG)

- Overview has quick actions for photo/video picker, a new article, prices,
  popup campaign and opening the public site.
- The inquiry graph is generated from the actual saved contact/calculator rows
  supplied by the protected CMS API. Periods: 7/30/90 days, Europe/Sofia calendar.
  The exact daily counts are available in a table; empty data is not fabricated.
  It measures inquiries, **not website visits**. Google reporting was cancelled
  by the owner and remains unconfigured; the existing report section is retained
  and does not invent numbers.
- Larger photo/video cards open an uncropped full-window viewer with arrows,
  close/Escape and native video controls. The context action menu edits,
  publishes/hides or moves the item to recoverable trash. Existing ordering,
  bulk selection, metadata, mobile uploads and automatic video covers remain.
- Configuration editors have a pinned action dock and dirty-state indicator.
  Navigation, switching configuration tabs, closing records and leaving the tab
  warn before discarding unsaved changes. Passwords are not persisted by these
  guards. Content remains in Supabase, never localStorage or offline caches.
- Homepage blocks have visual layout/image thumbnails. Save a private draft and
  use Preview to render the real protected draft in a 390px phone or 1140px
  desktop frame, with BG/EN switching. Smaller screens can scroll horizontally
  **inside the preview frame**, not the navigation. Post/service previews show
  their current editor text/images, with phone/desktop widths; these are content
  previews, not a claim to render every legacy specialist page template.
- Post/service editor docks explicitly save a draft or publish. When editing an
  already published record, Save draft retains its current public body and
  publication. A private working-copy row uses the existing JSONB document
  model; the public source is replaced only on explicit publication. Reopening
  an editor resumes that working copy. Successful publication removes only its
  generated working copy. No new content-table migration is needed for this.
- Configuration save/publication history is visible in the editor; full version
  recovery remains in Control and recovery. No existing rollback UI is removed.
- Ordinary Settings retain owner-facing fields/security. Import, backup/export,
  restore files, provider details and operational setup live under Technical
  maintenance. Do not enter JSON or API secrets into ordinary content fields.

## Install as a PWA

The admin-only manifest is `/admin/manifest.webmanifest`, with existing BG GREEN
YARD artwork rendered as 192/512px PNG icons and a maskable icon. Start URL/scope
are `/admin`. The registration endpoint `/admin/sw.js` is scoped to `/admin`.
No public-site service worker is installed. There is no fetch cache handler or
CacheStorage: private records, passwords, API data and authenticated HTML are not
made available offline. Installation never grants access without a login.

Use the Overview installation control where the browser supplies an installation
event; otherwise it displays honest manual instructions. Browser wording varies:
Chrome/Android menu → Install app/Add to Home screen; Safari/iPhone → Share → Add
to Home Screen. No native app-store release is involved. This is an online CMS;
a loss of internet is not represented as a successful save. Browser support and
physical-device installation must be verified by the owner.

## Optional background push — not active until configured

In-panel polling/alerts remain working independently. Real background Web Push
is implemented but **not claimed as active** until all prerequisites and delivery
are tested. It does not require a paid notification provider in this code, but
normal hosting/storage/network quotas still apply.

1. Apply additive migration
   `supabase/migrations/202612140003_admin_push_subscriptions.sql` in the existing
   Supabase project's SQL Editor. Do not reset or create a new database. It adds
   a private subscription table, own-admin RLS and a service-role-only target RPC.
2. Generate a VAPID key pair on your own computer using the installed web-push
   package CLI (`npx web-push generate-vapid-keys`). Do not post its private key
   in chat, screenshots, Git or the CMS editor.
3. The owner enters these server variables in the Vercel project's protected
   Environment Variables, then deploys once:
   - `ADMIN_PUSH_PUBLIC_KEY`: generated public VAPID key
   - `ADMIN_PUSH_PRIVATE_KEY`: generated private VAPID key
   - `ADMIN_PUSH_SUBJECT`: an owner contact URI such as `mailto:owner@example.com`
     None use a NEXT_PUBLIC prefix. The authenticated status API exposes only the
     public key when setup is available.
4. Sign in on each target device, open Overview, enable notifications and accept
   the browser permission. iPhone/iPad requires an installed Home Screen app on
   a supported system (iOS/iPadOS 16.4+). If permission is blocked, change it in
   that browser's site settings. The UI does not falsely claim subscription.
5. Submit one test inquiry and verify delivery with the app backgrounded, then
   disable subscription and confirm no new delivery. Do not send real customer
   details in a test. A device/OS can delay or suppress notifications, so push is
   not a guaranteed delivery channel; the saved inquiry list remains authoritative.

Only authenticated current administrators can register devices. The server
restricts destinations to known browser-push gateways to prevent arbitrary-URL
SSRF. Delivery rechecks verified users, bans and the private administrator
allowlist, and removes expired subscriptions on HTTP 404/410. Payloads contain no
name/email/phone/message, only the fact of a new inquiry. The worker rechecks the
current admin session before displaying and never trusts an arbitrary target URL;
clicking opens the protected inquiry section. Global signout removes stored
subscriptions for that administrator; an invalid session causes the worker to
unsubscribe. Subscription endpoints/keys are credentials and intentionally not
included in downloadable content backups — re-subscribe restored devices.

The notifier runs in Next.js `after()` only after the inquiry is persisted. An
unconfigured push service or delivery failure does not fail the customer's saved
inquiry. Automatic retries that could duplicate writes/notifications are not
added. Per-run fanout is bounded at 50 devices, with a registration cap of 20 per
administrator. No unrequested provider account or paid tariff is created.

## Verification boundaries

Local checks cover actual inquiry aggregation, unchanged file handling, draft
publication separation, API access/CSRF, push-gateway validation and PostgreSQL
RLS/migration behaviour. Existing calculator checks and public-page regressions
must continue to pass. A mocked PushManager/XHR or SQL engine is not proof of
physical-device push delivery, OS installation, or live authenticated acceptance.
The owner should verify a small draft save/publish, dirty-state cancel, gallery
preview/context menu, homepage phone/desktop preview and version restore with
their private account. Never send the administrator password to the assistant.
