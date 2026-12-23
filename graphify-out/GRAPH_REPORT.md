# Graph Report - .  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4448 nodes · 10667 edges · 183 communities (166 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `589c14ce`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Template init: CLI and colour
- Storefront dev stub server (awcms API)
- Booking contract and account reservations
- L1 runner: ecosystem detection, linters and gate
- Storefront: Akun klien
- Storefront: customer account session
- Release & changeset tooling
- Site build-profile config
- Product and News Pages with Site Settings
- Shared profile-route test harness
- Storefront: shop client and region select
- Repo: Scripts
- Storefront: route registry
- Storefront: marketing catalogue and site profile
- Storefront: news and profile navigation
- Storefront customer push
- Storefront build-id and stub lifecycle
- Storefront: price formatting and affiliate page
- Local CI: step execution and leg runners
- L1 tool installer and signature verification
- Push enrolment and sign-out flow
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Share-row (bagikan) tests
- News Data Client and Partner Institutions
- Storefront: shopping cart contract and client
- Customer session & wishlist sync
- Local CI: SAST rules and lock
- Storefront: Masuk
- Storefront: popular-content analytics
- Media Resolution and Social Meta Tags
- Local CI: disposable worktrees and sweep
- Storefront Requests, Order Refusals and Privacy Contract
- Storefront: Akun notifikasi
- Local CI: process execution, L1 layer and baselines
- Storefront: search listing client
- Checkout region & courier lookups
- Static page & portable text rendering
- Commerce catalog wire types
- Release images and translation stamp tooling
- Dev server routing & Daerah panel
- Single-flight guard and account messages
- Local CI Orchestrator, Statuses and Bun Pin
- Order page rendering and account orders
- Booking order form script
- Storefront: text catalog
- Local CI: orchestration, fork and commit statuses
- Storefront: social meta and section pages
- Translation mirror checks and stamping
- Checkout Script with Region Select and Points
- Obsidian export tool tests
- Gate: document audit
- Local CI: L1 security layer
- DNS manifest: CLI tests and fakes
- Storefront: build locale configuration
- Seed-profile validation tests
- Redirect rule parser
- Release publishing and notes
- Local CI: OpenGrep runner
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Gates: Audit data pribadi
- Storefront theme and brand tokens
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- E2E global setup
- Storefront test servers and stub lifecycle
- Booking e2e helpers
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- L1 dated OSV database snapshot
- Storefront: accessibility preferences panel
- Storefront media resolution and page loading
- Storefront: theme tokens and colours
- First-party analytics beacon
- Gate: agent-instruction audit
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- News rubric pages and profile navigation
- Sitemap XML rendering
- Obsidian export tool
- DNS manifest: plan diff
- E2E accessibility and responsive specs
- Ad popup widget
- Local CI: leg definitions and derived product
- Astro profile route injection
- Storefront tsconfig compiler options
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Blog & ad-placement fetch helpers
- Production compose tests
- Legacy importer tests
- Bun-only scanners
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- E2E ports and global setup entry
- PWA web manifest
- Account address book
- Newsletter form tests
- Deploy preflight checks
- Scanner Signature Verification Tests
- Storefront: CMS origin and analytics script
- Gates: Data pribadi config
- Storefront tests: commerce isolation of berita and landing
- Personal-data audit configuration
- Repo: Package
- Bun-only deployment manifest tests
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Accessibility Panel Browser Tests
- Release backlog audit
- Personal Data Audit Tests
- BPS table row fixtures
- Reading Preferences Storage
- Deploy scenario test harness
- Storefront package.json manifest
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Product Detail Script
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- Early Accessibility Script Tests
- Product structured data
- kontrak package manifest
- Subtree-write guard tests
- CSP media origins
- Push browser port permissions and subscription
- Storefront: accessibility CSS tests
- Storefront: product index filter
- Single-flight contract test
- Storefront Contract Browser-Call Scan
- Storefront Contract Checks
- Google Analytics Settings and CSP
- Push-only service worker click handling
- No-prerender guard tests
- Root dependency overrides
- Bun-only Dockerfile stage checks
- Knowledge graph audit tests
- Contract import-direction test
- Storefront Contract Command
- Applying Reading Preferences
- Booking build smoke test
- Social meta build smoke test
- Bun Runtime Smoke Test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Early Accessibility Script and ADR-0057
- Google Analytics Start Script
- Promo popup script
- Compose Bun-only violations
- Missing contact fallback test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Storefront build id writer
- Reduced Motion Preference
- Read-aloud build test
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Registration Double-Tap Browser Test
- Global Fonts CSS Test
- Offsite backup copy script
- Formal-document manifest
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 86 edges
2. `ROUTES` - 63 edges
3. `scripts` - 55 edges
4. `kirimPermintaan()` - 55 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 37 edges

