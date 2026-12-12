# 一口好心情 · 奶茶品鉴馆

## Product and scope
The user delegated design decisions and explicitly requested immediate implementation on 2026-12-03. Build a finished, premium personal drink-rating gallery using the provided Tencent sheet snapshot, not a business storefront. User priorities: striking but refined motion, responsive and silky interactions, all genuine ratings retained. Default public-facing copy is Chinese.

Source: https://docs.qq.com/sheet/DQVVTeVF6UEdPeU5T
Evidence: `sources/tencent-ratings-2026-12-03.json`; 14 worksheets, 50 rated drinks, range 1–5, mean 3.788, five 5-point drinks. 古茗 has no rated drinks. Use worksheet names for brands: 柚小宁, 萃春疯 and 喜茶 have copied/mismatched A1 headers. Preserve these notes; never modify Tencent source. No prices, ingredients, photos, review quotes or rating dates exist in the data; do not invent them. Clearly label illustration as illustration and snapshot as 2026-12-03, not live sync.

## Approach decision
Chosen: buildless HTML/CSS/ES modules plus pinned, locally bundled Motion 14.14.0 (MIT). No framework, server, account system or new runtime package installation is needed for 50 records. Native dialog handles focus/inert/Escape. Native scrolling remains native. Other considered directions: heavy WebGL/3D showcase (unnecessary GPU and maintenance costs); React application (unnecessary framework/build cost for this bounded page). A private Sites publication is planned; keep all source locally.

Primary design reference: UI UX Pro Max design-system workflow and UX checklist:
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/stack/docs/WORKFLOW.md
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/templates/base/quick-reference.md

## Visual system
- Editorial, warm, premium tea atelier. Cream is relevant to the product, not generic SaaS beige.
- Base #FCF8F2, surfaces #FFFFFF / #F2E9DD, ink #302921, secondary #71645A, caramel #A34A27, pale peach #F4D7BC, sage #4D685A. Verify actual text contrast; don't use accent pale fills as text.
- Body system Chinese sans (`Microsoft YaHei`, `PingFang SC`, system-ui); restrained Georgia serif for large Latin accents/numerals. Body 16px+, controls 14px+, secondary metadata 12–13px only.
- Desktop container 1240–1320px; generous 32–64px section spacing; 8px spacing scale. 24px main panel radius, 18px cards, pill filters. Fine warm borders and soft ambient shadows, not glass on every surface.
- Top navigation: custom wordmark, all drinks, perfect-score picks, source document. No emoji icons, unnecessary button arrows, fake social proof or generic dashboard blocks.
- Hero: large Chinese heading such as “每一口，都有偏爱。” on the left; an original sculptural SVG/CSS tea still-life on the right, off-center circular backdrop and small floating rating accents. No brand/product photos fabricated. Visually label “创意插画”.
- Inline editorial stats: 50 drinks, 14 brands, mean 3.79/5. Clear source/snapshot note.
- Gallery: heading, visible search, sort select, complete brand chips with counts, all / perfect-score mode, filter summary, clear-filters action and count. Default sort score descending, source-order stable on ties. Compact expressive cards with brand, exact drink name, numeric score and an open-detail affordance. Use meaningful color variation without inventing product categories/ingredients.
- Detail dialog: brand, original drink name and exact score, meaningful computed score visualization and source link to the right worksheet. Do not manufacture written reviews. “今天喝什么” picks uniformly from current matching entries, disabled for an empty result, opens actual drink details. Include an accessible close button and restored focus.
- Include 古茗 in filters; show a bespoke truthful empty state. Search searches names + brands, trims query; unmatched query has a clear-reset action.
- Responsive layouts for 1440x1000, 1024px, 390x844, 320px. No horizontal page overflow; all controls reachable by keyboard and touch. Sticky nav/filter only if it does not hide focused controls or consume excessive mobile height.

## Motion
- Use Motion from local `dist/vendor/motion.js`; include MIT license. No runtime CDN.
- Hero reveal 600–800ms; light finite floating tea illustration, not an endless costly canvas. Card stagger 30–45ms with capped total delay; enter/exit and sort/filter FLIP movement around 260–420ms. Hover max 3° tilt and small lift only on fine pointer. Buttons press scale 0.98. Details open/close around 220–320ms. Never animate left/top/width continuously.
- Respect `prefers-reduced-motion` at load and when changed: no parallax, tilt, drift, counting or large transforms; use immediate updates or short opacity fades. Provide an explicit motion toggle if continuous decorative motion is used.
- No scroll hijacking or blocking interaction behind animation queues. Rapid filtering, sort changes, random clicks and dialog Escape must remain correct. Animate transforms/opacity, cancel stale transitions, avoid animating 50 cards needlessly offscreen.

