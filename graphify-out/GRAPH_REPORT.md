# Graph Report - .  (2026-12-06)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4225 nodes · 10108 edges · 155 communities (143 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `29d032ad`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- News feed, rubric and pagination
- Release images and translation stamp tooling
- Booking contract and account reservations
- L1 tool installer and signature verification
- Dependency freshness report tooling
- Storefront build-id and stub lifecycle
- Storefront: marketing catalogue and site profile
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront dev stub server (awcms API)
- L1 runner: ecosystem detection, linters and gate
- Gate: Bun-only scan and runtime entrypoints
- Template init: CLI and colour
- Storefront: Akun klien
- Storefront: accessibility preferences panel
- Release & changeset tooling
- Storefront: account scripts (affiliate, reviews, orders, cart)
- Site build-profile config
- Storefront: social meta and section pages
- Storefront theme and brand tokens
- Repo: Scripts
- Storefront: customer account session
- Commerce catalog wire types
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Shared profile-route test harness
- Share-row (bagikan) tests
- Blog & ad-placement fetch helpers
- Storefront: news and profile navigation
- Storefront: AWCMS API client
- Customer session & wishlist sync
- Local CI: process execution, L1 layer and baselines
- L1 dated OSV database snapshot
- Storefront: shop client and region select
- Storefront: Akun privasi
- First-party analytics beacon
- Seed-profile validation tests
- Local CI: step execution and leg runners
- Storefront: Masuk
- Storefront: search listing client
- Checkout region & courier lookups
- Dev server routing & Daerah panel
- Static page & portable text rendering
- Push enrolment and sign-out flow
- Local CI: orchestration, fork and commit statuses
- Storefront: rubric pages and profile navigation
- Storefront: order page renderer
- Storefront: booking order script
- Storefront: push stub for builds
- Storefront: checkout, region select and points contract
- Gate: document audit
- DNS manifest: CLI tests and fakes
- Storefront: footer and install-app prompt
- Tooling: Lib storefront consumer contract
- Storefront: shopping cart contract and client
- Storefront: server redirect rules
- Storefront: customer push enrolment flow
- Storefront: Akun notifikasi
- E2E accessibility and responsive specs
- Storefront: Awcms analitik
- Root tests: temp-tree cleanup and the document audit gate
- Legacy seputarborneo importer
- Gates: Audit data pribadi
- Storefront: price formatting and product page
- Local CI: watcher state and locking
- CMS API fetch client
- Single-flight guard and account messages
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Booking e2e helpers
- Gate: agent-instruction audit
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- DNS manifest: Cloudflare provider
- DNS manifest: plan diff
- Astro profile route injection
- Storefront: marketing catalogue and CSP
- Ad popup widget
- Local CI: L1 security layer
- E2E ports and global setup entry
- Storefront customer push
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- PWA web manifest
- Storefront: CSP media origins artifact
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Storefront: legacy news redirects
- Legacy importer tests
- Production compose tests
- Gates: Data pribadi config
- Deploy preflight checks
- Account address book
- Storefront: AWCMS origin configuration guard
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Gate: release audit
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- Local CI: leg definitions and derived product
- Deploy scenario test harness
- Storefront package.json manifest
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Product JSON-LD and catalog
- Product detail variant pricing
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Log redaction helpers
- Subtree-write guard tests
- Consumer contract: fixture build and slice compare
- Graph-update tool (knowledge:graph:update)
- Storefront: product price filter and index
- Single-flight contract test
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- News search page
- Contract import-direction test
- Toolchain: Bun version pin
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Release backlog audit tests
- Storefront consumer contract slices
- Consumer contract: bundle and fixture paths
- Promo popup script
- Root dependency overrides
- Kontrak tsconfig compiler options
- Env-example coverage test
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Toolchain version tests
- Bun runtime image smoke
- Offsite backup copy script
- Formal-document manifest
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 85 edges
2. `ROUTES` - 63 edges
3. `scripts` - 55 edges
4. `kirimPermintaan()` - 54 edges
5. `bacaSesi()` - 51 edges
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
- `run()` --references--> `bun`  [EXTRACTED]
  tools/knowledge-graph-update.mjs → package.json
- `runTemplateInitTests()` --indirect_call--> `profil()`  [INFERRED]
  tests/template-init.test.mjs → apps/storefront/integrations/profil.mjs

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (155 total, 12 thin omitted)