## Surprising Connections (you probably didn't know these)
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/dengar-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/meta-sosial-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (183 total, 17 thin omitted)

### Community 0 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (66): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+58 more)

### Community 1 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 2 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 3 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 4 - "Template init: CLI and colour"
Cohesion: 0.06
Nodes (60): ADR-0018, ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), ALLOW_LIST_PATH, pruneAllowList(), applyPlan() (+52 more)

### Community 5 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (69): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+61 more)

### Community 6 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (72): labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan(), catatanPembayaran() (+64 more)

### Community 7 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 8 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (63): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+55 more)

### Community 9 - "Storefront: customer account session"
Cohesion: 0.06
Nodes (54): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+46 more)

### Community 10 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (56): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+48 more)

### Community 11 - "Site build-profile config"
Cohesion: 0.06
Nodes (46): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+38 more)

### Community 12 - "Product and News Pages with Site Settings"
Cohesion: 0.06
Nodes (38): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, BeritaFeedItem, escapeCdata(), escapeXml() (+30 more)

### Community 13 - "Shared profile-route test harness"
Cohesion: 0.09
Nodes (39): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+31 more)

### Community 14 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (51): formatTanggalPendek(), KetersediaanMenginap, KuotaBooking, labelZonaWaktu(), nomorHari(), parseParamCari(), periksaTanggal(), tanggalLokal() (+43 more)

### Community 15 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 16 - "Storefront: route registry"
Cohesion: 0.11
Nodes (23): socialIcons, tokoAktif, SEARCH_SURFACE, ROUTES, DEFAULT_IDENTITY, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD (+15 more)

### Community 17 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (42): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+34 more)

### Community 18 - "Storefront: news and profile navigation"
Cohesion: 0.07
Nodes (42): rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode() (+34 more)

### Community 19 - "Storefront customer push"
Cohesion: 0.07
Nodes (44): PushErrorsCatalog, PUSH_WORKER_SCOPE, DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush (+36 more)

### Community 20 - "Storefront build-id and stub lifecycle"
Cohesion: 0.05
Nodes (25): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+17 more)

### Community 21 - "Storefront: price formatting and affiliate page"
Cohesion: 0.08
Nodes (43): AfiliasiKomisiHalaman, UlasanAkun, formatPrice(), PRICE_FORMATTER, quoteCart(), buildWhatsappAccountMessage(), buildWhatsappCartMessage(), buildWhatsappUrl() (+35 more)

### Community 22 - "Local CI: step execution and leg runners"
Cohesion: 0.13
Nodes (35): CMS, HARNESS_PORTS, alive(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), DEFAULT_KILL_GRACE_MS, describeFailure() (+27 more)

### Community 23 - "L1 tool installer and signature verification"
Cohesion: 0.09
Nodes (45): Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), bacaPin(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+37 more)

### Community 24 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (31): SiteLocale, adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru (+23 more)

### Community 25 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 26 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (41): EkosistemSiap, Konteks, BerkasPin, Pengunduh, PIN_BAWAAN, PinPaketPython, PinPhar, sha256Bytes() (+33 more)

### Community 27 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 28 - "News Data Client and Partner Institutions"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+22 more)

### Community 29 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (29): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+21 more)

