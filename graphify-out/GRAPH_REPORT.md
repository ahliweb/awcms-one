# Graph Report - .  (2026-12-05)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4121 nodes · 9877 edges · 155 communities (143 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4589fe9a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Local CI: process execution, L1 layer and baselines
- News feed, rubric and pagination
- Release images and translation stamp tooling
- Storefront: marketing catalogue and site profile
- Dependency freshness report tooling
- CMS seed CLI
- Storefront build-id and stub lifecycle
- Storefront dev stub server (awcms API)
- Gate: Bun-only scan and runtime entrypoints
- L1 runner: ecosystem detection, linters and gate
- Release & changeset tooling
- Storefront: Akun klien
- Storefront: accessibility preferences panel
- Storefront: Masuk
- Storefront: shop client and region select
- Storefront: AWCMS API client
- Storefront theme and brand tokens
- Site build-profile config
- Storefront: customer account session
- Repo: Scripts
- Push enrolment and sign-out flow
- L1 tool installer and signature verification
- Storefront: news and profile navigation
- Storefront: social meta and section pages
- Knowledge-graph gate (audit:graf)
- Storefront: shopping cart contract and client
- L1 Bandit and PHPStan pinned install
- Shared profile-route test harness
- Commerce catalog wire types
- Share-row (bagikan) tests
- Blog & ad-placement fetch helpers
- L1 dated OSV database snapshot
- Storefront: search listing client
- Dev server routing & Daerah panel
- Storefront: news and video article pages
- Checkout region & courier lookups
- Static page & portable text rendering
- Storefront package.json manifest
- Storefront: Akun notifikasi
- Storefront: Akun privasi
- Storefront: order page renderer
- E2E accessibility and responsive specs
- Gate: document audit
- Local CI: orchestration, fork and commit statuses
- DNS manifest: CLI tests and fakes
- Tooling: Lib storefront consumer contract
- Template init: CLI and colour
- OpenGrep download and signature verification
- Storefront: rubric pages and profile navigation
- Customer session & wishlist sync
- Seed-profile validation tests
- Storefront: server redirect rules
- Account address book
- Root tests: temp-tree cleanup and the document audit gate
- Legacy seputarborneo importer
- Gates: Audit data pribadi
- Storefront customer push
- Storefront: price formatting and product page
- CMS API fetch client
- Template init: text rewriters
- Storefront: push stub for builds
- Single-flight guard and account messages
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Storefront: footer and install-app prompt
- First-party analytics beacon
- Booking e2e helpers
- Gate: agent-instruction audit
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- DNS manifest: Cloudflare provider
- DNS manifest: plan diff
- Ad popup widget
- Astro profile route injection
- Local CI: watcher state and locking
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- E2E ports and global setup entry
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Legacy importer tests
- L1 tool installer: signature verification tests
- Storefront: Awcms analitik
- Storefront: newsletter form tests
- Production compose tests
- Gates: Data pribadi config
- Deploy preflight checks
- Storefront: affiliate account and price formatting
- Storefront: legacy news redirects
- Storefront: AWCMS origin configuration guard
- Repo: Package
- MySQL dump reader
- Storefront: customer account script
- Gate: release audit
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- PWA web manifest
- Deploy scenario test harness
- Storefront: CSP media origins artifact
- Lockfile consistency check
- Base tsconfig compiler options
- Local CI: leg definitions and derived product
- Deploy shell common library
- Template init: removals and docs cleanup
- Product JSON-LD and catalog
- Product detail variant pricing
- Customer push device and status contract
- Consumer contract: schema reference collection
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Subtree-write guard tests
- Consumer contract: fixture build and slice compare
- Storefront: push notifications for workers
- Template without Starsender tests
- Single-flight contract test
- Template init: gate test scope
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- Storefront: latest news feed
- Contract import-direction test
- Toolchain: Bun version pin
- Local CI: fork handling
- Local CI: lock file
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Storefront consumer contract slices
- Consumer contract: bundle and fixture paths
- Promo popup script
- Root dependency overrides
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Build id writer script
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Repo: package scripts
- Storefront: README screenshots script
- Offsite backup copy script
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 84 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 54 edges
4. `bacaSesi()` - 51 edges
5. `scripts` - 51 edges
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

## Communities (155 total, 12 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.04
Nodes (123): ADR-0045, labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatHoldAktif(), buatPathDetailReservasi() (+115 more)

### Community 1 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.05
Nodes (85): redactLine(), redactText(), valid, ADR-0060, alive(), waitGone(), fakeBearerValue, fakeDsnPassword (+77 more)

### Community 2 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (74): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+66 more)

