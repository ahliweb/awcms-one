# Graph Report - .  (2026-12-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3987 nodes · 9553 edges · 158 communities (144 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.6)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ea4461af`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- News feed, rubric and pagination
- Release images and translation stamp tooling
- Dependency freshness report tooling
- CMS seed CLI
- Booking contract and account reservations
- Marketing data client
- Storefront dev stub server (awcms API)
- Template init planner
- Site identity composition
- Storefront: Masuk
- L1 runner: ecosystem detection, linters and gate
- Storefront: shop client and region select
- Storefront: Akun klien
- Release & changeset tooling
- Storefront: accessibility preferences panel
- Storefront: AWCMS API client
- Gate report formatter
- Storefront: news and video article pages
- Site build-profile config
- Storefront: customer account session
- L1 tool installer and signature verification
- Push enrolment and sign-out flow
- L1 Bandit and PHPStan pinned install
- Storefront: news and profile navigation
- Storefront build-id and stub lifecycle
- Repo: Scripts
- Shared profile-route test harness
- Knowledge-graph gate (audit:graf)
- Storefront: shopping cart contract and client
- Share-row (bagikan) tests
- Customer session & wishlist sync
- Blog & ad-placement fetch helpers
- Local CI: process execution and per-leg runners
- Storefront: Akun privasi
- Seed-profile validation tests
- Dev server routing & Daerah panel
- Checkout region & courier lookups
- Commerce catalog wire types
- Storefront package.json manifest
- Local CI: orchestration, fork and commit statuses
- OpenGrep download and signature verification
- Storefront: Booking pesan
- Security leg: SAST baselines and report parsing
- Storefront: order page renderer
- Static page & portable text rendering
- Storefront: Akun notifikasi
- Storefront customer push
- Tooling: Lib storefront consumer contract
- Security leg: L1 layer glue and redaction
- Storefront: social meta and section pages
- Storefront: server redirect rules
- E2E accessibility and responsive specs
- Root tests: temp-tree cleanup and the document audit gate
- Storefront: affiliate account and price formatting
- Storefront: regions and institutions directory
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Gate: Bun-only runtime entrypoints
- L1 dated OSV database snapshot
- CMS API fetch client
- Single-flight guard and account messages
- Root tests: Fixture skema
- Tooling: Knowledge graph combine
- Local CI: watcher state and locking
- E2E global setup
- First-party analytics beacon
- Booking e2e helpers
- Sitemap XML rendering
- Obsidian export tool
- Storefront: search listing client
- Reading-preferences CSS invariants test
- Ad popup widget
- E2E ports and global setup entry
- Consumer contract: the root gate's own tests
- Astro profile route injection
- Read-aloud (dengar) player
- Storefront: booking search
- Storefront: affiliate contract and capture
- Legacy importer tests
- Bun-only scan helpers
- L1 dated remediation exceptions
- Account address book
- Storefront: product listing script
- Storefront: newsletter form tests
- Production compose tests
- Gates: Data pribadi config
- Gate: Bun-only deployment manifests
- Storefront: theme and web manifest
- Storefront: AWCMS origin configuration guard
- Gates: Audit data pribadi
- MySQL dump reader
- Storefront: Awcms analitik
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- Local CI: leg definitions and derived product
- Deploy scenario test harness
- Repo: Package
- Storefront: CSP media origins artifact
- Product detail variant pricing
- Storefront: build smoke tests for contact and logo fallbacks
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Customer push device and status contract
- Consumer contract: schema reference collection
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Subtree-write guard tests
- Toolchain: Bun version pin
- Consumer contract: fixture build and slice compare
- Product JSON-LD and catalog
- Storefront: push notifications for workers
- PWA web manifest
- Gates: Data pribadi
- Single-flight contract test
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- Dependency audit dated exceptions
- Storefront: push stub for builds
- Contract import-direction test
- Bun-only scan: Dockerfile stages
- Storefront: push consent marker and config
- Storefront: Booking build smoke tests
- Bun-only scan: compose files
- Social-meta build-smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Storefront consumer contract slices
- Consumer contract: bundle and fixture paths
- Promo popup script
- Sidebar build smoke tests
- Root dependency overrides
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Build id writer script
- Storefront: Bagikan build smoke tests
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Storefront: video facade
- Storefront: Daftar ketuk ganda tests
- Offsite backup copy script
- Repo: Repository
- Workspace member globs
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 82 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 54 edges
4. `bacaSesi()` - 51 edges
5. `scripts` - 47 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 32 edges

## Surprising Connections (you probably didn't know these)
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/bagikan-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/dengar-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (158 total, 14 thin omitted)

### Community 0 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (82): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+74 more)

