# Graph Report - .  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4439 nodes · 10712 edges · 173 communities (158 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dcb8fdc2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Push enrolment and sign-out flow
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront dev stub server (awcms API)
- Dev server routing & Daerah panel
- Gate: document audit
- Release & changeset tooling
- Storefront: marketing catalogue and site profile
- L1 runner: ecosystem detection, linters and gate
- Storefront: route registry
- Gate: Bun-only scan and runtime entrypoints
- Storefront: accessibility preferences panel
- Storefront: Akun klien
- Storefront: Masuk
- Storefront: text catalog
- Site build-profile config
- Storefront build-id and stub lifecycle
- Repo: Scripts
- First-party analytics beacon
- Shared profile-route test harness
- Storefront: news and profile navigation
- Storefront media resolution and page loading
- Static page & portable text rendering
- Storefront: social meta and section pages
- Storefront customer push
- L1 tool installer and signature verification
- Single-flight guard and account messages
- Stored customer session and its clients
- Knowledge-graph gate (audit:graf)
- Gates: Audit data pribadi
- L1 Bandit and PHPStan pinned install
- Blog & ad-placement fetch helpers
- Booking contract and account reservations
- Share-row (bagikan) tests
- Local CI: SAST rules and lock
- Booking contract and hold states
- Storefront: search listing client
- Commerce catalog wire types
- Translation mirror checks and stamping
- Media Resolution and Social Meta Tags
- Checkout region & courier lookups
- Booking order form script
- Obsidian export tool tests
- Storefront: shop client and region select
- Local CI: step execution and leg runners
- Personal-data audit configuration
- E2E accessibility and responsive specs
- Release images and translation stamp tooling
- Template init: CLI and colour
- DNS manifest: command line
- Bun process helpers of builds and tools
- Order page rendering and account orders
- template:init rewrite plan
- Customer session & wishlist sync
- Seed-profile validation tests
- Storefront: shopping cart contract and client
- DNS manifest: CLI tests and fakes
- DNS manifest: records and parsing
- Local CI: OpenGrep runner
- Checkout Script with Region Select and Points
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Local CI: disposable worktrees and sweep
- Local CI: process execution, L1 layer and baselines
- Order page script and refusals
- CMS API fetch client
- Storefront: theme tokens and colours
- Storefront: customer account session
- Root tests: Fixture skema
- Tooling: Knowledge graph combine
- Local CI Orchestrator, Statuses and Bun Pin
- L1 dated OSV database snapshot
- Booking e2e helpers
- Consumer contract: the root gate's own tests
- Astro profile route injection
- News rubric pages and profile navigation
- Booking search script
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- Local CI: L1 security layer
- Ad popup widget
- Local CI orchestration and statuses
- Storefront tsconfig compiler options
- Local CI: leg definitions and derived product
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Production compose tests
- Legacy importer tests
- Local CI: orchestration, fork and commit statuses
- L1 Scanner Exceptions
- E2E ports and global setup entry
- Account address book
- Storefront: popular-content analytics
- Cart script and WhatsApp fallback
- Release publishing and notes
- Scanner Signature Verification Tests
- DNS manifest: plan diff
- Storefront: price formatting and affiliate page
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Push configuration and enrolment guard
- BPS table row fixtures
- Deploy scenario test harness
- CI step runner with time limits
- Storefront package.json manifest
- PWA web manifest
- Lockfile consistency check
- Secret redaction in logs
- Base tsconfig compiler options
- Deploy shell common library
- Product Detail Script
- Storefront: product index filter
- Customer push device and status contract
- Release publishing
- OpenGrep result reading
- Consumer contract: schema reference collection
- Storefront package scripts
- Product structured data
- kontrak package manifest
- Subtree-write guard tests
- Region select lists
- Storefront: accessibility CSS tests
- Check for the retired WhatsApp sender
- Single-flight contract test
- Gate scope of template:init
- DNS manifest: Cloudflare provider
- Storefront Contract Browser-Call Scan
- Storefront Contract Checks
- Push-only service worker click handling
- No-prerender guard tests
- Root dependency overrides
- Dated dependency audit exceptions
- News search page
- Contract import-direction test
- Bun version pin check
- Local CI lock file
- Storefront Contract Command
- Booking build smoke test
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Site profile of the README screenshots
- Promo popup script
- Sidebar build test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Document cleanup of template:init
- Product label styles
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
1. `bun` - 87 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 55 edges
4. `scripts` - 55 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 37 edges

