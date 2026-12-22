# Graph Report - .  (2026-12-22)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4346 nodes · 10380 edges · 178 communities (158 shown, 20 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f0f13292`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Storefront: marketing catalogue and site profile
- News feed, rubric and pagination
- Dependency freshness report tooling
- Storefront: Akun klien
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Dev server routing & Daerah panel
- Release & changeset tooling
- Storefront: shop client and region select
- Storefront dev stub server (awcms API)
- L1 runner: ecosystem detection, linters and gate
- L1 tool installer and signature verification
- Site build-profile config
- Storefront: accessibility preferences panel
- Repo: Scripts
- First-party analytics beacon
- Storefront: Awcms analitik
- Storefront: social meta and section pages
- Push enrolment and sign-out flow
- Local CI: orchestration, fork and commit statuses
- Storefront: news and profile navigation
- Shared profile-route test harness
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Storefront: shopping cart contract and client
- Storefront: Masuk
- Gates: Audit data pribadi
- Storefront: customer account session
- Local CI: SAST rules and lock
- Share-row (bagikan) tests
- Blog & ad-placement fetch helpers
- Customer session & wishlist sync
- Commerce catalog wire types
- Storefront: article view, dates and archive
- Storefront: AWCMS API client
- Storefront: Akun privasi
- Local CI: step execution and leg runners
- Storefront: search listing client
- Release images and translation stamp tooling
- Local CI: disposable worktrees and sweep
- Checkout region & courier lookups
- Translation mirror checks and stamping
- Storefront: price formatting and affiliate page
- Storefront: booking order script
- Static page & portable text rendering
- Storefront: order page renderer
- Product JSON-LD and catalog
- Storefront: Akun notifikasi
- E2E accessibility and responsive specs
- Gates: Data pribadi config
- Template init: CLI and colour
- Gate: document audit
- Local CI: L1 security layer
- DNS manifest: CLI tests and fakes
- Local CI: process execution, L1 layer and baselines
- Obsidian export tool tests
- Seed-profile validation tests
- Storefront customer push
- Storefront build-id and stub lifecycle
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Release publishing and tags
- Local CI: OpenGrep runner
- Storefront theme and brand tokens
- template:init rewriters
- Astro profile route injection
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- Storefront: footer and install-app prompt
- E2E global setup
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- L1 dated OSV database snapshot
- Storefront: theme tokens and colours
- Booking e2e helpers
- Gate: agent-instruction audit
- Local CI: leg definitions and derived product
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- Obsidian export tool
- DNS manifest: plan diff
- Account address book
- Sitemap XML rendering
- Ad popup widget
- Single-flight guard and account messages
- E2E ports and global setup entry
- PWA web manifest
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Storefront: legacy news redirects
- Legacy importer tests
- Bun-only scanners
- L1 exception register
- DNS manifest: Cloudflare provider
- Production compose tests
- Deploy preflight checks
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- Bun-only deployment manifest tests
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Storefront tsconfig compiler options
- Gate: release audit
- BPS table row fixtures
- template:init removals and cleanup plan
- Graph gate and analytics build tests
- Deploy scenario test harness
- Storefront package.json manifest
- Storefront: account reviews script
- Product detail variant pricing
- Lockfile consistency check
- Base tsconfig compiler options
- Security leg and audit exceptions
- Deploy shell common library
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- Push browser port permissions and subscription
- kontrak package manifest
- Subtree-write guard tests
- Storefront: push stub for builds
- Storefront: accessibility CSS tests
- template:init follow-up gates
- Single-flight contract test
- Storefront consumer contract scan
- Consumer contract: fixture build and slice compare
- Customer push configuration and safety net
- Push-only service worker click handling
- No-prerender guard tests
- Bun-only Dockerfile stage checks
- Storefront push stub server
- Storefront: latest news feed
- News search page
- Root dependency overrides
- Contract import-direction test
- Toolchain: Bun version pin
- Local CI: run lock
- Consumer contract: bundle and fixture paths
- Booking build smoke test
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Storefront: analytics initialisation
- Promo popup script
- Bun-only compose checks
- Missing contact fallback test
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Storefront build id writer
- Storefront: reduced motion preference
- Share build smoke test
- Read-aloud build smoke test
- Footer contrast tests
- Agency logo build smoke test
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Storefront: early accessibility script
- Affiliate build smoke test
- Shadow serving build smoke test
- Messaging build smoke test
- Privacy build smoke test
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
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/akun-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/akun-dashboard-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (178 total, 20 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.04
Nodes (100): CONFIG, createBookingStub(), ADR-0045, ambilDetailReservasi(), ambilReservasiSaya(), labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang() (+92 more)

### Community 1 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (57): CSP_NEEDS, ROUTES, DEFAULT_IDENTITY, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale (+49 more)

### Community 2 - "News feed, rubric and pagination"
Cohesion: 0.05
Nodes (71): RawTerm, AuthorArchive, BeritaFeedItem, buildIndex(), buildRubrikForest(), collectAncestors(), collectDescendantSlugs(), DaerahArchive (+63 more)

### Community 3 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 4 - "Storefront: Akun klien"
Cohesion: 0.06
Nodes (72): Afiliasi, AfiliasiKomisi, ambilKuotaPembatalan(), ambilPercakapan(), ambilPercakapanById(), ambilPesananAkun(), ambilProfil(), ambilStatusPush() (+64 more)

### Community 5 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 6 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 7 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 8 - "Release & changeset tooling"
Cohesion: 0.05
Nodes (60): ADR-0021, ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES (+52 more)

### Community 9 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (60): ambilPoin(), KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin() (+52 more)

### Community 10 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (66): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+58 more)

### Community 11 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.07
Nodes (68): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+60 more)