### Community 30 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 31 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 32 - "Storefront: Masuk"
Cohesion: 0.10
Nodes (35): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+27 more)

### Community 33 - "Storefront: popular-content analytics"
Cohesion: 0.09
Nodes (23): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+15 more)

### Community 34 - "Media Resolution and Social Meta Tags"
Cohesion: 0.10
Nodes (30): chunk(), fetchMediaPublicOrigin(), getMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem, resetMediaCachesForTests() (+22 more)

### Community 35 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.09
Nodes (31): gitLines(), gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), sweep(), uid, canSpawn() (+23 more)

### Community 36 - "Storefront Requests, Order Refusals and Privacy Contract"
Cohesion: 0.09
Nodes (26): cartOrderedText(), orderRefusalText(), TEXTS, bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan (+18 more)

### Community 37 - "Storefront: Akun notifikasi"
Cohesion: 0.14
Nodes (34): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+26 more)

### Community 38 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.13
Nodes (31): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+23 more)

### Community 39 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 40 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 41 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (33): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+25 more)

### Community 42 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 43 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+23 more)

### Community 44 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (30): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+22 more)

### Community 45 - "Single-flight guard and account messages"
Cohesion: 0.09
Nodes (28): Percakapan, PercakapanHalaman, buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan (+20 more)

### Community 46 - "Local CI Orchestrator, Statuses and Bun Pin"
Cohesion: 0.11
Nodes (26): ADR-0021, PKG, FORMS, orchestrate, pkg, VERSION, main(), parseArgs() (+18 more)

### Community 47 - "Order page rendering and account orders"
Cohesion: 0.11
Nodes (28): AkunPesananHalaman, loadFailureText(), WORDED, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS (+20 more)

### Community 48 - "Booking order form script"
Cohesion: 0.16
Nodes (33): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), pesanGalatBooking(), sidikPermintaan(), teksSisa(), backToSearchHref(), focusHeading() (+25 more)

### Community 49 - "Storefront: text catalog"
Cohesion: 0.11
Nodes (22): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+14 more)

### Community 50 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.14
Nodes (25): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), ghApiJson() (+17 more)

### Community 51 - "Storefront: social meta and section pages"
Cohesion: 0.09
Nodes (26): getPosts(), getRelatedPosts(), ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput (+18 more)

### Community 52 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (25): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+17 more)

### Community 53 - "Checkout Script with Region Select and Points"
Cohesion: 0.14
Nodes (24): PESANAN_PHONE_KEY, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun, keepDigitsAndLeadingPlus() (+16 more)

### Community 54 - "Obsidian export tool tests"
Cohesion: 0.09
Nodes (22): ADR-0042, cleanup, run(), SCRIPT, cleanup, run(), SCRIPT, buildFixture() (+14 more)

### Community 55 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 56 - "Local CI: L1 security layer"
Cohesion: 0.14
Nodes (24): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, adalahLockfile(), describeL1Failure(), describeL1Success() (+16 more)

### Community 57 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 58 - "Storefront: build locale configuration"
Cohesion: 0.11
Nodes (21): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+13 more)

### Community 59 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 60 - "Redirect rule parser"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 61 - "Release publishing and notes"
Cohesion: 0.19
Nodes (20): readFileIfPresent(), gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), runCapture(), runCaptureOrThrow(), deriveImageTags() (+12 more)

### Community 62 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (24): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+16 more)

### Community 63 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 64 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 65 - "Gates: Audit data pribadi"
Cohesion: 0.13
Nodes (23): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+15 more)

### Community 66 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 67 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 68 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 69 - "E2E global setup"
Cohesion: 0.14
Nodes (18): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+10 more)

### Community 70 - "Storefront test servers and stub lifecycle"
Cohesion: 0.13
Nodes (13): buildAndServe(), BuildAndServeOptions, BuiltSite, ADR-0007, globalSetup(), pump(), RunningServer, ServerOptions (+5 more)

### Community 71 - "Booking e2e helpers"
Cohesion: 0.12
Nodes (15): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+7 more)