### Community 1 - "Release images and translation stamp tooling"
Cohesion: 0.06
Nodes (78): ADR-0020, DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage() (+70 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (73): labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), catatanPembayaran(), dariSen() (+65 more)

### Community 5 - "Marketing data client"
Cohesion: 0.05
Nodes (57): getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+49 more)

### Community 6 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (67): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+59 more)

### Community 7 - "Template init planner"
Cohesion: 0.06
Nodes (57): ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+49 more)

### Community 8 - "Site identity composition"
Cohesion: 0.07
Nodes (37): socialIcons, tokoAktif, [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE (+29 more)

### Community 9 - "Storefront: Masuk"
Cohesion: 0.06
Nodes (61): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, UlasanAkun, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci() (+53 more)

### Community 10 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.07
Nodes (69): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+61 more)

### Community 11 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (58): KetersediaanMenginap, KuotaBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun (+50 more)

### Community 12 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (61): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+53 more)

### Community 13 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (56): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+48 more)

### Community 14 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (46): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+38 more)

### Community 15 - "Storefront: AWCMS API client"
Cohesion: 0.05
Nodes (44): AwcmsApiError, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin(), isExpectedRefusal() (+36 more)

### Community 16 - "Gate report formatter"
Cohesion: 0.06
Nodes (52): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+44 more)

### Community 17 - "Storefront: news and video article pages"
Cohesion: 0.06
Nodes (45): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, BeritaFeedItem, escapeCdata(), escapeXml() (+37 more)

### Community 18 - "Site build-profile config"
Cohesion: 0.06
Nodes (42): run, { values }, CSP_NEEDS, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), FeedEntry (+34 more)

### Community 19 - "Storefront: customer account session"
Cohesion: 0.09
Nodes (47): keluar(), Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun (+39 more)

### Community 20 - "L1 tool installer and signature verification"
Cohesion: 0.07
Nodes (50): Biner, argValue(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, main(), NAMA_BINER, OpsiPasang (+42 more)

### Community 21 - "Push enrolment and sign-out flow"
Cohesion: 0.07
Nodes (36): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), DepsPush, HasilAktifkan, HasilKeluar (+28 more)

### Community 22 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.09
Nodes (47): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+39 more)

### Community 23 - "Storefront: news and profile navigation"
Cohesion: 0.09
Nodes (38): rubrikColumn, year, daerahActive, getAllInstitutions(), RawInstitution, listStaticPages(), flattenRubrikTree(), getRubrikTree() (+30 more)

### Community 24 - "Storefront build-id and stub lifecycle"
Cohesion: 0.07
Nodes (22): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+14 more)

### Community 25 - "Repo: Scripts"
Cohesion: 0.04
Nodes (47): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:rilis, audit:translation, build, check (+39 more)

### Community 26 - "Shared profile-route test harness"
Cohesion: 0.10
Nodes (34): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, activeRouteKeys() (+26 more)

### Community 27 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 28 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (36): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+28 more)

### Community 29 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 30 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 31 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (29): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+21 more)

### Community 32 - "Local CI: process execution and per-leg runners"
Cohesion: 0.17
Nodes (31): alive(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups, run(), RunOptions (+23 more)

### Community 33 - "Storefront: Akun privasi"
Cohesion: 0.10
Nodes (26): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+18 more)

### Community 34 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 35 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (31): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+23 more)

### Community 36 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 37 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 38 - "Storefront package.json manifest"
Cohesion: 0.06
Nodes (34): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, devDependencies, @astrojs/check, @axe-core/playwright (+26 more)

### Community 39 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.15
Nodes (26): ADR-0021, gitRunOrThrow(), main(), parseArgs(), main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo() (+18 more)

### Community 40 - "OpenGrep download and signature verification"
Cohesion: 0.11
Nodes (29): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, ADR-0062, serveSignatureFile(), sha256Text() (+21 more)

### Community 41 - "Storefront: Booking pesan"
Cohesion: 0.16
Nodes (33): buatHoldAktif(), formatTanggalPendek(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), ambilKuotaBooking(), backToSearchHref() (+25 more)

### Community 42 - "Security leg: SAST baselines and report parsing"
Cohesion: 0.14
Nodes (28): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+20 more)

### Community 43 - "Storefront: order page renderer"
Cohesion: 0.11
Nodes (27): AkunPesananHalaman, ambilPesananAkunByKode(), createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, PESANAN_PHONE_KEY (+19 more)

### Community 44 - "Static page & portable text rendering"
Cohesion: 0.13
Nodes (28): ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), escapeHtml(), formatDurationSeconds(), formatMediaCredit(), GalleryItemLike (+20 more)