## Surprising Connections (you probably didn't know these)
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts
- `fixtureTree()` --references--> `bun`  [EXTRACTED]
  tests/audit-data-pribadi.test.mjs → package.json
- `runGate()` --references--> `bun`  [EXTRACTED]
  tests/audit-data-pribadi.test.mjs → package.json
- `run()` --references--> `bun`  [EXTRACTED]
  tests/audit-dokumen.test.mjs → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (173 total, 15 thin omitted)

### Community 0 - "Push enrolment and sign-out flow"
Cohesion: 0.06
Nodes (64): SiteLocale, adalah401(), adalah404(), aktifkanPerangkat(), ambilPemberitahuan(), base64Url(), bersihkanLokalBilaPerlu(), buatPortPemberitahuan() (+56 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.05
Nodes (67): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+59 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 6 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 7 - "Gate: document audit"
Cohesion: 0.05
Nodes (65): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+57 more)

### Community 8 - "Release & changeset tooling"
Cohesion: 0.05
Nodes (59): ADR-0023, dated, oldest, pending, reporter, todayIso, changelogSection(), findChangelogHeadings() (+51 more)

### Community 9 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.05
Nodes (53): CSP_NEEDS, getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+45 more)

### Community 10 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 11 - "Storefront: route registry"
Cohesion: 0.08
Nodes (30): socialIcons, tokoAktif, SEARCH_SURFACE, ROUTES, DEFAULT_IDENTITY, shellLang, getStoreSettings(), ComposedSiteIdentity (+22 more)

### Community 12 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.06
Nodes (62): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+54 more)

### Community 13 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (46): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+38 more)

### Community 14 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (60): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+52 more)

### Community 15 - "Storefront: Masuk"
Cohesion: 0.07
Nodes (57): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, UlasanAkun, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci() (+49 more)

### Community 16 - "Storefront: text catalog"
Cohesion: 0.06
Nodes (44): ADR-0064, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+36 more)

### Community 17 - "Site build-profile config"
Cohesion: 0.06
Nodes (45): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+37 more)

### Community 18 - "Storefront build-id and stub lifecycle"
Cohesion: 0.08
Nodes (26): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, buildAndServe(), BuildAndServeOptions (+18 more)

### Community 19 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 20 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 21 - "Shared profile-route test harness"
Cohesion: 0.09
Nodes (37): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+29 more)

### Community 22 - "Storefront: news and profile navigation"
Cohesion: 0.07
Nodes (42): rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode() (+34 more)

### Community 23 - "Storefront media resolution and page loading"
Cohesion: 0.07
Nodes (38): SITE_PROFILE_ENV, SITEMAP_SOURCES, DefaultIdentity, siteConfig, siteUrl, awcmsGet(), baseUrl(), Envelope (+30 more)

### Community 24 - "Static page & portable text rendering"
Cohesion: 0.08
Nodes (43): BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), renderBeritaRssXml(), toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap() (+35 more)

### Community 25 - "Storefront: social meta and section pages"
Cohesion: 0.08
Nodes (36): absoluteUrl(), ResolvedMedia, getRelatedPosts(), PostDetail, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema() (+28 more)

### Community 26 - "Storefront customer push"
Cohesion: 0.08
Nodes (41): DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama() (+33 more)

### Community 27 - "L1 tool installer and signature verification"
Cohesion: 0.09
Nodes (45): Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), bacaPin(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+37 more)

### Community 28 - "Single-flight guard and account messages"
Cohesion: 0.08
Nodes (36): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+28 more)

### Community 29 - "Stored customer session and its clients"
Cohesion: 0.09
Nodes (29): simpanWishlistAkun(), Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun (+21 more)

### Community 30 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 31 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (38): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+30 more)

### Community 32 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (41): EkosistemSiap, Konteks, BerkasPin, Pengunduh, PIN_BAWAAN, PinPaketPython, PinPhar, sha256Bytes() (+33 more)

### Community 33 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (31): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+23 more)