### Community 72 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 73 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 74 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 75 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 76 - "Storefront: accessibility preferences panel"
Cohesion: 0.16
Nodes (19): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, clearStoredPreferences(), OsPreferences, resolveEffectivePreferences(), ScrollDocument (+11 more)

### Community 77 - "Storefront media resolution and page loading"
Cohesion: 0.16
Nodes (17): SITE_PROFILE_ENV, detailCache, fetchStaticPage(), fetchStaticPageList(), getStaticPage(), isExpectedRefusal(), listStaticPages(), resetStaticPagesCacheForTests() (+9 more)

### Community 78 - "Storefront: theme tokens and colours"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 79 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 80 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 81 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 82 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 83 - "News rubric pages and profile navigation"
Cohesion: 0.15
Nodes (18): flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), getPrimaryNav(), getStaticPaths(), canonicalPath (+10 more)

### Community 84 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 85 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 86 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 87 - "E2E accessibility and responsive specs"
Cohesion: 0.15
Nodes (13): isCustomerPushEnabled(), PUSH_SETTINGS_PATH, FAILING_IMPACT, WCAG_TAGS, ACTIVE_PROFILE, firstSlug(), KEY_PAGES, KeyPage (+5 more)

### Community 88 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 89 - "Local CI: leg definitions and derived product"
Cohesion: 0.17
Nodes (14): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+6 more)

### Community 90 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 91 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 92 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 93 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 94 - "Blog & ad-placement fetch helpers"
Cohesion: 0.16
Nodes (13): getLegacyRedirectRows(), getVideo(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET() (+5 more)

### Community 95 - "Production compose tests"
Cohesion: 0.14
Nodes (13): ADR-0019, ADR-0067, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc (+5 more)

### Community 96 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 97 - "Bun-only scanners"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 98 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 99 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 100 - "E2E ports and global setup entry"
Cohesion: 0.17
Nodes (8): api(), register(), Sesi, LOOKUPS, openOrderCancelledElsewhere(), reviewOrder(), PREVIEW_PORT, STUB_PORT

### Community 101 - "PWA web manifest"
Cohesion: 0.18
Nodes (13): run, { values }, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL (+5 more)

### Community 102 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 103 - "Newsletter form tests"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 104 - "Deploy preflight checks"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 105 - "Scanner Signature Verification Tests"
Cohesion: 0.20
Nodes (13): blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji(), sementara (+5 more)

### Community 106 - "Storefront: CMS origin and analytics script"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 107 - "Gates: Data pribadi config"
Cohesion: 0.19
Nodes (13): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+5 more)

### Community 108 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 109 - "Personal-data audit configuration"
Cohesion: 0.12
Nodes (15): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, MOBILE_PHONE_PATTERN (+7 more)

### Community 110 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 111 - "Bun-only deployment manifest tests"
Cohesion: 0.13
Nodes (12): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, pkg, REPO_ROOT (+4 more)

### Community 112 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 113 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 114 - "Accessibility Panel Browser Tests"
Cohesion: 0.17
Nodes (11): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+3 more)

### Community 115 - "Release backlog audit"
Cohesion: 0.14
Nodes (8): dated, oldest, pending, reporter, todayIso, formatReport(), SCRIPT_DIRS, scripts

### Community 116 - "Personal Data Audit Tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 117 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 118 - "Reading Preferences Storage"
Cohesion: 0.18
Nodes (8): ATTRIBUTES, DEFAULT_PREFERENCES, readStoredPreferences(), serializePreferences(), StorageLike, writeStoredPreferences(), ALL_ON, throwingStorage

### Community 119 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 120 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 121 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 122 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 123 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 124 - "Product Detail Script"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 125 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 126 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 127 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 128 - "Early Accessibility Script Tests"
Cohesion: 0.24
Nodes (8): isTextSize(), parsePreferences(), Attributes, fakeRoot(), runEarly(), SOURCE, VALID, viaModule()