### Community 3 - "Release images and translation stamp tooling"
Cohesion: 0.06
Nodes (78): ADR-0020, DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage() (+70 more)

### Community 4 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.05
Nodes (57): ROUTES, DEFAULT_IDENTITY, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+49 more)

### Community 5 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 6 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 7 - "Storefront build-id and stub lifecycle"
Cohesion: 0.03
Nodes (40): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+32 more)

### Community 8 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 9 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.05
Nodes (63): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+55 more)

### Community 10 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.07
Nodes (69): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+61 more)

### Community 11 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (56): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+48 more)

### Community 12 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (60): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+52 more)

### Community 13 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 14 - "Storefront: Masuk"
Cohesion: 0.06
Nodes (59): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, UlasanAkun, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci() (+51 more)

### Community 15 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (50): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+42 more)

### Community 16 - "Storefront: AWCMS API client"
Cohesion: 0.06
Nodes (45): CSP_NEEDS, SITE_PROFILE_ENV, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin() (+37 more)

### Community 17 - "Storefront theme and brand tokens"
Cohesion: 0.06
Nodes (41): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, chunk() (+33 more)

### Community 18 - "Site build-profile config"
Cohesion: 0.06
Nodes (43): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+35 more)

### Community 19 - "Storefront: customer account session"
Cohesion: 0.08
Nodes (40): keluar(), simpanWishlistAkun(), Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi() (+32 more)

### Community 20 - "Repo: Scripts"
Cohesion: 0.04
Nodes (51): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+43 more)

### Community 21 - "Push enrolment and sign-out flow"
Cohesion: 0.07
Nodes (35): adalah401(), adalah404(), ambilPemberitahuan(), base64Url(), bersihkanLokalBilaPerlu(), buatPortPenanda(), cabutPerangkatLain(), DepsPush (+27 more)

### Community 22 - "L1 tool installer and signature verification"
Cohesion: 0.08
Nodes (47): bun, Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+39 more)

### Community 23 - "Storefront: news and profile navigation"
Cohesion: 0.08
Nodes (38): socialIcons, tokoAktif, rubrikColumn, year, daerahActive, STATIC_PAGE_SLUGS, buildRegionIndex(), findKaltengProvince() (+30 more)

### Community 24 - "Storefront: social meta and section pages"
Cohesion: 0.08
Nodes (36): ResolvedMedia, getRelatedPosts(), PostDetail, ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema() (+28 more)

### Community 25 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 26 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (36): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+28 more)

### Community 27 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (41): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, Pengunduh, PIN_BAWAAN, sha256Bytes() (+33 more)

### Community 28 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (31): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+23 more)

### Community 29 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (35): assertNeverProductStatus(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+27 more)

### Community 30 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 31 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+22 more)

### Community 32 - "L1 dated OSV database snapshot"
Cohesion: 0.08
Nodes (33): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+25 more)

### Community 33 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (33): preferredScrollBehavior(), ScrollWindow, filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter (+25 more)

### Community 34 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (31): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+23 more)

### Community 35 - "Storefront: news and video article pages"
Cohesion: 0.09
Nodes (27): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, BeritaFeedItem, escapeCdata(), escapeXml() (+19 more)

### Community 36 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 37 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (33): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+25 more)

### Community 38 - "Storefront package.json manifest"
Cohesion: 0.06
Nodes (34): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, devDependencies, @astrojs/check, @axe-core/playwright (+26 more)

### Community 39 - "Storefront: Akun notifikasi"
Cohesion: 0.14
Nodes (32): buatPortPeramban(), pushDidukungPeramban(), deteksiPlatform(), GalatPush, KeadaanPush, lamaTunggu(), perangkatIni(), PESAN_PEMBERITAHUAN (+24 more)

### Community 40 - "Storefront: Akun privasi"
Cohesion: 0.12
Nodes (24): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+16 more)

### Community 41 - "Storefront: order page renderer"
Cohesion: 0.11
Nodes (27): AkunPesananHalaman, ambilPesananAkunByKode(), createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, PESANAN_PHONE_KEY (+19 more)

### Community 42 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 43 - "Gate: document audit"
Cohesion: 0.14
Nodes (31): ADR-0042, actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths() (+23 more)

### Community 44 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.14
Nodes (23): ADR-0021, gitRunOrThrow(), orchestrate, pkg, VERSION, main(), parseArgs(), main() (+15 more)

### Community 45 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 46 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (28): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), findNegativeCaseProblems() (+20 more)

### Community 47 - "Template init: CLI and colour"
Cohesion: 0.15
Nodes (23): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults(), BOOLEAN_FLAGS (+15 more)