### Community 0 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (81): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+73 more)

### Community 1 - "Release images and translation stamp tooling"
Cohesion: 0.06
Nodes (80): ADR-0020, DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage() (+72 more)

### Community 2 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (91): ADR-0045, labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan() (+83 more)

### Community 3 - "L1 tool installer and signature verification"
Cohesion: 0.05
Nodes (76): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), Biner (+68 more)

### Community 4 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 5 - "Storefront build-id and stub lifecycle"
Cohesion: 0.04
Nodes (45): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+37 more)

### Community 6 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (46): socialIcons, tokoAktif, ROUTES, DEFAULT_IDENTITY, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, FlashSaleProductEntry (+38 more)

### Community 7 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 8 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 9 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (67): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+59 more)

### Community 10 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (72): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+64 more)

### Community 11 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.06
Nodes (62): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+54 more)

### Community 12 - "Template init: CLI and colour"
Cohesion: 0.07
Nodes (56): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults(), BOOLEAN_FLAGS (+48 more)

### Community 13 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (62): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+54 more)

### Community 14 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 15 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (54): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+46 more)

### Community 16 - "Storefront: account scripts (affiliate, reviews, orders, cart)"
Cohesion: 0.07
Nodes (54): AfiliasiKomisiHalaman, Percakapan, PercakapanHalaman, UlasanAkun, formatPrice(), quoteCart(), QuoteLine, buildWhatsappAccountMessage() (+46 more)

### Community 17 - "Site build-profile config"
Cohesion: 0.06
Nodes (43): activeRouteKeys(), CSP_NEEDS, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry (+35 more)

### Community 18 - "Storefront: social meta and section pages"
Cohesion: 0.07
Nodes (44): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteUrl, ResolvedMedia, PostDetail, ADR-0109, BreadcrumbItem (+36 more)

### Community 19 - "Storefront theme and brand tokens"
Cohesion: 0.06
Nodes (41): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, chunk() (+33 more)

### Community 20 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 21 - "Storefront: customer account session"
Cohesion: 0.09
Nodes (42): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+34 more)

### Community 22 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (41): assertNeverProductStatus(), buildCategoryTree(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent (+33 more)

### Community 23 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 24 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.11
Nodes (42): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+34 more)

### Community 25 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (30): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+22 more)

### Community 26 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 27 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+22 more)

### Community 28 - "Storefront: news and profile navigation"
Cohesion: 0.09
Nodes (33): daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode(), listLintasKalimantanProvinces(), listRegions() (+25 more)

### Community 29 - "Storefront: AWCMS API client"
Cohesion: 0.09
Nodes (32): SITE_PROFILE_ENV, chunk(), fetchMediaPublicOrigin(), getMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem (+24 more)

### Community 30 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 31 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.12
Nodes (33): valid, ADR-0060, main(), today(), ADR-0060, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs() (+25 more)

### Community 32 - "L1 dated OSV database snapshot"
Cohesion: 0.08
Nodes (33): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+25 more)

### Community 33 - "Storefront: shop client and region select"
Cohesion: 0.07
Nodes (34): KetersediaanMenginap, KuotaBooking, TawaranBooking, ambilTawaranBooking(), bearerHeader(), CartLineStatus, createOrder(), CreateOrderRequest (+26 more)

### Community 34 - "Storefront: Akun privasi"
Cohesion: 0.09
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 35 - "First-party analytics beacon"
Cohesion: 0.08
Nodes (22): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+14 more)

### Community 36 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 37 - "Local CI: step execution and leg runners"
Cohesion: 0.17
Nodes (29): alive(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups, run(), RunOptions (+21 more)

### Community 38 - "Storefront: Masuk"
Cohesion: 0.11
Nodes (32): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+24 more)

### Community 39 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 40 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 41 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (30): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+22 more)

### Community 42 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 43 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (23): adalah401(), adalah404(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), keluarAman(), keluarLokal(), LanggananInfo, matikanPerangkatIni() (+15 more)

### Community 44 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.15
Nodes (25): ADR-0021, gitRunOrThrow(), main(), parseArgs(), main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo() (+17 more)

### Community 45 - "Storefront: rubric pages and profile navigation"
Cohesion: 0.11
Nodes (28): NavItem, PROFILE_NAV_DYNAMIC, flattenRubrikTree(), getRubrik(), getRubrikTree(), paginate(), toPublicRubrikNode(), getNavUtama() (+20 more)