### Community 12 - "L1 tool installer and signature verification"
Cohesion: 0.06
Nodes (63): Biner, cariBiner(), cariSemuaBiner(), argValue(), bacaCatatanVerifikasi(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang (+55 more)

### Community 13 - "Site build-profile config"
Cohesion: 0.06
Nodes (46): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+38 more)

### Community 14 - "Storefront: accessibility preferences panel"
Cohesion: 0.08
Nodes (40): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+32 more)

### Community 15 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 16 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 17 - "Storefront: Awcms analitik"
Cohesion: 0.07
Nodes (37): SITE_PROFILE_ENV, fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath() (+29 more)

### Community 18 - "Storefront: social meta and section pages"
Cohesion: 0.07
Nodes (39): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, getPost(), getPosts(), BreadcrumbItem (+31 more)

### Community 19 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (35): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), DepsPush, HasilAktifkan, HasilKeluar (+27 more)

### Community 20 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.11
Nodes (37): FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs(), main() (+29 more)

### Community 21 - "Storefront: news and profile navigation"
Cohesion: 0.08
Nodes (38): socialIcons, tokoAktif, rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces() (+30 more)

### Community 22 - "Shared profile-route test harness"
Cohesion: 0.10
Nodes (35): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+27 more)

### Community 23 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 24 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.11
Nodes (42): cariEkosistem(), EkosistemSiap, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN, sha256File() (+34 more)

### Community 25 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (36): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+28 more)

### Community 26 - "Storefront: Masuk"
Cohesion: 0.09
Nodes (36): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+28 more)

### Community 27 - "Gates: Audit data pribadi"
Cohesion: 0.08
Nodes (37): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+29 more)

### Community 28 - "Storefront: customer account session"
Cohesion: 0.11
Nodes (32): cabutPerangkatPush(), daftarkanPerangkatPush(), keluar(), AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi() (+24 more)

### Community 29 - "Local CI: SAST rules and lock"
Cohesion: 0.10
Nodes (38): COMMIT, dirs, fixture(), ADR-0060, put(), temp(), writeRules(), main() (+30 more)

### Community 30 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 31 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+22 more)

