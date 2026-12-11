/**
 * BLOG — Response Shape (RFC-0089, v6.2.0)
 *
 * Blog and news entries of the site owner.
 *
 * Endpoints:
 *   GET /api/public/user/site/:apiKey/blog?limit=N&offset=N   → LIST (10 fields per item, paginated)
 *   GET /api/public/user/site/:apiKey/blog/slug/:slug         → DETAIL (13 fields)
 *
 * What a public read returns: only entries that are published, due (`publishedAt` is not in the
 * future) and not removed by the platform. Order: pinned first, then newest first.
 * A draft, a scheduled entry and a removed entry are never in a response; the detail of one answers 404.
 *
 * LIST response: `{ message, data: BlogListItem[], meta: { total, limit, offset, hasMore } }`.
 * An owner without entries gets `data: []` and `total: 0`.
 *
 * Never in these shapes: who owns the entry, its moderation record, its status, created/updated
 * timestamps, and Media ids.
 *
 * ─── CONTENT BLOCKS ──────────────────────────────────────────────────────────
 *
 *   { type: 'image',       url, alt }
 *   { type: 'description', html }                       sanitized HTML, written by the owner
 *   { type: 'video',       provider, videoId, start }   DATA ONLY — there is no `html` key
 *
 * A video block never carries markup. The page builds the player itself from `videoId` and `start`,
 * and should load it only after the visitor clicks (no request to the video host before that):
 *
 *   https://www.youtube-nocookie.com/embed/<videoId>?start=<start>&autoplay=1
 *
 * `videoId` matches `BLOG_VIDEO_ID_PATTERN` (letters, digits, "_" and "-" only), so it is safe to
 * place in that address. Never render a video block with `dangerouslySetInnerHTML` / `v-html`.
 *
 * ─── COUNTERS ────────────────────────────────────────────────────────────────
 *
 * `likesCount`, `viewsCount`, `websiteViewsCount` are OPTIONAL on the detail: the server adds them
 * only when a caller asks for engagement (the same switch as portfolio). Buyer-site reads do not
 * ask, so a template must not expect them.
 *
 * ─── REPORT LINK ─────────────────────────────────────────────────────────────
 *
 * `reportUrl` is the address of the report form for this entry on the main site
 * (`<main site>/report/blog/<entryId>`). A template shows it as a plain link ("Report this entry")
 * on the entry page. It is null only when the server has no main-site address configured.
 */
import { z } from 'zod';

export const BLOG_BLOCK_TYPES = ['image', 'description', 'video'] as const;
export type BlogBlockType = (typeof BLOG_BLOCK_TYPES)[number];

export const BLOG_VIDEO_PROVIDERS = ['youtube'] as const;
export type BlogVideoProvider = (typeof BLOG_VIDEO_PROVIDERS)[number];

// Same rule as model-rcv `definitions/blog.js` (kept equal by porto-be's blogWire-parity test).
export const BLOG_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{6,20}$/;

// ============================================
// Content blocks
// ============================================
export const BlogImageBlockSchema = z.object({
    type: z.literal('image'),
    url:  z.string(),
    alt:  z.string().nullable(),
});

export const BlogDescriptionBlockSchema = z.object({
    type: z.literal('description'),
    html: z.string(),
});

export const BlogVideoBlockSchema = z.object({
    type:     z.literal('video'),
    provider: z.enum(BLOG_VIDEO_PROVIDERS),
    videoId:  z.string().regex(BLOG_VIDEO_ID_PATTERN),
    // Whole seconds from the beginning of the video.
    start:    z.number().int().nonnegative(),
});

export const BlogContentBlockSchema = z.discriminatedUnion('type', [
    BlogImageBlockSchema,
    BlogDescriptionBlockSchema,
    BlogVideoBlockSchema,
]);

// ============================================
// LIST item (/blog) — 10 fields, no content
// ============================================
export const BlogListItemSchema = z.object({
    _id:         z.string(),
    title:       z.string(),
    // Unique per site owner; the detail is read by this slug. Kept in its own script
    // (a Japanese title gives a Japanese slug): encode it when building a URL.
    slug:        z.string(),
    // Short summary, at most 500 characters. '' when the owner wrote none.
    excerpt:     z.string(),
    // Address of the cover image, or null.
    cover:       z.string().nullable(),
    // 0 to 5 tags.
    tags:        z.array(z.string()),
    // BCP 47 language tag of the entry ('id', 'en-US'), or null. Use it for the `lang` attribute.
    language:    z.string().nullable(),
    // UTC instant (ISO 8601) the entry went public.
    publishedAt: z.string(),
    // IANA time zone the author wrote in ('Asia/Jakarta'), or null. Optional help for showing the date.
    timezone:    z.string().nullable(),
    pinned:      z.boolean(),
});

export const BlogListSchema = z.array(BlogListItemSchema);

