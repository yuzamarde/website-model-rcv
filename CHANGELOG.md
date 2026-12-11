# Changelog

All notable changes to `website-model-rcv` are documented here.

The format is loosely based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html) with one extra rule:
**every release is additive-only** unless explicitly marked MAJOR. See `.github/pull_request_template.md`
for the contract.

## Consumers (why this matters)

- `porto-be` — editor, pushes shape changes via the `porto-be/src/website-model-rcv/` submodule.
- `porto-fe` — reader, submodule.
- `porto-rs` — reader, submodule; parity tests pin to a tagged commit.
- `RCV-website-service` ×4 templates — reader via npm git URL `"github:yuzamarde/website-model-rcv#vX.Y.Z"` (exact tag). Deployed as static Cloudflare Pages bundles for paying buyers. **A removed/renamed/retyped field crashes their shipped sites.**

## Versioning rules

| Bump  | What may change                                              | Consumer action                |
| ----- | ------------------------------------------------------------ | ------------------------------ |
| PATCH | Wording fixes, README, examples (no shape change)            | None — safe to stay on old pin |
| MINOR | New endpoint shape, new optional field, new enum value       | Opt-in: repin to new tag       |
| MAJOR | Removed / renamed / retyped field (avoid; coordinate rollout) | Migration per template         |

## Unreleased

_Nothing yet._

## [6.2.0] — 2026-12-11 — MINOR (additive) — blog entries

New endpoint shapes for the blog and news entries of a site owner. QA-0091 RFC-0089 IMP2. Nothing existing is removed,
renamed or retyped; a consumer that stays on 6.1.0 is not affected.

- **New `src/schemas/blog.ts`** (subpath `website-model-rcv/schemas/blog`):
  - `BlogItemSchema`: the DETAIL of `GET /site/:apiKey/blog/slug/:slug` (13 fields; `likesCount`, `viewsCount` and
    `websiteViewsCount` are optional and sent only when a caller asks for engagement, like portfolio).
  - `BlogListItemSchema`, `BlogListSchema`, `BlogListMetaSchema` (`{ total, limit, offset, hasMore }`),
    `BlogListEnvelopeSchema`: the LIST of `GET /site/:apiKey/blog?limit&offset`.
  - Content blocks `BlogImageBlockSchema` (`{ type, url, alt }`), `BlogDescriptionBlockSchema` (`{ type, html }`) and
    `BlogVideoBlockSchema` (`{ type, provider, videoId, start }`). **A video block is data only: it has no `html` key.**
    The page builds the player from `videoId` and `start`; `videoId` matches `BLOG_VIDEO_ID_PATTERN`.
  - `reportUrl` on the detail: the report form for the entry on the main site.
  - `BLOG_BLOCK_TYPES`, `BLOG_VIDEO_PROVIDERS`, `BLOG_VIDEO_ID_PATTERN`, three `*_EXAMPLE` constants, the inferred types.
  - Never in these shapes: the owner, the moderation record, the status, created/updated timestamps, Media ids.
- **`VisitorBlogWriteSchema`** + `VISITOR_BLOG_WRITE_EXAMPLE` (`src/schemas/visitor.ts`): the write shape of
  `visitorblogs`, the same slim five fields as `VisitorPortfolioWriteSchema` with `blogId`. Mirrors model-rcv
  `definitions/visitorBlog.js`.
- **`SitemapSchema` gains optional `blogs[]`** (`SitemapBlogRefSchema`: `{ id, slug, updatedAt }`), for the entry URLs
  and their `<lastmod>`. `sections`, `portfolioIds` and `portfolios` are unchanged.
- Same values as model-rcv v9.1.0 (`definitions/blog.js`, `schemas/blog/query/responses.js`); porto-be's
  `blogWire-parity` test keeps the two equal, key for key and in order.
- Order: publish this tag, pin it in porto-be and porto-rs, then model-rcv v9.1.0. No server sends these shapes yet:
  the endpoints are built in RFC-0089 IMP3 (porto-be) and IMP4 (porto-rs).