### Community 32 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 33 - "Commerce catalog wire types"
Cohesion: 0.06
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 34 - "Storefront: article view, dates and archive"
Cohesion: 0.09
Nodes (25): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+17 more)

### Community 35 - "Storefront: AWCMS API client"
Cohesion: 0.10
Nodes (30): chunk(), fetchMediaPublicOrigin(), getMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem, resetMediaCachesForTests() (+22 more)

### Community 36 - "Storefront: Akun privasi"
Cohesion: 0.10
Nodes (26): eksporDataSaya(), mintaKodePrivasi(), bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid() (+18 more)

### Community 37 - "Local CI: step execution and leg runners"
Cohesion: 0.17
Nodes (30): alive(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups, run(), RunOptions (+22 more)

### Community 38 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (33): preferredScrollBehavior(), ScrollWindow, filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter (+25 more)

### Community 39 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 40 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.09
Nodes (30): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid, canSpawn() (+22 more)

### Community 41 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 42 - "Translation mirror checks and stamping"
Cohesion: 0.13
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 43 - "Storefront: price formatting and affiliate page"
Cohesion: 0.10
Nodes (30): AfiliasiKomisiHalaman, ambilAfiliasi(), ambilKomisiAfiliasi(), gabungAfiliasi(), comparePrices(), formatDiscountPercent(), formatPrice(), PRICE_FORMATTER (+22 more)

### Community 44 - "Storefront: booking order script"
Cohesion: 0.15
Nodes (34): ambilReservasiSayaByKode(), buatReservasiBooking(), buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), ambilKuotaBooking() (+26 more)

### Community 45 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 46 - "Storefront: order page renderer"
Cohesion: 0.11
Nodes (28): AkunPesananHalaman, ambilPesananAkunByKode(), createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, PESANAN_PHONE_KEY (+20 more)

### Community 47 - "Product JSON-LD and catalog"
Cohesion: 0.11
Nodes (20): buildCategoryTree(), buildProdukIndex(), CommerceCategory, CommerceProduct, getCategories(), getProducts(), primaryProductImage(), BreadcrumbItem (+12 more)

### Community 48 - "Storefront: Akun notifikasi"
Cohesion: 0.15
Nodes (30): ambilPemberitahuan(), buatPortPenanda(), buatPortPeramban(), pushDidukungPeramban(), deteksiPlatform(), KeadaanPush, perangkatIni(), PESAN_PEMBERITAHUAN (+22 more)

### Community 49 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 50 - "Gates: Data pribadi config"
Cohesion: 0.08
Nodes (27): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), PublicValues, scanBuildOutput(), dirs (+19 more)

### Community 51 - "Template init: CLI and colour"
Cohesion: 0.14
Nodes (24): ADR-0053, ADR-0018, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+16 more)

### Community 52 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 53 - "Local CI: L1 security layer"
Cohesion: 0.14
Nodes (24): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, adalahLockfile(), describeL1Failure(), describeL1Success() (+16 more)

### Community 54 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 55 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.14
Nodes (26): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+18 more)

### Community 56 - "Obsidian export tool tests"
Cohesion: 0.09
Nodes (21): ADR-0002, ADR-0042, cleanup, run(), SCRIPT, cleanup, run(), SCRIPT (+13 more)

### Community 57 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 58 - "Storefront customer push"
Cohesion: 0.16
Nodes (25): DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), kunciSama(), kunciServerKeBytes(), LingkunganPush (+17 more)

### Community 59 - "Storefront build-id and stub lifecycle"
Cohesion: 0.10
Nodes (14): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+6 more)

### Community 60 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 61 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 62 - "Release publishing and tags"
Cohesion: 0.19
Nodes (19): readFileIfPresent(), gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository() (+11 more)

### Community 63 - "Local CI: OpenGrep runner"
Cohesion: 0.13
Nodes (23): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, ADR-0062, serveSignatureFile(), sha256Text() (+15 more)

### Community 64 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 65 - "template:init rewriters"
Cohesion: 0.18
Nodes (21): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, ADR-0018, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample() (+13 more)