// ============================================
// DETAIL (/blog/slug/:slug) — 13 fields (+ 3 optional counters)
// ============================================
export const BlogItemSchema = z.object({
    _id:         z.string(),
    title:       z.string(),
    slug:        z.string(),
    excerpt:     z.string(),
    cover:       z.string().nullable(),
    content:     z.array(BlogContentBlockSchema),
    tags:        z.array(z.string()),
    language:    z.string().nullable(),
    publishedAt: z.string(),
    timezone:    z.string().nullable(),
    pinned:      z.boolean(),
    // "First published at": an absolute https address, or null. Use it for `rel="canonical"`
    // only if the site decides to; show it as a plain link otherwise.
    originalUrl: z.string().nullable(),
    // Report form for this entry on the main site (see the header). Null without a configured main site.
    reportUrl:   z.string().nullable(),
    // Optional — present only when the caller asked for engagement (see the header).
    likesCount:        z.number().int().nonnegative().optional(),
    viewsCount:        z.number().int().nonnegative().optional(),
    websiteViewsCount: z.number().int().nonnegative().optional(),
});

// ============================================
// LIST envelope
// ============================================
// Pagination: `?limit=N&offset=N`. The server sets the default and the bounds of `limit`
// and echoes the value it used; `hasMore` is `offset + limit < total`.
export const BlogListMetaSchema = z.object({
    total:   z.number().int().nonnegative(),
    limit:   z.number().int().positive(),
    offset:  z.number().int().nonnegative(),
    hasMore: z.boolean(),
});

export const BlogListEnvelopeSchema = z.object({
    message: z.string(),
    data: BlogListSchema,
    meta: BlogListMetaSchema,
});

export type BlogImageBlock = z.infer<typeof BlogImageBlockSchema>;
export type BlogDescriptionBlock = z.infer<typeof BlogDescriptionBlockSchema>;
export type BlogVideoBlock = z.infer<typeof BlogVideoBlockSchema>;
export type BlogContentBlock = z.infer<typeof BlogContentBlockSchema>;
export type BlogListItem = z.infer<typeof BlogListItemSchema>;
export type BlogList = z.infer<typeof BlogListSchema>;
export type BlogItem = z.infer<typeof BlogItemSchema>;
export type BlogListMeta = z.infer<typeof BlogListMetaSchema>;
export type BlogListEnvelope = z.infer<typeof BlogListEnvelopeSchema>;

// ============================================
// Examples
// ============================================
export const BLOG_ITEM_EXAMPLE: BlogItem = {
    _id: '64f1a2b3c4d5e6f7a8b9c0aa',
    title: 'Why I moved our API to Rust',
    slug: 'why-i-moved-our-api-to-rust',
    excerpt: 'A year of notes on what got faster, what got harder, and what I would do differently.',
    cover: 'https://res.cloudinary.com/demo/image/upload/v1/personal/cover-rust.jpg',
    content: [
        { type: 'description', html: '<h2>Where we started</h2><p>The first version was a single Express app.</p>' },
        { type: 'image', url: 'https://res.cloudinary.com/demo/image/upload/v1/personal/latency-chart.jpg', alt: 'Latency before and after' },
        { type: 'video', provider: 'youtube', videoId: 'dQw4w9WgXcQ', start: 90 },
        { type: 'description', html: '<p>Read the full talk notes at <a href="https://example.com/talk" rel="noopener noreferrer nofollow ugc" target="_blank">example.com</a>.</p>' },
    ],
    tags: ['rust', 'backend'],
    language: 'en',
    publishedAt: '2026-12-01T09:00:00.000Z',
    timezone: 'Asia/Jakarta',
    pinned: true,
    originalUrl: 'https://example.com/blog/why-i-moved-our-api-to-rust',
    reportUrl: 'https://rcv.lt/report/blog/64f1a2b3c4d5e6f7a8b9c0aa',
};

export const BLOG_LIST_EXAMPLE: BlogList = [
    {
        _id: '64f1a2b3c4d5e6f7a8b9c0aa',
        title: 'Why I moved our API to Rust',
        slug: 'why-i-moved-our-api-to-rust',
        excerpt: 'A year of notes on what got faster, what got harder, and what I would do differently.',
        cover: 'https://res.cloudinary.com/demo/image/upload/v1/personal/cover-rust.jpg',
        tags: ['rust', 'backend'],
        language: 'en',
        publishedAt: '2026-12-01T09:00:00.000Z',
        timezone: 'Asia/Jakarta',
        pinned: true,
    },
    {
        _id: '64f1a2b3c4d5e6f7a8b9c0ab',
        title: 'Catatan dari konferensi desain',
        slug: 'catatan-dari-konferensi-desain',
        excerpt: '',
        cover: null,
        tags: [],
        language: 'id',
        publishedAt: '2026-11-20T02:30:00.000Z',
        timezone: null,
        pinned: false,
    },
];

export const BLOG_LIST_ENVELOPE_EXAMPLE: BlogListEnvelope = {
    message: 'Success',
    data: BLOG_LIST_EXAMPLE,
    meta: {
        total: 2,
        limit: 12,
        offset: 0,
        hasMore: false,
    },
};