### Community 34 - "Booking contract and account reservations"
Cohesion: 0.11
Nodes (39): HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), alasanTidakBisaBatal(), buatPathDetailReservasi(), catatanPembayaran(), DetailReservasi, isNol() (+31 more)

### Community 35 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 36 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 37 - "Booking contract and hold states"
Cohesion: 0.08
Nodes (34): bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathPesan(), dariSen(), formatPersen(), formatSisa(), GalatTanggal (+26 more)

### Community 38 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (32): preferredScrollBehavior(), filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState (+24 more)

### Community 39 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (31): assertNeverProductStatus(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage (+23 more)

### Community 40 - "Translation mirror checks and stamping"
Cohesion: 0.13
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 41 - "Media Resolution and Social Meta Tags"
Cohesion: 0.09
Nodes (27): getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), chunk() (+19 more)

### Community 42 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 43 - "Booking order form script"
Cohesion: 0.15
Nodes (35): buatHoldAktif(), MetodeBayarBooking, ParamPesan, parseHoldAktif(), pengumumanAmbang(), pesanGalatBooking(), sidikPermintaan(), ambilKuotaBooking() (+27 more)

### Community 44 - "Obsidian export tool tests"
Cohesion: 0.07
Nodes (25): ADR-0002, ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run() (+17 more)

### Community 45 - "Storefront: shop client and region select"
Cohesion: 0.07
Nodes (29): KetersediaanMenginap, KuotaBooking, TawaranBooking, CartLineStatus, CreateOrderRequest, createPaymentProofUploadSession(), finalizePaymentProofUpload(), GatewaySession (+21 more)

### Community 46 - "Local CI: step execution and leg runners"
Cohesion: 0.19
Nodes (24): CMS, HARNESS_PORTS, AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), describeFailure(), run(), stepBudgetMs(), freePort() (+16 more)

### Community 47 - "Personal-data audit configuration"
Cohesion: 0.08
Nodes (28): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+20 more)

### Community 48 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 49 - "Release images and translation stamp tooling"
Cohesion: 0.15
Nodes (27): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+19 more)

### Community 50 - "Template init: CLI and colour"
Cohesion: 0.14
Nodes (25): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults(), BOOLEAN_FLAGS (+17 more)

### Community 51 - "DNS manifest: command line"
Cohesion: 0.12
Nodes (23): CliDeps, describeError(), parseArgs(), ParsedArgs, planAll(), PlannedZone, ProviderContext, ProviderFactory (+15 more)

### Community 52 - "Bun process helpers of builds and tools"
Cohesion: 0.07
Nodes (25): buildId, OUT_PATH, resolveBuildId(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild() (+17 more)

### Community 53 - "Order page rendering and account orders"
Cohesion: 0.12
Nodes (22): AkunPesananHalaman, ambilPesananAkunByKode(), loadFailureText(), WORDED, Order, Envelope, STOREFRONT_PATH_PREFIX, TokoApiError (+14 more)

### Community 54 - "template:init rewrite plan"
Cohesion: 0.17
Nodes (24): requiredRewriteTargets(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES, OLD_LAYOUT_SEED_DATA_FILES, extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock() (+16 more)

### Community 55 - "Customer session & wishlist sync"
Cohesion: 0.19
Nodes (21): loadWishlist(), removeFromWishlist(), saveWishlist(), toggleWishlist(), addWishlistItem(), createEmptyWishlist(), isIsoDateString(), isWishlisted() (+13 more)

### Community 56 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 57 - "Storefront: shopping cart contract and client"
Cohesion: 0.20
Nodes (21): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+13 more)

### Community 58 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.11
Nodes (24): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+16 more)

### Community 59 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (21): RFC-3849, RFC-5737, fieldChanges(), zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest() (+13 more)

### Community 60 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (24): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+16 more)

### Community 61 - "Checkout Script with Region Select and Points"
Cohesion: 0.14
Nodes (21): bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun, keepDigitsAndLeadingPlus(), previewIndonesianPhone() (+13 more)

### Community 62 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 63 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 64 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 65 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.14
Nodes (22): gitRun(), gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid (+14 more)

### Community 66 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.21
Nodes (20): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+12 more)

### Community 67 - "Order page script and refusals"
Cohesion: 0.13
Nodes (17): cartOrderedText(), orderRefusalText(), TEXTS, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS (+9 more)

