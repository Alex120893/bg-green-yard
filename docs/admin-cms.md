# Interface and installation update

See [admin-design-pwa.md](./admin-design-pwa.md) for the refreshed interface, editor docks, unsaved-change protection, separate working copies of published documents, PWA installation and optional push prerequisites. The existing CMS and backup/restore documentation below remains relevant.

# Current management interface

The CMS now uses the named RU/BG management forms described in [admin-cms-v2.md](./admin-cms-v2.md). Use that guide for homepage drafts, calculator tariffs, albums, trash, version history, comments, SEO and Google reporting setup. The initial installation and legacy data-format notes below are retained for recovery reference; JSON text editing is no longer exposed in the normal settings interface.

# BG GREEN YARD — admin CMS

## First login

1. Use the connected Supabase **Free** project `bg-green-yard-cms`. The owner has
   executed `supabase/migrations/202612140001_cms.sql` in SQL Editor. It creates
   four CMS tables, six categories, a private media bucket and administrator RLS.
2. In Supabase **Authentication → Users → Add user → Create new user**, use the
   administrator email already present in the private allowlist, choose a NEW
   password yourself (at least 12 characters, letters and numbers), and enable
   **Auto Confirm User**. Do not reuse a password sent in a chat or commit it.
3. Open `/admin` on the website, sign in, then use **Обзор → Импортировать
   существующий контент**. This imports existing gallery photographs/videos,
   posts, services and contacts. Repeating import adds missing records only.
4. Review the imported content. Existing public assets remain in the repository;
   no existing file is overwritten or removed by the importer.

There is no public admin signup. Creating another Supabase Auth user does NOT
make that account an administrator. The private administrator allowlist and
verified Auth email determine access, checked on the server and by database RLS.
The app never trusts a role from browser state or user-editable Auth metadata.

## Everyday use

- Gallery: select one or several JPG/PNG/WebP/AVIF/MP4 files, review previews, then
  upload. Files are drafts initially. Edit titles/descriptions in BG/EN, category,
  publication and homepage selection. New MP4 uploads automatically get a real WebP frame from approximately the first second (midpoint for clips shorter than two seconds), preserving proportions. For existing clips use **Создать обложку из видео** in the media editor; this immediately saves the generated cover. Manual selection of an uploaded photo remains available. Unsupported codecs or cloud access failures do not remove the original video; retry from another supported browser or choose a photo manually. Generated video covers are included in full ZIP backups and can be restored with the original files.
- Originals go directly to private Supabase Storage, never through a Vercel
  Function body. Maximum per file is 50 MiB. The browser generates a WebP
  thumbnail (max 1000px, no crop); the original remains unchanged for lightbox.
  Progress is shown per file. Failed uploads remove their incomplete CMS record.
- Drag cards to reorder; up/down controls work on phones and keyboards. Videos
  with a category participate in that filter. Uncategorised media appear in All.
- Publishing a post/banner/service or video also publishes any explicitly
  selected image assets. Keep confidential images out of published documents.
- Blog: create/edit BG and EN text, cover and extra images, SEO title/description.
  Text is plain paragraphs, not executable HTML. Save unpublished for a draft.
- Services: change visibility/order on homepage and service discovery page.
  Existing cards keep their templates. New services have a page at
  `/{locale}/services/{slug}`. Existing specialist SEO pages keep their templates; the matching service editor controls their lead title/description, selected image and explicit SEO fields. Detailed legacy editorial paragraphs remain in their original templates.
- Inquiries: contact/calculator submissions are stored server-side in addition
  to existing email notifications. Search by customer/contact/service and filter
  or change status. Historical email messages are NOT retrospectively imported.
- Settings: edit the `contacts` document in each language for contact/social
  information in shared contact components. Translation documents accept
  existing dictionary keys, e.g. `gallery.title`, `contact.subtitle`,
  `home.heroTitle`, `nav.home`, `footer.tagline`. Inline editorial text on the
  specialist SEO pages remains in its existing template, not in this dictionary.
- Banners: BG/EN image/text and internal link; publish to show above page content.
  Existing seasonal decoration is preserved. To manage the existing discount popup, add a settings document with slug `advertising` and a texts JSON object containing `enabled` (`"false"` to hide), `title`, `description`, `button`, `href` (internal path). The actual calculator discount remains controlled by its pricing logic; changing advertising text never changes prices.
- Password change requires the current password; all refresh sessions are signed
  out afterwards. Like other JWT systems, already issued access tokens may live
  until expiry. Logout clears this browser's session cookies.

## Publication and availability

Published content is fetched server-side without persistent Next.js caching.
A content edit does not need a Git commit or deployment. Initial installation
and code updates still require a deployment. If Supabase is not configured or
unavailable, bundled content is kept as a public-site availability fallback;
private drafts and inquiries are never used in that fallback.

## Backup and restore — Free tier

**No independent automatic daily backup is configured or promised.** Supabase
Free is subject to its storage/traffic limits and availability policy. No paid
upgrade is performed by the application.

In Settings, download JSON regularly and before major changes. The full ZIP
contains `manifest.json` and the uploaded originals under `media/`. Bundled
original assets are backed up by Git. ZIP is built in browser memory; maximum
150 MiB in this implementation; use a computer. For larger libraries download
JSON plus each original individually. Keep backups off-site and access-controlled:
customer inquiries contain personal information. Generated thumbnails can be
regenerated and are not a substitute for originals.

To restore: keep a current backup, extract your trusted ZIP locally, open
Settings → Restore, select `manifest.json`, then select the extracted `media/`
original files. JSON is fully validated before writing, merges by UUID and does
not delete current data. Cross-table writes are sequential, not a transaction;
if an error interrupts restoration, retry the same trusted manifest. For a new
Supabase project first apply the SQL schema, connect credentials, create the
administrator and deploy once. Restore does not create administrator identities
or overwrite the private allowlist. JSON imports over 2 MB require a database
owner-assisted restore rather than the HTTP interface.

CMS deletion does not physically purge cloud originals: this preserves recovery
options but retained originals continue to use storage. Database post/service
records are hidden, not physically removed. The owner can purge unneeded objects
in Supabase only after taking a backup and checking references.

## Configuration and verification

Required server environment: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (legacy
`SUPABASE_SERVICE_ROLE_KEY` supported). Public URL and publishable key:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Never copy the secret key into client code or screenshots. Session cookies are
HttpOnly, SameSite=Lax and Secure in production. Every admin mutation enforces
same-origin checks. Public file access checks publication or administrator access
before issuing a 60-second signed URL; private drafts are not publicly readable.

Local checks:

```sh
npm ci
node scripts/check-cms-model.mjs
npm run build
npm start -- --port 3103
node scripts/check-admin-access.mjs http://127.0.0.1:3103
```

Authenticated acceptance must be performed by the owner with their account:
login; import; upload photo and MP4; edit and preview draft; confirm draft is not
public in an incognito window; publish; check both gallery and homepage; reorder;
create/edit/hide post and service; change contacts/banner/dictionary text; submit
one real contact and calculator inquiry and update their statuses; export and
restore a test backup; change password and sign back in; log out and verify API
denial. Do not report these as tested from an anonymous login-screen inspection.