### Community 66 - "Astro profile route injection"
Cohesion: 0.15
Nodes (20): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), ADR-0018, PAGE_EXTENSIONS (+12 more)

### Community 67 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 68 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 69 - "Storefront: footer and install-app prompt"
Cohesion: 0.13
Nodes (13): [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE, StaticPageSummary, detectInstallState() (+5 more)

### Community 70 - "E2E global setup"
Cohesion: 0.14
Nodes (18): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+10 more)

### Community 71 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 72 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 73 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 74 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 75 - "Storefront: theme tokens and colours"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 76 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 77 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 78 - "Local CI: leg definitions and derived product"
Cohesion: 0.15
Nodes (16): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, ADR-0021, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg() (+8 more)

### Community 79 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 80 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 81 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 82 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 83 - "Account address book"
Cohesion: 0.22
Nodes (19): Alamat, AlamatInput, ambilAlamat(), hapusAlamat(), jadikanAlamatUtama(), clearFieldErrors(), closeForm(), deleteAlamat() (+11 more)

### Community 84 - "Sitemap XML rendering"
Cohesion: 0.22
Nodes (16): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests(), resetSitemapSourcesForTests() (+8 more)

### Community 85 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 86 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (13): HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk, PenjagaTunggal, PESAN_MEMPROSES (+5 more)

### Community 87 - "E2E ports and global setup entry"
Cohesion: 0.18
Nodes (12): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+4 more)

### Community 88 - "PWA web manifest"
Cohesion: 0.16
Nodes (14): run, { values }, SITE_PROFILE, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE (+6 more)

### Community 89 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 90 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 91 - "Storefront: legacy news redirects"
Cohesion: 0.16
Nodes (13): getLegacyRedirectRows(), getVideo(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET() (+5 more)

### Community 92 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 93 - "Bun-only scanners"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 94 - "L1 exception register"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 95 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 96 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 97 - "Deploy preflight checks"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 98 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 99 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 100 - "Bun-only deployment manifest tests"
Cohesion: 0.13
Nodes (12): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, pkg, REPO_ROOT (+4 more)

### Community 101 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 102 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 103 - "Storefront tsconfig compiler options"
Cohesion: 0.13
Nodes (14): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, @profil/shop-account-script, @profil/shop-header-scripts (+6 more)

### Community 104 - "Gate: release audit"
Cohesion: 0.14
Nodes (8): dated, oldest, pending, reporter, todayIso, formatReport(), SCRIPT_DIRS, scripts

### Community 105 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 106 - "template:init removals and cleanup plan"
Cohesion: 0.21
Nodes (12): ALLOW_LIST_PATH, listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, buildPlan(), isDir(), ADR-0018 (+4 more)

### Community 107 - "Graph gate and analytics build tests"
Cohesion: 0.16
Nodes (8): canSpawnBun(), runBuild(), bun, cleanup, fixture(), run(), SCRIPT, jalankanNyata()

### Community 108 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 109 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 110 - "Storefront: account reviews script"
Cohesion: 0.26
Nodes (12): ambilUlasanAkun(), UlasanAkun, hideSubmitError(), loadList(), render(), renderItem(), root, showGuestView() (+4 more)

### Community 111 - "Product detail variant pricing"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 112 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 113 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 114 - "Security leg and audit exceptions"
Cohesion: 0.24
Nodes (10): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions(), SAST_BASELINE_PATH, ADR-0021 (+2 more)

### Community 115 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 116 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 117 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 118 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 119 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 120 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 121 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 122 - "Storefront: push stub for builds"
Cohesion: 0.20
Nodes (7): PUSH_PURPOSES, PUSH_TARGET_PATHS, FakeClient, Harness, Listener, Shown, SOURCE

### Community 123 - "Storefront: accessibility CSS tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 124 - "template:init follow-up gates"
Cohesion: 0.27
Nodes (5): canSpawnBun(), ADR-0018, run(), runFollowUpGates(), testScopeArgs()

### Community 125 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 126 - "Storefront consumer contract scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 127 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 128 - "Customer push configuration and safety net"
Cohesion: 0.39
Nodes (5): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 129 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 130 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 131 - "Bun-only Dockerfile stage checks"
Cohesion: 0.46
Nodes (8): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), isPinnedTag(), pinViolations()

