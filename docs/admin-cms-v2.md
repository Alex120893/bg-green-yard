# CMS management update (existing installation)

## Prerequisites and preservation

The owner confirmed an off-site backup before this update and applied
`202612140002_cms_management_foundation.sql` in the existing Supabase project.
Do not create a replacement project or reset the database. The SQL is additive,
retains existing publication/content, captures baseline versions once, and adds
admin-only tables. Local PostgreSQL tests exercise both migrations, reruns,
access policies, append-only history and preservation of existing records.

No new administrator identity, password or paid plan is created by this update.
Google and Supabase credentials never belong in the CMS forms or Git.

## Navigation and languages

The existing `/admin` login/session system is retained. On phones, use the
fixed top bar's menu button; the drawer supports Escape, focus trapping and
inactive off-screen navigation. RU/BG switches the navigation and form text;
BG/EN inside content forms refers to the **public website's content**, not the
administration language. A few external provider/error identifiers (e.g. HTTP
codes or Google metric names) remain provider identifiers.

## Existing media and content

- Gallery supports selection, bulk category assignment, album membership and
  recoverable trash. Existing drag order/up/down controls and upload/poster
  workflows are retained. Separate BG/EN ALT fields are used publicly, falling
  back to the existing descriptions for unchanged records.
- In Control and recovery, edit album names, inspect trash, restore records,
  inspect versions and audit changes (with older-record pagination). Configuration restores create a
  draft, not an unexpected publication. Media/document restores return their
  previous version, including visibility; confirm the action before restoring.
- Trash retains database records and cloud originals. Public reads and private
  file redirects exclude trashed content; restoring returns its previous
  publication state. No permanent cloud purge is performed.
- Albums appear as a public gallery filter when at least one active album
  exists. Album membership does not itself publish a private photo or video.
- Versions/audit tables are private. Audit records store field names and inquiry
  status changes, not a second copy of customer messages. The database captures
  future content changes through triggers, including changes made through older editors. Login, logout, password change and export operations additionally emit minimal administrative events; audit delivery failure does not lock the owner out.

## Settings without JSON editing

Settings has named forms for contact information/address, social profiles,
logo/brand colours/seasonal appearance, public BG/EN texts, opening hours and
popup/discount campaigns. Existing banner editors remain available. Existing
content remains the fallback until a configuration is published.

Saving a draft changes only its private draft value. Publish applies it live.
Revision checks prevent an older open window from overwriting a newer saved
configuration: refresh when a conflict is reported. Selecting a private image
in a published setting explicitly publishes that selected image. Do not select
confidential images for public use.

The texts form presents existing BG/EN wording, searchable by text, rather than
technical keys. Inline specialist-page prose is still edited in its existing
post/service editors where supported, not arbitrary HTML or executable code.
Opening hours retain seven days. Contact recipient secrets are not accepted in
browser forms: email delivery still uses the existing server Resend variables.

## Homepage editor

The homepage has named original blocks. Reorder with drag handles or arrows,
show/hide, change heading/lead/button/image where that original template exposes
it, and add text/image/CTA templates. Original markup/copy/video is retained when
fields are empty. Functional original components such as service lists and
calculator remain their existing components; service-specific content is edited
under Services. Background selection changes the outer section background while retaining the original card styling; there is no arbitrary CSS editor. For a component whose internals cannot be edited directly, explicitly supplied introductory text or image is added above it; leaving fields empty adds nothing.

Save draft, then use the public preview button. `?cms-preview=homepage` is honoured
only for a verified administrator; signed-out visitors see published content.
This is a real rendered preview, not a mock image. Publish is a separate action.
Previous configuration versions are available under Control and recovery.

## Calculator

Calculator configuration exposes the existing service labels, tariff variants,
rates, display units, minimums, approximate ranges, subscription factors and
discount settings. It keeps the existing formula/service identifiers and EUR
currency: it is not an arbitrary formula/programming editor. Services that were
quote-after-inspection remain quote-after-inspection even if their reference
rates are edited. There is no automatic conversion from area pricing to a new
unit/formula. New arbitrary calculator service types require a code change.