### Community 48 - "OpenGrep download and signature verification"
Cohesion: 0.12
Nodes (25): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+17 more)

### Community 49 - "Storefront: rubric pages and profile navigation"
Cohesion: 0.12
Nodes (23): flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), selectNavUtamaRubrik(), getPrimaryNav(), insertAfter() (+15 more)

### Community 50 - "Customer session & wishlist sync"
Cohesion: 0.19
Nodes (21): loadWishlist(), removeFromWishlist(), saveWishlist(), toggleWishlist(), addWishlistItem(), createEmptyWishlist(), isIsoDateString(), isWishlisted() (+13 more)

### Community 51 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 52 - "Storefront: server redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 53 - "Account address book"
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 54 - "Root tests: temp-tree cleanup and the document audit gate"
Cohesion: 0.09
Nodes (17): ADR-0002, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+9 more)

### Community 55 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 56 - "Gates: Audit data pribadi"
Cohesion: 0.13
Nodes (23): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+15 more)

### Community 57 - "Storefront customer push"
Cohesion: 0.17
Nodes (21): adaPenanda(), jagaPenandaPush(), isCustomerPushEnabled(), PUSH_SETTINGS_PATH, PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY (+13 more)

### Community 58 - "Storefront: price formatting and product page"
Cohesion: 0.14
Nodes (14): buildPriceTiers(), comparePrices(), formatDiscountPercent(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003, getStaticPaths() (+6 more)

### Community 59 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 60 - "Template init: text rewriters"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 61 - "Storefront: push stub for builds"
Cohesion: 0.11
Nodes (18): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, HasilMuat, iosMendukungPush() (+10 more)

### Community 62 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 63 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 64 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 65 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 66 - "Storefront: footer and install-app prompt"
Cohesion: 0.13
Nodes (12): [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE, StaticPageSummary, detectInstallState() (+4 more)

### Community 67 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 68 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 69 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 70 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 71 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 72 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 73 - "DNS manifest: Cloudflare provider"
Cohesion: 0.13
Nodes (12): planAll(), PlannedZone, CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), ZonePlan (+4 more)

### Community 74 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 75 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 76 - "Astro profile route injection"
Cohesion: 0.19
Nodes (15): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+7 more)

### Community 77 - "Local CI: watcher state and locking"
Cohesion: 0.27
Nodes (15): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), fetchPullRequestInfo(), ghApiJson(), resolveRepo() (+7 more)

### Community 78 - "Consumer contract: the root gate's own tests"
Cohesion: 0.13
Nodes (17): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), BROWSER_OPERATIONS (+9 more)

### Community 79 - "DNS manifest: command line"
Cohesion: 0.19
Nodes (17): CliDeps, describeError(), parseArgs(), ParsedArgs, ProviderContext, ProviderFactory, renderZonePlan(), runCli() (+9 more)

### Community 80 - "E2E ports and global setup entry"
Cohesion: 0.18
Nodes (12): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+4 more)

### Community 81 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 82 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 83 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 84 - "L1 tool installer: signature verification tests"
Cohesion: 0.18
Nodes (14): trustedRootDariPin(), blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji() (+6 more)

### Community 85 - "Storefront: Awcms analitik"
Cohesion: 0.20
Nodes (11): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+3 more)

### Community 86 - "Storefront: newsletter form tests"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 87 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 88 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 89 - "Deploy preflight checks"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 90 - "Storefront: affiliate account and price formatting"
Cohesion: 0.22
Nodes (15): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+7 more)