- Consumers: no repin is needed until a template shows blog pages (rcv origin first, RFC-0089 IMP9 and IMP10).
  A template on 5.0.0 or 6.x keeps working: every existing shape is untouched and `blogs` is optional.

## [6.1.0] — 2026-12-08 — MINOR (additive) — three experience contract types

- `EXPERIENCE_CONTRACT_TYPES` (`src/schemas/experience.ts`) gains `Contract`, `Freelance` and `Self-employed`, appended after
  the existing three (order unchanged). `PositionSchema.contract` accepts them. Same values as model-rcv v9.0.0
  (`definitions/experience.js`). QA-0091 RFC-0087 IMP2.
- Why first: a stored new value must be known by the public shape before the dashboard contract lets users save it
  (RFC-0087 risk R8). Publish this tag, pin it in porto-be and porto-rs, then release model-rcv v9.0.0.
- Consumers: templates print `contract` as text; no repin or rebuild is required. The longest new label, `Self-employed`
  (13 characters), is checked in the templates by RFC-0087 IMP6.

## [6.0.0] — 2026-10-31 — **MAJOR (dependency-only, no shape change)** — zod v3 → v4.6.7

**No field, schema, or endpoint change.** The `zod` runtime dependency underneath every
schema in this package moves from `^3.23.0` to `~4.6.7` (DEF-55 §30, GHSA-mrhx-c7xc-m3w5 —
zod < 4.6.6, HIGH, no 3.x patch exists). Classified MAJOR, not because any response shape
changed, but because the dependency itself moved a major version and this package's own
versioning convention (above) keys off breaking-vs-additive for its OWN content; a
consumer that pins by exact npm git tag is unaffected either way (they get a working
compiled `dist/` regardless of which zod built it).

- `package.json`: `"zod": "~4.6.7"` (pinned exact, not `^`).
- `ZodTypeAny` (used in `src/envelope.ts`, `src/__smoke__/examples.ts`) required NO code
  change — confirmed still a valid export in v4.6.7 (an earlier draft of the migration
  plan assumed it was removed; corrected after reading the real v4.6.7 source).
- All 15 schema `*_EXAMPLE` fixtures still validate their own schema (`npm test`); all 13
  export surfaces still resolve (`npm run test:exports`); `tsc` builds clean.
- Pre-publish gate run in full per `porto-be/docs/contracts/WEBSITE_MODEL_RCV_PUBLISH_GATES.md`:
  Group A (this package, above) + Group B (porto-be boundary suite, 31 suites/1316 tests) +
  Group C (porto-rs parity, `cargo test --lib` 371 tests + `cargo test --test parity`
  112 tests) — all green.
- `porto-rs`'s `vendor/website-model-rcv` pointer and the 4 RCV template npm pins are
  **unchanged** (still v5.0.0) — this release is not yet consumed anywhere; each consumer
  repins on its own schedule per the independent-versioning policy in
  `template-architecture.md`.

[6.0.0]: https://github.com/yuzamarde/website-model-rcv/releases/tag/v6.0.0

## [5.0.0] — 2026-10-04 — **BREAKING** — removed `/api/public/user/:username`

### Breaking

- `GET /api/public/user/:username` endpoint **deleted** (porto-be + porto-rs both dropped the
  route). This repo never had a schema or fixture for it — the README documented it, but
  `src/schemas/basicInfo.ts` only ever covered `/api/public/user/site/:apiKey/basic`.

### Rationale

QA-0065 DEF-52: the endpoint returned 16 fields including `email` with **no gate at all** — no
apiKey (`isActive`), no `allowedOrigins` check, unlike every `/site/:apiKey/*` route. Verified
zero consumers before removal: porto-fe (`origin/master` + `origin/dev`) references it only in
comments; all 4 RCV-website-service templates have zero callers in HEAD or in the full git
history of every branch. See `PLAN/qa/QA-0065/records/fix-plans/DEF-52-53.md` (this monorepo's
`porto-be/src/contracts` → `PLAN/`) for the full audit trail and no-consumer evidence.