## Accessibility and states
Semantic headings/nav/buttons; visible focus; named search and sort controls; aria-pressed filters; results-count live region; decorative SVG aria-hidden. Native dialog gets accessible title, trapped focus and restore. Loading/error state for data fetch, retry on genuine fetch error; no catch-all hiding errors. Disabled random action communicates empty results. Data inserted with textContent, not unsafe HTML.

Photo metadata is optional for browsing ratings. Keep the same image frame while loading, on failure, and for a confirmed missing photo; label these states distinctly. Never disable rating controls while waiting for the image manifest. Late arrivals and retries update the card and any open detail in place, without changing the active filters, stealing focus or replaying the dialog entrance.

## Verification / acceptance
1. Reconcile all 50 records against raw evidence by worksheet id and source row, and all 14 brand counts. All figures computed, no hardcoded fake ratings. Original decimal scores preserved.
2. Tests demonstrate search, each brand, 古茗 empty, five perfect picks, reset, descending/ascending order, tie stability, random filtered selection, dialog close/Escape/focus restore, rapid filter changes and fetch error/retry.
3. Inspect actual screenshots (desktop/mobile/detail/empty). Test keyboard, overflow and reduced motion using installed Chrome + Playwright. Existing Python Playwright is at C:/Python314; Chrome at C:/Program Files/Google/Chrome/Application/chrome.exe. No browser install required.
4. Representative performance sample after warm load: repeated filtering/sorting and dialog toggles. Report measured frame intervals, UI update latency, long tasks and payload, not an unsupported “60fps” guarantee. Fix measured hotspots only.
5. A fresh independent reviewer must return PASS on final source/tests before completion. At most three review rounds. Main agent owns hosting/preview and design documentation; implementer owns application and tests. No source changes after PASS without re-review.

## Reuse research (2026-12-03)
GitHub API was rate-limited; counts and licenses verified from repository HTML, Motion version from npm metadata. Motion: https://github.com/motiondivision/motion — 36,027 stars, MIT, vanilla JS script build, low integration cost, chosen. Anime.js: https://github.com/juliangarnier/anime — 75,451 stars, MIT, viable but no advantage for this scope. GSAP: https://github.com/greensock/GSAP — 31,725 stars, custom license not audited, timeline tooling unnecessary. Exact recent substantive commit/release dates not verified; no claims about them. Motion usage: https://motion.dev/docs/quick-start. Use original inline vector icons with a consistent line-weight, or verify and preserve Lucide ISC license if reusing paths.

## User-requested amendment: real product photography
User subsequently requested every drink use images found online, preferably screenshots directly from official mini-programs, roughly three per drink. This overrides illustrative drink-card/detail art: keep the decorative hero still-life but replace card and detail imagery with verified actual product images. There are 50 products; target ~150 distinct images. Never claim arbitrary online media is an official mini-program screenshot. Official brand and partner sources first, then clearly identified media/user images. No substitute product/brand/flavor and no duplicate/resized/cropped copies counted as different views. Missing evidence must be recorded honestly; a missing-image text state is preferable to a false product image, and remaining gaps must be reported as incomplete.

Assets are stored locally under `dist/assets/drinks/`; each image has provenance in `dist/images.json`: `{entries:[{entryId,images:[{localPath,sourcePage,originalUrl,sourceTitle,sourceKind,matchedProduct,alt,verified,width,height}],missingReason}]}`. `localPath` is relative to dist. Only verified matching images appear. SourceKind is official, official-partner, media or user, not inferred from image style. Preserve original source URLs and attribution, avoid exposing personal order details in screenshots. No account login, orders, payments or location changes required.

Card shows verified cover and image count; detail supports approximately three images with clickable thumbnails, current index and keyboard/touch-friendly navigation, source link for each image, stable aspect ratio and loading/error state. Native CSS/DOM image gallery is sufficient; no new dependency. First image lazy-loaded below fold, detail extras loaded on demand, no layout jumps. Retain all existing filter/focus/reduced-motion functionality, update dialog focus cycling for new controls. Test absent/one/three images, image errors, rapid switching, source attribution and reduced motion. Source/rating data remains unchanged. Independent review is deferred until amended candidate is ready; no prior PASS exists.