### Community 129 - "Product structured data"
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, CommerceProductVariant, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 130 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 131 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 132 - "CSP media origins"
Cohesion: 0.33
Nodes (8): readCspOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002, FIXTURE_DIRS, fixtureDir()

### Community 133 - "Push browser port permissions and subscription"
Cohesion: 0.31
Nodes (3): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban()

### Community 134 - "Storefront: accessibility CSS tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 135 - "Storefront: product index filter"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 136 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 137 - "Storefront Contract Browser-Call Scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 138 - "Storefront Contract Checks"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 139 - "Google Analytics Settings and CSP"
Cohesion: 0.39
Nodes (5): buildCsp(), CSP, sanitizeOrigins(), isValidGaMeasurementId(), readGaMeasurementId()

### Community 140 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 141 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 142 - "Root dependency overrides"
Cohesion: 0.25
Nodes (8): overrides, css-what, domutils, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 143 - "Bun-only Dockerfile stage checks"
Cohesion: 0.46
Nodes (8): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), isPinnedTag(), pinViolations()

### Community 144 - "Knowledge graph audit tests"
Cohesion: 0.29
Nodes (4): cleanup, fixture(), run(), SCRIPT

### Community 145 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 146 - "Storefront Contract Command"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 147 - "Applying Reading Preferences"
Cohesion: 0.47
Nodes (4): applyPreferences(), AttributeTarget, clearAppliedPreferences(), toggleAttribute()

### Community 148 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 149 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 150 - "Bun Runtime Smoke Test"
Cohesion: 0.33
Nodes (5): ADR-0002, GOOD, REPO_ROOT, SCRIPT, smoke()

### Community 151 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 152 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 153 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 156 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 157 - "Compose Bun-only violations"
Cohesion: 0.50
Nodes (5): token(), composeViolations(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 158 - "Missing contact fallback test"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 159 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 161 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 162 - "Storefront build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 164 - "Read-aloud build test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 169 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1143 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1138 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Dependency freshness report tooling`, `Subtree-write guard tests`, `Template init: CLI and colour`, `L1 runner: ecosystem detection, linters and gate`, `Release & changeset tooling`, `Shared profile-route test harness`, `Knowledge graph audit tests`, `Booking build smoke test`, `Social meta build smoke test`, `Bun Runtime Smoke Test`, `L1 tool installer and signature verification`, `Local CI: step execution and leg runners`, `L1 Bandit and PHPStan pinned install`, `Missing contact fallback test`, `Graph-update tool (knowledge:graph:update)`, `Storefront build id writer`, `Local CI: disposable worktrees and sweep`, `Read-aloud build test`, `Local CI: process execution, L1 layer and baselines`, `Release images and translation stamp tooling`, `Local CI Orchestrator, Statuses and Bun Pin`, `Local CI: orchestration, fork and commit statuses`, `Obsidian export tool tests`, `Storefront: build locale configuration`, `Release publishing and notes`, `Local CI: OpenGrep runner`, `Storefront test servers and stub lifecycle`, `Gate: agent-instruction audit`, `Deploy preflight checks`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `Personal Data Audit Tests`, `BPS table row fixtures`, `Deploy scenario test harness`?**
  _High betweenness centrality (0.328) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale configuration` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Storefront: article view, dates and archive`, `Storefront: Masuk`, `Media Resolution and Social Meta Tags`, `Booking contract and account reservations`, `Site build-profile config`, `Product and News Pages with Site Settings`, `Single-flight guard and account messages`, `Shared profile-route test harness`, `Order page rendering and account orders`, `Storefront: marketing catalogue and site profile`, `Storefront: news and profile navigation`, `News rubric pages and profile navigation`, `Storefront: social meta and section pages`, `E2E accessibility and responsive specs`, `News Data Client and Partner Institutions`, `Storefront: shopping cart contract and client`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1143 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.04443309499489275 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._
- **Should `CMS seed CLI` be split into smaller, more focused modules?**
  _Cohesion score 0.05540499849442939 - nodes in this community are weakly interconnected._