This is the first real use of the "Truly need to break" row in
[`.claude/rules/additive-only.md`](.claude/rules/additive-only.md) — the removed path had no
Zod schema here (so additive-only's field-level rules never applied to it directly), but the
endpoint-removal rule still requires the major bump + coordinated consumer migration this entry
records.

### Consumer migration

- **porto-be + porto-rs**: route deleted; `GET /api/public/user/<anything that isn't /site/...>`
  now 404s (porto-rs: axum's bare 404, no JSON body — the route never had a dedicated fallback
  handler, unchanged by this removal).
- **porto-fe**: deleted the 2 dead hooks that pointed at the overview/all-usernames siblings of
  this same audit (`useUserOverviewPage`, `useAllUsernames` — those call porto-be's
  `/api/user/*`, a separate contract from this repo, tracked in `model-rcv` v5.0.0 instead).
- **4 RCV templates**: repinned to `v5.0.0` as part of the same release train, even though none
  of them ever called this endpoint — keeping every consumer's pin in sync with the tag that
  removed it, per the additive-only "Truly need to break" migration requirement.

## [4.0.0] — 2026-05-31 — **BREAKING** — Portfolio LIST shape split + pagination

### Breaking

- `/api/public/user/site/:apiKey/portfolio` LIST endpoint now returns a **slim 12-field item shape** (`PortfolioListItemSchema`), down from the previous 24-field full shape.
  - Fields KEPT on LIST: `_id`, `title`, `client`, `description`, `image`, `category`, `skillsStack`, `order`, `status`, `verified`, `video`, `videoThumbnail`.
  - Fields DROPPED from LIST: `url`, `pdf`, `pdfId`, `imageId`, `videoId`, `content[]`, `role`, `startDate`, `endDate`, `sourceUrl`, `visibility`, `createdAt`, `updatedAt`.
  - Detail endpoint `/portfolio/:id` UNCHANGED — still returns full 24-field `PortfolioItemSchema`. Templates needing dropped fields fetch detail on click.
- `PortfolioListEnvelopeSchema` refactored: `usedCategories` moved from top-level into `meta`, and `meta` extended with pagination fields `{ total, limit, offset, hasMore }`.

### Added

- `PortfolioListItemSchema` — slim 12-field item for LIST endpoint.
- `PortfolioListSchema` — `z.array(PortfolioListItemSchema)`.
- `PortfolioListMetaSchema` — pagination meta `{ usedCategories, total, limit, offset, hasMore }`.
- `PORTFOLIO_LIST_EXAMPLE` and `PORTFOLIO_LIST_ENVELOPE_EXAMPLE` constants for fixture seeding.
- LIST endpoint now supports `?limit=N&offset=N` query parameters (limit: 10-50, default 12; offset: ≥0, default 0).

### Rationale

User-driven server-load reduction: dropping `content[]` eliminates the nested `content[].media` `$lookup` aggregation stage (the heaviest cost in Phase 14f), reduces wire payload ~80%, and cuts cold-cache latency ~70%. Pre-production status (0 paying buyers) justifies the BREAKING bump. See `PLAN/swirling-baking-penguin.md` Phase 15.

### Consumer migration

- **porto-be**: `formatPortfolios` repointed to new `formatPortfolioListItem`; `getUserPortfolio` controller drops `pdf` + `content.media` populate; tightens `.select()`; adds Zod pagination params.
- **porto-rs**: `repos/portfolio.rs::list_published_for_user` switched to `$facet` aggregation (items + total + categories in single round-trip); `format_portfolio_list_item` handler emits 12-field shape; `Query<PortfolioListParams>` extracts limit + offset.
- **4 RCV templates**: pin bump from `v3.0.0` → `v4.0.0`. cyandark + stanlay + rcv-origin must remove list-card `url`/`pdf` rendering (or fetch `/portfolio/:id` on click); flefy unchanged. All 4 templates wire Load More button + offset state.

## [2.4.0] — 2026-05-10

First formally-tagged release. All previously published 2.x evolution is collapsed under this entry; the next release will track changes incrementally.

### Added (relative to `2.3.x` working state in git)
- Visitor tracking schemas: `TrackQuerySchema`, `TrackResponseSchema`, `VisitorRecordSchema`, `VisitorPortfolioRecordSchema`, `VISITOR_DEVICE_VALUES`, `TRACK_RESPONSE_EXAMPLE`, `VISITOR_RECORD_EXAMPLE`, `VISITOR_PORTFOLIO_RECORD_EXAMPLE`.
- `./schemas/visitor` subpath in `package.json` `exports` map (the file existed and was re-exported from root since 2.4.0, but the subpath was missing — added in this release-prep PR so `import x from 'website-model-rcv/schemas/visitor'` resolves).
- `npm run test:exports` script + `src/__smoke__/exports.ts` — fails fast on any accidental removal of an `exports` subpath or a named export from the root index. Wired into `npm test` and `prepublishOnly`.

### Process
- Added `.github/pull_request_template.md` enforcing additive-only classification on every PR.
- Established the additive-only contract documented above.
- This is the **baseline tag** that all four RCV-website-service templates and porto-rs initially pin to.

### Endpoint surfaces in v2.4.0 (frozen list)

The following Zod schemas + `*_EXAMPLE` fixtures + named-type exports are present. Consumers can rely on this list as the minimum surface for the v2.x line.

- `apiEnvelope` (root response envelope)
- `BasicInfoSchema`, `BASIC_INFO_EXAMPLE`, `USER_STATUS`, `USER_ROLES`
- `EducationSchema`, `EducationItemSchema`, `EDUCATION_DEGREES`, `EDUCATION_EXAMPLE`
- `CertificationSchema`, `CertificationItemSchema`, `CERTIFICATION_EXAMPLE`
- `ExperienceSchema`, `ExperienceItemSchema`, `PositionSchema`, `EXPERIENCE_CONTRACT_TYPES`, `EXPERIENCE_TYPE_WORK`, `EXPERIENCE_EXAMPLE`
- `SocialAccountSchema`, `SocialAccountItemSchema`, `SocialPlatformSchema`, `SOCIAL_ACCOUNT_EXAMPLE`
- `LanguageSchema`, `LanguageItemSchema`, `LANGUAGE_PROFICIENCY_LEVELS`, `LANGUAGE_CODES`, `LANGUAGE_MAP`, `LANGUAGE_NATIVE_MAP`, `LANGUAGE_EXAMPLE`
- `PortfolioSchema`, `PortfolioItemSchema`, `PortfolioCategorySchema`, `PortfolioImageBlockSchema`, `PortfolioDescriptionBlockSchema`, `PortfolioContentBlockSchema`, `PortfolioListEnvelopeSchema`, `PORTFOLIO_STATUS_VALUES`, `PORTFOLIO_VISIBILITY_VALUES`, `PORTFOLIO_BLOCK_TYPES`, `PORTFOLIO_EXAMPLE`
- `SkillStackSchema`, `SkillStackItemSchema`, `SkillCategorySchema`, `SKILL_PROFICIENCY_VALUES`, `SKILL_STACK_EXAMPLE`
- `MetaSchema`, `META_EXAMPLE`
- `SitemapSchema`, `SITEMAP_SECTIONS`, `SITEMAP_EXAMPLE`
- `TrackQuerySchema`, `TrackResponseSchema`, `VisitorRecordSchema`, `VisitorPortfolioRecordSchema`, `VISITOR_DEVICE_VALUES`, `TRACK_RESPONSE_EXAMPLE`, `VISITOR_RECORD_EXAMPLE`, `VISITOR_PORTFOLIO_RECORD_EXAMPLE`

## [2.0.0] – [2.3.x] — pre-2026-05-10

Pre-formalization history. Recovered from git only; no per-version notes. Refer to commit log:

- `91093df` — feat: update version to 2.4.0 and enhance visitor tracking schemas
- `9a2d2ed` — feat: add Zod schemas and examples for user portfolio API
- `d9c0fa6` — feat: initial source-of-truth contracts for Porto website user API

[2.4.0]: https://github.com/yuzamarde/website-model-rcv/releases/tag/v2.4.0