### Community 45 - "Storefront: Akun notifikasi"
Cohesion: 0.17
Nodes (28): ambilPemberitahuan(), buatPortPenanda(), buatPortPeramban(), pushDidukungPeramban(), deteksiPlatform(), perangkatIni(), tujuanDitawarkan(), ambilHasil() (+20 more)

### Community 46 - "Storefront customer push"
Cohesion: 0.14
Nodes (27): DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama(), kunciServerKeBytes() (+19 more)

### Community 47 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (28): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), findNegativeCaseProblems() (+20 more)

### Community 48 - "Security leg: L1 layer glue and redaction"
Cohesion: 0.13
Nodes (23): redactLine(), redactText(), ADR-0062, fakeBearerValue, fakeDsnPassword, fakeGithubToken, adalahLockfile(), describeL1Failure() (+15 more)

### Community 49 - "Storefront: social meta and section pages"
Cohesion: 0.12
Nodes (23): paginate(), PostDetail, articleSocialMeta(), isHttpUrl(), listingSocialMeta(), ogImageMeta(), postSeoText(), rubrikPaginationLinks() (+15 more)

### Community 50 - "Storefront: server redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 51 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 52 - "Root tests: temp-tree cleanup and the document audit gate"
Cohesion: 0.08
Nodes (17): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+9 more)

### Community 53 - "Storefront: affiliate account and price formatting"
Cohesion: 0.13
Nodes (24): AfiliasiKomisiHalaman, comparePrices(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003, appendKomisiRows(), hideSubmitError() (+16 more)

### Community 54 - "Storefront: regions and institutions directory"
Cohesion: 0.12
Nodes (20): buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), buildRegionIndex(), findKaltengProvince(), getProvinces() (+12 more)

### Community 55 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 56 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 57 - "Gate: Bun-only runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 58 - "L1 dated OSV database snapshot"
Cohesion: 0.14
Nodes (17): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+9 more)

### Community 59 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 60 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 61 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 62 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 63 - "Local CI: watcher state and locking"
Cohesion: 0.20
Nodes (18): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ghApiJson(), ciDefinitionHash(), listFilesRecursive() (+10 more)

### Community 64 - "E2E global setup"
Cohesion: 0.15
Nodes (17): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+9 more)

### Community 65 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 66 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 67 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 68 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 69 - "Storefront: search listing client"
Cohesion: 0.18
Nodes (16): preferredScrollBehavior(), filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProdukIndexEntry, emptyState, grid, heading (+8 more)

### Community 70 - "Reading-preferences CSS invariants test"
Cohesion: 0.16
Nodes (14): contrastingForeground(), contrastRatio(), isValidHexColor(), relativeLuminance(), WCAG_AA_TEXT_CONTRAST, GET(), prerender, ATTRIBUTE_SECTION (+6 more)

### Community 71 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 72 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+5 more)

### Community 73 - "Consumer contract: the root gate's own tests"
Cohesion: 0.13
Nodes (17): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), BROWSER_OPERATIONS (+9 more)

### Community 74 - "Astro profile route injection"
Cohesion: 0.20
Nodes (14): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+6 more)

### Community 75 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 76 - "Storefront: booking search"
Cohesion: 0.22
Nodes (17): ADR-0045, buatPathPesan(), labelZonaWaktu(), tanggalLokal(), TawaranBooking, ambilKetersediaanBooking(), applyOffering(), clearError() (+9 more)

### Community 77 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 78 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 79 - "Bun-only scan helpers"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 80 - "L1 dated remediation exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 81 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 82 - "Storefront: product listing script"
Cohesion: 0.17
Nodes (16): ProductSort, ProdukIndexFilter, applyAndRender(), countEl, emptyState, form, grid, isProductSort() (+8 more)

### Community 83 - "Storefront: newsletter form tests"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 84 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 85 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 86 - "Gate: Bun-only deployment manifests"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 87 - "Storefront: theme and web manifest"
Cohesion: 0.18
Nodes (12): SITE_PROFILE, DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors (+4 more)

### Community 88 - "Storefront: AWCMS origin configuration guard"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 89 - "Gates: Audit data pribadi"
Cohesion: 0.14
Nodes (14): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+6 more)

### Community 90 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 91 - "Storefront: Awcms analitik"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 92 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 93 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 94 - "Local CI: leg definitions and derived product"
Cohesion: 0.25
Nodes (12): EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS, LEG_GROUPS, LegDefinition, LegGroup (+4 more)

### Community 95 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 96 - "Repo: Package"
Cohesion: 0.15
Nodes (12): ajv, description, devDependencies, ajv, engines, homepage, license, name (+4 more)