### Community 46 - "Storefront: order page renderer"
Cohesion: 0.11
Nodes (28): AkunPesananHalaman, ambilPesananAkunByKode(), PESAN_KONFLIK_KUNCI, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS (+20 more)

### Community 47 - "Storefront: booking order script"
Cohesion: 0.17
Nodes (32): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), ambilKuotaBooking(), backToSearchHref(), focusHeading() (+24 more)

### Community 48 - "Storefront: push stub for builds"
Cohesion: 0.08
Nodes (24): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, iosMendukungPush(), kunciSama() (+16 more)

### Community 49 - "Storefront: checkout, region select and points contract"
Cohesion: 0.13
Nodes (26): Alamat, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun, keepDigitsAndLeadingPlus() (+18 more)

### Community 50 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 51 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 52 - "Storefront: footer and install-app prompt"
Cohesion: 0.10
Nodes (18): rubrikColumn, year, [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE (+10 more)

### Community 53 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (28): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), findNegativeCaseProblems() (+20 more)

### Community 54 - "Storefront: shopping cart contract and client"
Cohesion: 0.19
Nodes (22): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+14 more)

### Community 55 - "Storefront: server redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 56 - "Storefront: customer push enrolment flow"
Cohesion: 0.12
Nodes (21): base64Url(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, HasilAktifkan, HasilMatikan, HasilSesiBaru (+13 more)

### Community 57 - "Storefront: Akun notifikasi"
Cohesion: 0.18
Nodes (26): ambilPemberitahuan(), pushDidukungPeramban(), deteksiPlatform(), perangkatIni(), tujuanDitawarkan(), ambilHasil(), bersihkan(), buatCheckbox() (+18 more)

### Community 58 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 59 - "Storefront: Awcms analitik"
Cohesion: 0.14
Nodes (18): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+10 more)

### Community 60 - "Root tests: temp-tree cleanup and the document audit gate"
Cohesion: 0.09
Nodes (15): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+7 more)

### Community 61 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 62 - "Gates: Audit data pribadi"
Cohesion: 0.13
Nodes (23): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+15 more)

### Community 63 - "Storefront: price formatting and product page"
Cohesion: 0.12
Nodes (10): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost, formatDiscountPercent(), PRICE_FORMATTER, ADR-0003 (+2 more)

### Community 64 - "Local CI: watcher state and locking"
Cohesion: 0.19
Nodes (18): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ghApiJson(), ciDefinitionHash(), listFilesRecursive() (+10 more)

### Community 65 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 66 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 67 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 68 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 69 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 70 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 71 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 72 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 73 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 74 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 75 - "DNS manifest: Cloudflare provider"
Cohesion: 0.13
Nodes (12): planAll(), PlannedZone, CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), ZonePlan (+4 more)

### Community 76 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 77 - "Astro profile route injection"
Cohesion: 0.18
Nodes (16): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+8 more)

### Community 78 - "Storefront: marketing catalogue and CSP"
Cohesion: 0.18
Nodes (16): findFlashSaleForProduct(), FlashSale, getActiveFlashSales(), getActivePopup(), getActiveSliders(), getActiveTestimonials(), getPublicVouchers(), isGoogleMapsEmbedUrl() (+8 more)

### Community 79 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 80 - "Local CI: L1 security layer"
Cohesion: 0.22
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 81 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+5 more)

### Community 82 - "Storefront customer push"
Cohesion: 0.20
Nodes (18): DeskripsiTujuan, HasilMuat, isPushPurpose(), isRecord(), KeadaanPush, parseCapability(), parseDevice(), parseDevices() (+10 more)

### Community 83 - "Consumer contract: the root gate's own tests"
Cohesion: 0.13
Nodes (17): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), BROWSER_OPERATIONS (+9 more)

### Community 84 - "DNS manifest: command line"
Cohesion: 0.19
Nodes (17): CliDeps, describeError(), parseArgs(), ParsedArgs, ProviderContext, ProviderFactory, renderZonePlan(), runCli() (+9 more)

### Community 85 - "PWA web manifest"
Cohesion: 0.16
Nodes (14): run, { values }, SITE_PROFILE, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE (+6 more)