### Community 132 - "Storefront push stub server"
Cohesion: 0.33
Nodes (6): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS

### Community 133 - "Storefront: latest news feed"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 134 - "News search page"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 135 - "Root dependency overrides"
Cohesion: 0.29
Nodes (7): overrides, css-what, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 136 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 137 - "Toolchain: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 138 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 139 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 140 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 141 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 142 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 143 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 144 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 146 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 147 - "Bun-only compose checks"
Cohesion: 0.50
Nodes (5): token(), composeViolations(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 148 - "Missing contact fallback test"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 150 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 152 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 153 - "Storefront build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 155 - "Share build smoke test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 156 - "Read-aloud build smoke test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 158 - "Agency logo build smoke test"
Cohesion: 0.50
Nodes (3): ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 161 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1129 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1124 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Graph gate and analytics build tests` to `Dependency freshness report tooling`, `Release & changeset tooling`, `L1 runner: ecosystem detection, linters and gate`, `Booking build smoke test`, `Social meta build smoke test`, `L1 tool installer and signature verification`, `Missing contact fallback test`, `Sidebar build smoke test`, `Shared profile-route test harness`, `Local CI: orchestration, fork and commit statuses`, `L1 Bandit and PHPStan pinned install`, `Storefront build id writer`, `Graph-update tool (knowledge:graph:update)`, `Share build smoke test`, `Read-aloud build smoke test`, `Gates: Audit data pribadi`, `Agency logo build smoke test`, `Affiliate build smoke test`, `Shadow serving build smoke test`, `Messaging build smoke test`, `Privacy build smoke test`, `Local CI: step execution and leg runners`, `Local CI: disposable worktrees and sweep`, `Release images and translation stamp tooling`, `Translation mirror checks and stamping`, `Local CI: process execution, L1 layer and baselines`, `Obsidian export tool tests`, `Storefront build-id and stub lifecycle`, `Release publishing and tags`, `Local CI: OpenGrep runner`, `Gate: agent-instruction audit`, `E2E ports and global setup entry`, `Deploy preflight checks`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`, `Security leg and audit exceptions`, `Subtree-write guard tests`, `template:init follow-up gates`?**
  _High betweenness centrality (0.291) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: marketing catalogue and site profile` to `Booking contract and account reservations`, `Storefront: article view, dates and archive`, `News feed, rubric and pagination`, `Storefront: AWCMS API client`, `Storefront: footer and install-app prompt`, `News search page`, `Storefront: Akun klien`, `Site build-profile config`, `Storefront: order page renderer`, `Product JSON-LD and catalog`, `E2E accessibility and responsive specs`, `Storefront: social meta and section pages`, `Storefront: news and profile navigation`, `Shared profile-route test harness`, `Storefront: Masuk`, `Storefront: legacy news redirects`, `Storefront: customer account session`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `startStub()` connect `Storefront build-id and stub lifecycle` to `Affiliate build smoke test`, `Shadow serving build smoke test`, `Messaging build smoke test`, `Privacy build smoke test`, `Graph gate and analytics build tests`, `Booking build smoke test`, `Social meta build smoke test`, `Missing contact fallback test`, `Sidebar build smoke test`, `Shared profile-route test harness`, `Share build smoke test`, `Read-aloud build smoke test`, `Agency logo build smoke test`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1129 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04393173198482933 - nodes in this community are weakly interconnected._
- **Should `Storefront: marketing catalogue and site profile` be split into smaller, more focused modules?**
  _Cohesion score 0.05570175438596491 - nodes in this community are weakly interconnected._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.045098039215686274 - nodes in this community are weakly interconnected._