The same published tariff snapshot is passed into the browser calculator and
server-side inquiry recomputation. Request-supplied totals/tariffs remain
untrusted. No process-global object is mutated. Existing 478 baseline calculator
assertions and isolated custom-tariff tests verify unchanged default results.
A visitor with an already open calculator page must refresh to receive newly
published rates; the server always recalculates from the current snapshot.

Popup campaign dates determine whether the new discount is active. Display-page
restrictions control the popup, not eligibility after a visitor reaches the
calculator. Expired/disabled campaigns produce no additional campaign discount.
Existing discount-code eligibility/minimums are preserved.

## Inquiries

Existing search/status filters remain; filtered CSV export quotes values and
neutralizes spreadsheet formulas. Comments are attached to the signed-in admin
on the server. The panel polls every 60 seconds and announces a new-inquiry
count; email notifications continue using the existing Resend integration.
This is not a mobile push-notification subscription.

## SEO and redirects

SEO page forms support title/description and Open Graph image/title/description.
The existing metadata producers are wrapped so defaults, canonical URLs and
specialist metadata remain unless an explicit override is published. The
preview of fields is informational: Google can rewrite its search result.
Sitemap remains generated from public records and includes new published CMS
services/posts. `/admin` and its APIs remain noindex and protected.
Redirect rules are exact `/bg` or `/en` paths, with local targets only. Loops,
duplicate sources and admin/API sources are rejected. There is no wildcard or
external redirect editor. Test redirects before using permanent redirects:
browsers can cache a 301/308.

## Real Google reports — requires owner setup

No invented statistics are shown. The reports section queries GA4 Data API and
Search Console API from the server, independently reporting errors per report.
GA4's timezone is the property's; Search Console dates use Pacific time and its
finalized data can lag recent dates. Preset date ranges and a custom range are
available. Metric names in the table are the real provider metric headers.

The owner must enable both Google APIs and grant a service account read access
on the relevant GA4 property and Search Console property. Enter these in the
Vercel project's protected Environment Variables, NOT in chat or browser forms:

- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`
- `GA4_PROPERTY_ID` — numeric property ID, NOT the `G-...` measurement ID
- `GSC_SITE_URL` — the exact Search Console property identifier

Deploy once after adding/changing environment credentials. Content changes do
not require further deployments. Until configured, the report says that Google
is not connected. API permission and successful reporting must be verified
with the owner's actual Google resources; no live Google report is claimed in
local fixture tests.

The existing Analytics tag is preserved. New event names are `calculator_use`,
`generate_lead`, `phone_click`, `contact_click`; no names/emails/phone numbers are
sent as event parameters. Events are available only after instrumentation is
published, and consent blockers/ad blockers can prevent event collection.
Historical events cannot be reconstructed retroactively from this update.

## Backups and storage limits

JSON/ZIP now include configurations, albums, membership, comments, versions and
audit alongside existing data. ZIP uses all exported media, including trash,
not just visible gallery rows; generated video covers are retained too.
Restoration validates/merges editable content/configuration/album/comment rows.
Exported immutable version/audit history is archival evidence: the browser
restore does not rewrite those append-only historical tables. Restoring to an
entirely new project, including old audit history, requires the database owner.
The existing browser ZIP memory cap and JSON request limits still apply.

Cloud usage is read from the actual private bucket's object metadata; it is not
an estimate of a Vercel bill. Free upload cap remains 50 MB; this update cannot
raise the provider's free-tier limit. No paid upgrade, larger-file workaround,
independent automatic off-site backup or paid analytics plan is enabled.

## Verification and owner acceptance

Run the migration, model, API-fixture, calculator, anonymous-access and existing
public-page tests. Test fixtures are not proof of a live authenticated session.
The preview browser starts signed out, so the owner must still verify saving a
draft, live preview/publication, trash/restore, version rollback, album membership,
comments/CSV, settings, and custom pricing with their real admin account. Do not
send the password to the assistant. Google reports additionally require the
owner's Google authorization as described above.