### Community 86 - "Storefront: CSP media origins artifact"
Cohesion: 0.18
Nodes (13): buildCsp(), CSP, readCspOrigins(), sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf() (+5 more)

### Community 87 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 88 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 89 - "Storefront: legacy news redirects"
Cohesion: 0.16
Nodes (13): getLegacyRedirectRows(), getVideo(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET() (+5 more)

### Community 90 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 91 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 92 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 93 - "Deploy preflight checks"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 94 - "Account address book"
Cohesion: 0.28
Nodes (15): AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate(), openFormForEdit() (+7 more)

### Community 95 - "Storefront: AWCMS origin configuration guard"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 96 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 97 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 98 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 99 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 100 - "Gate: release audit"
Cohesion: 0.14
Nodes (8): dated, oldest, pending, reporter, todayIso, formatReport(), SCRIPT_DIRS, scripts

### Community 101 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 102 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 103 - "Local CI: leg definitions and derived product"
Cohesion: 0.25
Nodes (12): EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS, LEG_GROUPS, LegDefinition, LegGroup (+4 more)

### Community 104 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 105 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 106 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 107 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 108 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 109 - "Product JSON-LD and catalog"
Cohesion: 0.26
Nodes (8): CommerceCategory, CommerceProduct, CommerceProductVariant, BreadcrumbItem, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 110 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 111 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 112 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 113 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 114 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 115 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 116 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 117 - "Log redaction helpers"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 118 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 119 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.27
Nodes (11): problemsFor(), tree(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findRequestBodyGaps(), findResolvedPending(), findUndeclaredQueryParams() (+3 more)

### Community 120 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.19
Nodes (7): buildId, OUT_PATH, resolveBuildId(), COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 121 - "Storefront: product price filter and index"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 122 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 123 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 124 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 125 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 126 - "News search page"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 127 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 128 - "Toolchain: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 129 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 130 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 131 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 132 - "Release backlog audit tests"
Cohesion: 0.33
Nodes (3): cleanup, run(), SCRIPT

### Community 133 - "Storefront consumer contract slices"
Cohesion: 0.33
Nodes (6): buildFixture(), buildSlice(), collectRefs(), PROSE_KEYS, sortedObject(), stripProse()

### Community 134 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.33
Nodes (5): BUNDLE_PATH, FIXTURE_PATH, serializeFixture(), args, bundle

### Community 135 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 136 - "Root dependency overrides"
Cohesion: 0.40
Nodes (5): overrides, sharp, shell-quote, smol-toml, source-map-js

### Community 137 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 143 - "Toolchain version tests"
Cohesion: 0.50
Nodes (3): orchestrate, pkg, VERSION

### Community 144 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1082 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1077 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Release images and translation stamp tooling`, `L1 tool installer and signature verification`, `Release backlog audit tests`, `Dependency freshness report tooling`, `L1 runner: ecosystem detection, linters and gate`, `Release & changeset tooling`, `L1 Bandit and PHPStan pinned install`, `Shared profile-route test harness`, `Local CI: process execution, L1 layer and baselines`, `Seed-profile validation tests`, `Local CI: step execution and leg runners`, `Local CI: orchestration, fork and commit statuses`, `Root tests: temp-tree cleanup and the document audit gate`, `Local CI: watcher state and locking`, `Gate: agent-instruction audit`, `E2E ports and global setup entry`, `Deploy preflight checks`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Subtree-write guard tests`, `Graph-update tool (knowledge:graph:update)`, `Obsidian export tool tests`?**
  _High betweenness centrality (0.319) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: marketing catalogue and site profile` to `News feed, rubric and pagination`, `Booking contract and account reservations`, `Storefront: Masuk`, `Storefront: rubric pages and profile navigation`, `Storefront: order page renderer`, `Storefront: account scripts (affiliate, reviews, orders, cart)`, `Site build-profile config`, `Storefront: social meta and section pages`, `Storefront: footer and install-app prompt`, `Shared profile-route test harness`, `Storefront: legacy news redirects`, `Blog & ad-placement fetch helpers`, `Storefront: news and profile navigation`, `News search page`, `Storefront: price formatting and product page`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1082 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.03901098901098901 - nodes in this community are weakly interconnected._
- **Should `Release images and translation stamp tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.055134925257231605 - nodes in this community are weakly interconnected._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.05194805194805195 - nodes in this community are weakly interconnected._