### Community 91 - "Storefront: legacy news redirects"
Cohesion: 0.18
Nodes (11): getLegacyRedirectRows(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET(), prerender (+3 more)

### Community 92 - "Storefront: AWCMS origin configuration guard"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 93 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 94 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 95 - "Storefront: customer account script"
Cohesion: 0.27
Nodes (14): hideSubmitError(), initialsFor(), jalankanKeluar(), LEVEL_LABELS, levelLabel(), loadStats(), render(), renderProfile() (+6 more)

### Community 96 - "Gate: release audit"
Cohesion: 0.14
Nodes (8): dated, oldest, pending, reporter, todayIso, formatReport(), SCRIPT_DIRS, scripts

### Community 97 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 98 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 99 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 100 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 101 - "Storefront: CSP media origins artifact"
Cohesion: 0.24
Nodes (10): buildCsp(), CSP, sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002 (+2 more)

### Community 102 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 103 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 104 - "Local CI: leg definitions and derived product"
Cohesion: 0.31
Nodes (10): EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS, LEG_GROUPS, LegGroup, LEGS (+2 more)

### Community 105 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 106 - "Template init: removals and docs cleanup"
Cohesion: 0.26
Nodes (10): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, buildPlan(), isDir(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES (+2 more)

### Community 107 - "Product JSON-LD and catalog"
Cohesion: 0.26
Nodes (8): CommerceCategory, CommerceProduct, CommerceProductVariant, BreadcrumbItem, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 108 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 109 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 110 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 111 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 112 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 113 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 114 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 115 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.27
Nodes (11): problemsFor(), tree(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findRequestBodyGaps(), findResolvedPending(), findUndeclaredQueryParams() (+3 more)

### Community 116 - "Storefront: push notifications for workers"
Cohesion: 0.20
Nodes (7): PUSH_PURPOSES, PUSH_TARGET_PATHS, FakeClient, Harness, Listener, Shown, SOURCE

### Community 117 - "Template without Starsender tests"
Cohesion: 0.24
Nodes (7): canSpawn(), configFiles(), FORBIDDEN_ASSIGNMENTS, listFiles(), makeTempCopy(), PROFILES, tempDirs

### Community 118 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 119 - "Template init: gate test scope"
Cohesion: 0.31
Nodes (4): canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 120 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 121 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 122 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 123 - "Storefront: latest news feed"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 124 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 125 - "Toolchain: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 126 - "Local CI: fork handling"
Cohesion: 0.48
Nodes (5): enforceForkPolicyOrThrow(), isFromFork(), PullRequestInfo, pullRequestInfoFromRest(), RestPullRequest

### Community 127 - "Local CI: lock file"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 128 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 129 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 130 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 131 - "Storefront consumer contract slices"
Cohesion: 0.33
Nodes (6): buildFixture(), buildSlice(), collectRefs(), PROSE_KEYS, sortedObject(), stripProse()

### Community 132 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.33
Nodes (5): BUNDLE_PATH, FIXTURE_PATH, serializeFixture(), args, bundle

### Community 133 - "Promo popup script"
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

### Community 143 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 144 - "Repo: package scripts"
Cohesion: 0.67
Nodes (3): ajv, devDependencies, ajv

## Knowledge Gaps
- **1061 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1056 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `L1 tool installer and signature verification` to `Local CI: process execution, L1 layer and baselines`, `Release images and translation stamp tooling`, `Dependency freshness report tooling`, `Storefront build-id and stub lifecycle`, `Graph-update tool (knowledge:graph:update)`, `Build id writer script`, `Release & changeset tooling`, `L1 runner: ecosystem detection, linters and gate`, `L1 Bandit and PHPStan pinned install`, `Shared profile-route test harness`, `Local CI: orchestration, fork and commit statuses`, `OpenGrep download and signature verification`, `Root tests: temp-tree cleanup and the document audit gate`, `Gate: agent-instruction audit`, `Local CI: watcher state and locking`, `E2E ports and global setup entry`, `Deploy preflight checks`, `Repo: Package`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Subtree-write guard tests`, `Template without Starsender tests`, `Template init: gate test scope`, `Obsidian export tool tests`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: marketing catalogue and site profile` to `Booking contract and account reservations`, `News feed, rubric and pagination`, `Storefront: footer and install-app prompt`, `Storefront: news and video article pages`, `Storefront: order page renderer`, `E2E accessibility and responsive specs`, `Storefront: Masuk`, `Storefront: rubric pages and profile navigation`, `Site build-profile config`, `Storefront: news and profile navigation`, `Storefront: social meta and section pages`, `Storefront: price formatting and product page`, `Storefront: legacy news redirects`, `Shared profile-route test harness`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Why does `removeTempTree()` connect `Root tests: temp-tree cleanup and the document audit gate` to `Root tests: Audit data pribadi tests`, `Local CI: process execution, L1 layer and baselines`, `Release images and translation stamp tooling`, `Deploy scenario test harness`, `Gate: agent-instruction audit`, `Storefront: CSP media origins artifact`, `Release & changeset tooling`, `Consumer contract: the root gate's own tests`, `Template init: CLI and colour`, `OpenGrep download and signature verification`, `Subtree-write guard tests`, `Consumer contract: fixture build and slice compare`, `Template init: gate test scope`, `Template without Starsender tests`, `Production compose tests`, `Obsidian export tool tests`, `Local CI: lock file`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1061 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04360397871848253 - nodes in this community are weakly interconnected._
- **Should `Local CI: process execution, L1 layer and baselines` be split into smaller, more focused modules?**
  _Cohesion score 0.05402650356778797 - nodes in this community are weakly interconnected._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.041237113402061855 - nodes in this community are weakly interconnected._