### Community 68 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 69 - "Storefront: theme tokens and colours"
Cohesion: 0.15
Nodes (17): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+9 more)

### Community 70 - "Storefront: customer account session"
Cohesion: 0.19
Nodes (21): hapusSesi(), HasilKeluar, adaPenandaPush(), bersihkanSebelumSesiBaru(), keluarDenganPush(), keluarLokalDenganPush(), muatAlur(), hideSubmitError() (+13 more)

### Community 71 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 72 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 73 - "Local CI Orchestrator, Statuses and Bun Pin"
Cohesion: 0.20
Nodes (17): FORMS, main(), parseArgs(), main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), isFromFork() (+9 more)

### Community 74 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 75 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 76 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 77 - "Astro profile route injection"
Cohesion: 0.18
Nodes (17): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+9 more)

### Community 78 - "News rubric pages and profile navigation"
Cohesion: 0.15
Nodes (18): flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), getPrimaryNav(), getStaticPaths(), canonicalPath (+10 more)

### Community 79 - "Booking search script"
Cohesion: 0.21
Nodes (20): formatTanggalPendek(), labelZonaWaktu(), nomorHari(), parseParamCari(), periksaTanggal(), tanggalLokal(), teksMenginap(), ambilKetersediaanBooking() (+12 more)

### Community 80 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 81 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 82 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 83 - "Local CI: L1 security layer"
Cohesion: 0.20
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 84 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 85 - "Local CI orchestration and statuses"
Cohesion: 0.14
Nodes (15): ADR-0021, WORKFLOWS_DIR, orchestrate, pkg, VERSION, LegDefinition, RepoRef, OrchestrateOptions (+7 more)

### Community 86 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 87 - "Local CI: leg definitions and derived product"
Cohesion: 0.18
Nodes (13): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+5 more)

### Community 88 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 89 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 90 - "Production compose tests"
Cohesion: 0.14
Nodes (13): ADR-0019, ADR-0067, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc (+5 more)

### Community 91 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 92 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.27
Nodes (14): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ghApiJson(), ciDefinitionHash(), listFilesRecursive() (+6 more)

### Community 93 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 94 - "E2E ports and global setup entry"
Cohesion: 0.17
Nodes (8): api(), register(), Sesi, LOOKUPS, openOrderCancelledElsewhere(), reviewOrder(), PREVIEW_PORT, STUB_PORT

### Community 95 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 96 - "Storefront: popular-content analytics"
Cohesion: 0.20
Nodes (11): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+3 more)

### Community 97 - "Cart script and WhatsApp fallback"
Cohesion: 0.20
Nodes (15): Cart, quoteCart(), QuoteLine, buildWhatsappCartMessage(), lineText(), ADR-0003, ADR-0007, hideQuoteError() (+7 more)

### Community 98 - "Release publishing and notes"
Cohesion: 0.29
Nodes (12): buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag(), lowerCaseOwnerRepo() (+4 more)

### Community 99 - "Scanner Signature Verification Tests"
Cohesion: 0.20
Nodes (13): blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji(), sementara (+5 more)

### Community 100 - "DNS manifest: plan diff"
Cohesion: 0.24
Nodes (16): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, findConflict(), groupKey() (+8 more)

### Community 101 - "Storefront: price formatting and affiliate page"
Cohesion: 0.22
Nodes (15): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+7 more)

### Community 102 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 103 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 104 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 105 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 106 - "Push configuration and enrolment guard"
Cohesion: 0.18
Nodes (9): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY, entries, links (+1 more)

### Community 107 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 108 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 109 - "CI step runner with time limits"
Cohesion: 0.21
Nodes (12): alive(), startOrchestrator(), waitGone(), DEFAULT_KILL_GRACE_MS, installSignalForwarders(), liveGroups, RunOptions, runOrThrow() (+4 more)

### Community 110 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 111 - "PWA web manifest"
Cohesion: 0.24
Nodes (10): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+2 more)

### Community 112 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 113 - "Secret redaction in logs"
Cohesion: 0.24
Nodes (8): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main(), REDACTED, Scrubber