### Community 97 - "Storefront: CSP media origins artifact"
Cohesion: 0.24
Nodes (10): buildCsp(), CSP, sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002 (+2 more)

### Community 98 - "Product detail variant pricing"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 99 - "Storefront: build smoke tests for contact and logo fallbacks"
Cohesion: 0.13
Nodes (9): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH, ARTICLE_WITH_LOGO, canSpawnBun() (+1 more)

### Community 100 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 101 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 102 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 103 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 104 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 105 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 106 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 107 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 108 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 109 - "Toolchain: Bun version pin"
Cohesion: 0.25
Nodes (8): PKG, orchestrate, pkg, VERSION, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 110 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.27
Nodes (11): problemsFor(), tree(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findRequestBodyGaps(), findResolvedPending(), findUndeclaredQueryParams() (+3 more)

### Community 111 - "Product JSON-LD and catalog"
Cohesion: 0.33
Nodes (6): CommerceCategory, CommerceProduct, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 112 - "Storefront: push notifications for workers"
Cohesion: 0.20
Nodes (7): PUSH_PURPOSES, PUSH_TARGET_PATHS, FakeClient, Harness, Listener, Shown, SOURCE

### Community 113 - "PWA web manifest"
Cohesion: 0.33
Nodes (8): buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES, shortNameFor()

### Community 114 - "Gates: Data pribadi"
Cohesion: 0.38
Nodes (9): applyAllowList(), covers(), isFakeNationalId(), isFakePhone(), isPlaceholderDomain(), longestRepeatedRun(), longestSequentialRun(), looksFake() (+1 more)

### Community 115 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 116 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 117 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 118 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 119 - "Dependency audit dated exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 120 - "Storefront: push stub for builds"
Cohesion: 0.33
Nodes (6): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS

### Community 121 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 122 - "Bun-only scan: Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 123 - "Storefront: push consent marker and config"
Cohesion: 0.47
Nodes (4): adaPenanda(), jagaPenandaPush(), PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 124 - "Storefront: Booking build smoke tests"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 125 - "Bun-only scan: compose files"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 126 - "Social-meta build-smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 127 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 128 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 129 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 130 - "Storefront consumer contract slices"
Cohesion: 0.33
Nodes (6): buildFixture(), buildSlice(), collectRefs(), PROSE_KEYS, sortedObject(), stripProse()

### Community 131 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.33
Nodes (5): BUNDLE_PATH, FIXTURE_PATH, serializeFixture(), args, bundle

### Community 132 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 134 - "Root dependency overrides"
Cohesion: 0.40
Nodes (5): overrides, sharp, shell-quote, smol-toml, source-map-js

### Community 135 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 137 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 138 - "Build id writer script"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 139 - "Storefront: Bagikan build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 144 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 148 - "Repo: Repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 149 - "Workspace member globs"
Cohesion: 0.67
Nodes (3): workspaces, apps/*, packages/*

## Knowledge Gaps
- **1040 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1035 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Release images and translation stamp tooling`, `Dependency freshness report tooling`, `Sidebar build smoke tests`, `Template init planner`, `Graph-update tool (knowledge:graph:update)`, `Build id writer script`, `Storefront: Bagikan build smoke tests`, `L1 runner: ecosystem detection, linters and gate`, `Release & changeset tooling`, `Gate report formatter`, `L1 tool installer and signature verification`, `L1 Bandit and PHPStan pinned install`, `Shared profile-route test harness`, `Local CI: process execution and per-leg runners`, `Seed-profile validation tests`, `Local CI: orchestration, fork and commit statuses`, `OpenGrep download and signature verification`, `Security leg: SAST baselines and report parsing`, `Root tests: temp-tree cleanup and the document audit gate`, `Local CI: watcher state and locking`, `E2E ports and global setup entry`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Repo: Package`, `Storefront: build smoke tests for contact and logo fallbacks`, `Subtree-write guard tests`, `Obsidian export tool tests`, `Dependency audit dated exceptions`, `Storefront: Booking build smoke tests`, `Social-meta build-smoke test`?**
  _High betweenness centrality (0.305) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Site identity composition` to `News feed, rubric and pagination`, `Booking contract and account reservations`, `Marketing data client`, `Storefront: Masuk`, `Storefront: order page renderer`, `Storefront: social meta and section pages`, `Site build-profile config`, `Storefront: news and video article pages`, `Storefront: customer account session`, `Storefront: regions and institutions directory`, `Storefront: news and profile navigation`, `Shared profile-route test harness`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1040 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.03901098901098901 - nodes in this community are weakly interconnected._
- **Should `Release images and translation stamp tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.0586997685672207 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._