### Community 114 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 115 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 116 - "Product Detail Script"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 117 - "Storefront: product index filter"
Cohesion: 0.29
Nodes (10): comparePrices(), formatDiscountPercent(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003, HARGA_FILE, SCANNABLE_EXTENSIONS (+2 more)

### Community 118 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 119 - "Release publishing"
Cohesion: 0.39
Nodes (10): gitRunInherit(), tagIsAncestorOfOriginMain(), runCapture(), runCaptureOrThrow(), runInherit(), fail(), log(), main() (+2 more)

### Community 120 - "OpenGrep result reading"
Cohesion: 0.26
Nodes (11): Severity, SAST_RULE_ID_PREFIX, EngineError, fatalReason(), isInRulesDir(), normalizeRuleId(), OpengrepReport, OpengrepSummary (+3 more)

### Community 121 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 122 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 123 - "Product structured data"
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, CommerceProductVariant, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 124 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 125 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 126 - "Region select lists"
Cohesion: 0.44
Nodes (9): applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces(), RegionOption, RegionSelects (+1 more)

### Community 127 - "Storefront: accessibility CSS tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 128 - "Check for the retired WhatsApp sender"
Cohesion: 0.24
Nodes (7): canSpawn(), configFiles(), FORBIDDEN_ASSIGNMENTS, listFiles(), makeTempCopy(), PROFILES, tempDirs

### Community 129 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 130 - "Gate scope of template:init"
Cohesion: 0.31
Nodes (4): canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 131 - "DNS manifest: Cloudflare provider"
Cohesion: 0.25
Nodes (6): CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), ProviderError

### Community 132 - "Storefront Contract Browser-Call Scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 133 - "Storefront Contract Checks"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 134 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 135 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 136 - "Root dependency overrides"
Cohesion: 0.25
Nodes (8): overrides, css-what, domutils, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 137 - "Dated dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 138 - "News search page"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 139 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 140 - "Bun version pin check"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 141 - "Local CI lock file"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 142 - "Storefront Contract Command"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 143 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 144 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 145 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 146 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 147 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 148 - "Site profile of the README screenshots"
Cohesion: 0.40
Nodes (4): run, { values }, resolveSiteProfile(), SITE_PROFILES

### Community 149 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 151 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 153 - "Document cleanup of template:init"
Cohesion: 0.50
Nodes (4): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL

### Community 154 - "Product label styles"
Cohesion: 0.67
Nodes (3): labelClassName(), GET(), prerender

### Community 159 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1132 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1127 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Bun process helpers of builds and tools` to `Check for the retired WhatsApp sender`, `Gate scope of template:init`, `Dependency freshness report tooling`, `Gate: document audit`, `Release & changeset tooling`, `Dated dependency audit exceptions`, `L1 runner: ecosystem detection, linters and gate`, `Booking build smoke test`, `Social meta build smoke test`, `Storefront: text catalog`, `Storefront build-id and stub lifecycle`, `Shared profile-route test harness`, `Sidebar build test`, `L1 tool installer and signature verification`, `Gates: Audit data pribadi`, `L1 Bandit and PHPStan pinned install`, `Obsidian export tool tests`, `Local CI: step execution and leg runners`, `Release images and translation stamp tooling`, `Local CI: OpenGrep runner`, `Local CI: disposable worktrees and sweep`, `Local CI: process execution, L1 layer and baselines`, `Local CI Orchestrator, Statuses and Bun Pin`, `Local CI: orchestration, fork and commit statuses`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`, `CI step runner with time limits`, `Release publishing`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.278) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: text catalog` to `Bun process helpers of builds and tools`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Storefront: article view, dates and archive`, `Blog & ad-placement fetch helpers`, `Booking contract and account reservations`, `Media Resolution and Social Meta Tags`, `News search page`, `Storefront: marketing catalogue and site profile`, `Push configuration and enrolment guard`, `News rubric pages and profile navigation`, `Storefront: Masuk`, `E2E accessibility and responsive specs`, `Site build-profile config`, `Order page rendering and account orders`, `Storefront: news and profile navigation`, `Storefront media resolution and page loading`, `Static page & portable text rendering`, `Storefront: social meta and section pages`, `Shared profile-route test harness`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1132 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Push enrolment and sign-out flow` be split into smaller, more focused modules?**
  _Cohesion score 0.05669050051072523 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.047046244319700614 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._