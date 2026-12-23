# Graph Report - .  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4432 nodes · 10620 edges · 181 communities (164 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `11b0048a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront: marketing catalogue and site profile
- L1 runner: ecosystem detection, linters and gate
- Storefront dev stub server (awcms API)
- Storefront: Akun klien
- Storefront: accessibility preferences panel
- Storefront: price formatting and affiliate page
- Storefront: shop client and region select
- Storefront: social meta and section pages
- L1 tool installer and signature verification
- Site build-profile config
- Storefront: news and profile navigation
- Storefront media resolution and page loading
- Storefront: route registry
- Repo: Scripts
- Storefront: Masuk
- Storefront: customer account session
- Local CI: orchestration, fork and commit statuses
- Tooling: Lib storefront consumer contract
- Storefront customer push
- Local CI: step execution and leg runners
- L1 Bandit and PHPStan pinned install
- Push enrolment and sign-out flow
- Knowledge-graph gate (audit:graf)
- Gates: Audit data pribadi
- Storefront build-id and stub lifecycle
- Blog & ad-placement fetch helpers
- Shared profile-route test harness
- Release images and translation stamp tooling
- Local CI: SAST rules and lock
- Share-row (bagikan) tests
- Storefront: shopping cart contract and client
- Customer session & wishlist sync
- L1 dated OSV database snapshot
- Seed-profile validation tests
- Dev server routing & Daerah panel
- Storefront: search listing client
- Checkout region & courier lookups
- Commerce catalog wire types
- Local CI: process execution, L1 layer and baselines
- Storefront: text catalog
- Static page & portable text rendering
- Release & changeset tooling
- Booking order form script
- Order page rendering and account orders
- E2E accessibility and responsive specs
- Translation mirror checks and stamping
- Local CI: disposable worktrees and sweep
- Local CI: L1 security layer
- Storefront: Akun notifikasi
- Gate: document audit
- DNS manifest: CLI tests and fakes
- Template init: CLI and colour
- Storefront: popular-content analytics
- Local CI: OpenGrep runner
- Redirect rule parser
- News rubric pages and profile navigation
- Account address book
- Legacy seputarborneo importer
- Theme colors and app icons
- Storefront: Akun privasi
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- template:init rewriters
- Single-flight guard and account messages
- Storefront test servers and stub lifecycle
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Booking e2e helpers
- Gate: agent-instruction audit
- DNS manifest: command line
- Storefront: footer and install-app prompt
- Sitemap XML rendering
- E2E global setup
- Release publishing and notes
- Obsidian export tool
- Consumer contract: the root gate's own tests
- DNS manifest: plan diff
- Ad popup widget
- Obsidian export tool tests
- Local CI: leg definitions and derived product
- Astro profile route injection
- Storefront: push stub for builds
- News feed and article list endpoints
- First-party analytics beacon
- Storefront tsconfig compiler options
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Production compose tests
- Legacy importer tests
- Bun-only scanners
- DNS manifest: Cloudflare provider
- Gates: Data pribadi config
- Deploy preflight checks
- Version mirror checks
- Storefront: CMS origin and analytics script
- Storefront tests: commerce isolation of berita and landing
- Changelog parsing and release notes
- Repo: Package
- Bun-only deployment manifest tests
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Storefront: build locale configuration
- Built profile assertions
- Storefront: environment and API client
- Personal-data audit configuration
- Release backlog audit
- BPS table row fixtures
- PWA web manifest
- Deploy scenario test harness
- Storefront package.json manifest
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Consumer contract: schema reference collection
- template:init removals and cleanup plan
- Customer push device and status contract
- Storefront theme and brand tokens
- Newsletter form tests
- Storefront package scripts
- CSP media origins
- Push browser port permissions and subscription
- Storefront: theme tokens and colours
- Product structured data
- kontrak package manifest
- Subtree-write guard tests
- Storefront: accessibility CSS tests
- Template gates and test scope
- E2E ports and global setup entry
- Storefront: product index filter
- Single-flight contract test
- Obsidian export tests
- Push-only service worker click handling
- No-prerender guard tests
- Root dependency overrides
- Security leg and audit exceptions
- Bun-only Dockerfile stage checks
- Knowledge graph audit tests
- Contract import-direction test
- Toolchain: Bun version pin
- Local CI: run lock
- Booking build smoke test
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Promo popup script
- Newsletter form tests (storefront)
- Compose Bun-only violations
- Missing contact fallback test
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Storefront build id writer
- Read-aloud build test
- Order refusal browser tests
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Toolchain version tests
- Bun runtime image smoke
- Newsletter path contract
- Shadowed path server test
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
4. `kirimPermintaan()` - 54 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 35 edges

## Surprising Connections (you probably didn't know these)
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/bagikan-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/dengar-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/meta-sosial-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (181 total, 17 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (94): CONFIG, createBookingStub(), labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi() (+86 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (71): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+63 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.05
Nodes (58): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+50 more)

### Community 6 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (71): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+63 more)

### Community 7 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (67): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+59 more)

### Community 8 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (60): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+52 more)

### Community 9 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 10 - "Storefront: price formatting and affiliate page"
Cohesion: 0.06
Nodes (57): AfiliasiKomisiHalaman, Percakapan, PercakapanHalaman, UlasanAkun, formatPrice(), PRICE_FORMATTER, CartLineRequest, quoteCart() (+49 more)

### Community 11 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (51): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+43 more)

### Community 12 - "Storefront: social meta and section pages"
Cohesion: 0.06
Nodes (46): SITEMAP_SOURCES, absoluteUrl(), DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, getRelatedPosts(), PostDetail (+38 more)

### Community 13 - "L1 tool installer and signature verification"
Cohesion: 0.07
Nodes (52): Biner, argValue(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, main(), NAMA_BINER, OpsiPasang (+44 more)

### Community 14 - "Site build-profile config"
Cohesion: 0.06
Nodes (45): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+37 more)

### Community 15 - "Storefront: news and profile navigation"
Cohesion: 0.07
Nodes (44): daerahActive, STATIC_PAGE_SLUGS, getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary (+36 more)

### Community 16 - "Storefront media resolution and page loading"
Cohesion: 0.07
Nodes (42): SITE_PROFILE_ENV, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin(), getMediaPublicOrigin() (+34 more)

### Community 17 - "Storefront: route registry"
Cohesion: 0.11
Nodes (21): socialIcons, tokoAktif, ROUTES, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD, fetchSiteIdentity(), getSiteIdentity() (+13 more)

### Community 18 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 19 - "Storefront: Masuk"
Cohesion: 0.07
Nodes (41): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+33 more)

### Community 20 - "Storefront: customer account session"
Cohesion: 0.08
Nodes (43): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+35 more)

### Community 21 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.11
Nodes (39): ADR-0021, FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs() (+31 more)

### Community 22 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.08
Nodes (47): ADR-0024, ALL, bop(), BROWSER_DIRS, buildFixture(), buildSlice(), BUNDLE_PATH, compareBrowserScanToSlice() (+39 more)

### Community 23 - "Storefront customer push"
Cohesion: 0.08
Nodes (42): isCustomerPushEnabled(), DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush (+34 more)

### Community 24 - "Local CI: step execution and leg runners"
Cohesion: 0.13
Nodes (35): CMS, HARNESS_PORTS, alive(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), ADR-0021, DEFAULT_KILL_GRACE_MS (+27 more)

### Community 25 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (44): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+36 more)

### Community 26 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (31): adalah401(), base64Url(), bersihkanLokalBilaPerlu(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, HasilMatikan (+23 more)

### Community 27 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 28 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (38): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+30 more)

### Community 29 - "Storefront build-id and stub lifecycle"
Cohesion: 0.06
Nodes (21): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+13 more)

### Community 30 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (31): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+23 more)

### Community 31 - "Shared profile-route test harness"
Cohesion: 0.12
Nodes (29): isSiteProfile(), SiteProfile, assertCleanBuildOutput(), buildWithPush(), INDONESIAN_MARKERS, scripts(), SHARED_REGIONS, ADR-0064 (+21 more)

### Community 32 - "Release images and translation stamp tooling"
Cohesion: 0.13
Nodes (35): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+27 more)

### Community 33 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (38): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+30 more)

### Community 34 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 35 - "Storefront: shopping cart contract and client"
Cohesion: 0.12
Nodes (33): findVariantForSelection(), addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity() (+25 more)

### Community 36 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 37 - "L1 dated OSV database snapshot"
Cohesion: 0.08
Nodes (33): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+25 more)

### Community 38 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 39 - "Dev server routing & Daerah panel"
Cohesion: 0.12
Nodes (32): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), CSP, discoverCssPreloadPaths(), discoverShadowedHtmlPaths() (+24 more)

### Community 40 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 41 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 42 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 43 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.14
Nodes (30): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+22 more)

### Community 44 - "Storefront: text catalog"
Cohesion: 0.10
Nodes (24): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+16 more)

### Community 45 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 46 - "Release & changeset tooling"
Cohesion: 0.12
Nodes (31): CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody(), isChangesetFile(), parseChangeset(), validateChangeset(), atLeastAsSignificant(), BUMP_LEVELS (+23 more)

### Community 47 - "Booking order form script"
Cohesion: 0.17
Nodes (32): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), ambilKuotaBooking(), backToSearchHref(), focusHeading() (+24 more)

### Community 48 - "Order page rendering and account orders"
Cohesion: 0.11
Nodes (27): AkunPesananHalaman, ambilPesananAkunByKode(), createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, PESANAN_PHONE_KEY (+19 more)

### Community 49 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 50 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (25): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+17 more)

### Community 51 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.12
Nodes (27): gitLines(), gitRun(), gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep() (+19 more)

### Community 52 - "Local CI: L1 security layer"
Cohesion: 0.13
Nodes (25): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, adalahLockfile(), RunResult, describeL1Failure() (+17 more)

### Community 53 - "Storefront: Akun notifikasi"
Cohesion: 0.17
Nodes (29): adalah404(), ambilPemberitahuan(), cabutPerangkatLain(), matikanPerangkatIni(), pushDidukungPeramban(), consentVersionForPage(), isGrantedUnderPageText(), petakanGalat() (+21 more)

### Community 54 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 55 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 56 - "Template init: CLI and colour"
Cohesion: 0.15
Nodes (23): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults(), BOOLEAN_FLAGS (+15 more)

### Community 57 - "Storefront: popular-content analytics"
Cohesion: 0.10
Nodes (17): toDatetimeAttr(), fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath() (+9 more)

### Community 58 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (26): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), bacaCatatanVerifikasi() (+18 more)

### Community 59 - "Redirect rule parser"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 60 - "News rubric pages and profile navigation"
Cohesion: 0.12
Nodes (23): StaticPageSummary, flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), selectNavUtamaRubrik(), getPrimaryNav(), insertAfter() (+15 more)

### Community 61 - "Account address book"
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 62 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 63 - "Theme colors and app icons"
Cohesion: 0.16
Nodes (17): getSiteTheme(), iconInitial(), renderIconPng(), ICON_FILES, IconName, renderSiteIcon(), contrastingForeground(), contrastRatio() (+9 more)

### Community 64 - "Storefront: Akun privasi"
Cohesion: 0.18
Nodes (20): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+12 more)

### Community 65 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 66 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 67 - "template:init rewriters"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 68 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 69 - "Storefront test servers and stub lifecycle"
Cohesion: 0.13
Nodes (16): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, buildAndServe(), BuildAndServeOptions, BuiltSite, ADR-0007, globalSetup() (+8 more)

### Community 70 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 71 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 72 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 73 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 74 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 75 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 76 - "Storefront: footer and install-app prompt"
Cohesion: 0.15
Nodes (9): rubrikColumn, year, SEARCH_SURFACE, detectInstallState(), INSTALL_HELP_PATH, InstallEnvironment, InstallState, isInstallHelpEnabled() (+1 more)

### Community 77 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 78 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 79 - "Release publishing and notes"
Cohesion: 0.25
Nodes (15): readFileIfPresent(), gitRunInherit(), computeLatestFlag(), runCapture(), runCaptureOrThrow(), highestTag(), isValidTag(), matchesOwnRelease() (+7 more)

### Community 80 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 81 - "Consumer contract: the root gate's own tests"
Cohesion: 0.12
Nodes (19): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+11 more)

### Community 82 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 83 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 84 - "Obsidian export tool tests"
Cohesion: 0.12
Nodes (13): ADR-0042, cleanup, run(), SCRIPT, cleanup, run(), SCRIPT, GOOD (+5 more)

### Community 85 - "Local CI: leg definitions and derived product"
Cohesion: 0.17
Nodes (14): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+6 more)

### Community 86 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 87 - "Storefront: push stub for builds"
Cohesion: 0.12
Nodes (15): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub(), maskEndpoint(), ADR-0048, ADR-0064, PURPOSES (+7 more)

### Community 88 - "News feed and article list endpoints"
Cohesion: 0.14
Nodes (15): BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), getPosts(), renderBeritaRssXml(), GET(), prerender (+7 more)

### Community 89 - "First-party analytics beacon"
Cohesion: 0.20
Nodes (13): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+5 more)

### Community 90 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 91 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 92 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 93 - "Production compose tests"
Cohesion: 0.14
Nodes (13): ADR-0019, ADR-0067, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc (+5 more)

### Community 94 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 95 - "Bun-only scanners"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 96 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 97 - "Gates: Data pribadi config"
Cohesion: 0.18
Nodes (14): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+6 more)

### Community 98 - "Deploy preflight checks"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 99 - "Version mirror checks"
Cohesion: 0.19
Nodes (14): applyMirrorPlan(), findMirrorMismatches(), loadMirrors(), locate(), MIRRORS_CONFIG_PATH, parseMirrorConfig(), planMirrors(), dirs (+6 more)

### Community 100 - "Storefront: CMS origin and analytics script"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 101 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 102 - "Changelog parsing and release notes"
Cohesion: 0.19
Nodes (10): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), run(), SCRIPT, WORKFLOWS_DIR (+2 more)

### Community 103 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 104 - "Bun-only deployment manifest tests"
Cohesion: 0.13
Nodes (12): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, pkg, REPO_ROOT (+4 more)

### Community 105 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 106 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 107 - "Storefront: build locale configuration"
Cohesion: 0.25
Nodes (11): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), DEFAULT_SITE_LOCALE, isSiteLocale(), resolveSiteLocale(), SITE_LOCALE (+3 more)

### Community 108 - "Built profile assertions"
Cohesion: 0.13
Nodes (11): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, run (+3 more)

### Community 109 - "Storefront: environment and API client"
Cohesion: 0.18
Nodes (9): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY, entries, links (+1 more)

### Community 110 - "Personal-data audit configuration"
Cohesion: 0.13
Nodes (14): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, NATIONAL_ID_PATTERN (+6 more)

### Community 111 - "Release backlog audit"
Cohesion: 0.14
Nodes (8): dated, oldest, pending, reporter, todayIso, formatReport(), SCRIPT_DIRS, scripts

### Community 112 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 113 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 114 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 115 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 116 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 117 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 118 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 119 - "Consumer contract: schema reference collection"
Cohesion: 0.24
Nodes (13): asSet(), browserKeysOf(), collectRefs(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS (+5 more)

### Community 120 - "template:init removals and cleanup plan"
Cohesion: 0.26
Nodes (10): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, buildPlan(), isDir(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES (+2 more)

### Community 121 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 122 - "Storefront theme and brand tokens"
Cohesion: 0.24
Nodes (9): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), IconSpec, renderIconPixels() (+1 more)

### Community 123 - "Newsletter form tests"
Cohesion: 0.17
Nodes (6): FakeButton, FakeInput, FakeStatus, Listener, pending, requests

### Community 124 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 125 - "CSP media origins"
Cohesion: 0.29
Nodes (9): buildCsp(), sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002, FIXTURE_DIRS (+1 more)

### Community 126 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (3): SiteLocale, aktifkanPerangkat(), PortPeramban

### Community 127 - "Storefront: theme tokens and colours"
Cohesion: 0.25
Nodes (8): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), tenantCode(), ThemeColors, FIXTURE_CSS, ADR-0009

### Community 128 - "Product structured data"
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, CommerceProductVariant, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 129 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 130 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 131 - "Storefront: accessibility CSS tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 132 - "Template gates and test scope"
Cohesion: 0.27
Nodes (5): ADR-0018, canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 133 - "E2E ports and global setup entry"
Cohesion: 0.33
Nodes (5): api(), register(), Sesi, PREVIEW_PORT, STUB_PORT

### Community 134 - "Storefront: product index filter"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 135 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 136 - "Obsidian export tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 137 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 138 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 139 - "Root dependency overrides"
Cohesion: 0.25
Nodes (8): overrides, css-what, domutils, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 140 - "Security leg and audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 141 - "Bun-only Dockerfile stage checks"
Cohesion: 0.46
Nodes (8): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), isPinnedTag(), pinViolations()

### Community 142 - "Knowledge graph audit tests"
Cohesion: 0.29
Nodes (4): cleanup, fixture(), run(), SCRIPT

### Community 143 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 144 - "Toolchain: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 145 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 146 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 147 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 148 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 149 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 150 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 151 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 153 - "Compose Bun-only violations"
Cohesion: 0.50
Nodes (5): token(), composeViolations(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 154 - "Missing contact fallback test"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 156 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 158 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 159 - "Storefront build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 160 - "Read-aloud build test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 166 - "Toolchain version tests"
Cohesion: 0.50
Nodes (3): orchestrate, pkg, VERSION

### Community 167 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1142 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1137 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Subtree-write guard tests`, `Dependency freshness report tooling`, `Template gates and test scope`, `L1 runner: ecosystem detection, linters and gate`, `Obsidian export tests`, `Security leg and audit exceptions`, `L1 tool installer and signature verification`, `Knowledge graph audit tests`, `Booking build smoke test`, `Social meta build smoke test`, `Local CI: orchestration, fork and commit statuses`, `Local CI: step execution and leg runners`, `L1 Bandit and PHPStan pinned install`, `Missing contact fallback test`, `Sidebar build smoke test`, `Gates: Audit data pribadi`, `Graph-update tool (knowledge:graph:update)`, `Shared profile-route test harness`, `Read-aloud build test`, `Storefront build id writer`, `Release images and translation stamp tooling`, `Seed-profile validation tests`, `Shadowed path server test`, `Local CI: process execution, L1 layer and baselines`, `Local CI: disposable worktrees and sweep`, `Local CI: OpenGrep runner`, `Storefront test servers and stub lifecycle`, `Gate: agent-instruction audit`, `Release publishing and notes`, `Obsidian export tool tests`, `Deploy preflight checks`, `Version mirror checks`, `Storefront tests: commerce isolation of berita and landing`, `Changelog parsing and release notes`, `Repo: Package`, `MySQL dump reader`, `Storefront: build locale configuration`, `BPS table row fixtures`, `Deploy scenario test harness`?**
  _High betweenness centrality (0.303) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale configuration` to `Storefront build-id and stub lifecycle`, `Storefront: push stub for builds`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Why does `removeTempTree()` connect `Obsidian export tool tests` to `Subtree-write guard tests`, `Template gates and test scope`, `Obsidian export tests`, `Security leg and audit exceptions`, `Knowledge graph audit tests`, `Local CI: run lock`, `Local CI: step execution and leg runners`, `Gates: Audit data pribadi`, `Local CI: SAST rules and lock`, `Seed-profile validation tests`, `Translation mirror checks and stamping`, `Local CI: disposable worktrees and sweep`, `Template init: CLI and colour`, `Local CI: OpenGrep runner`, `Gate: agent-instruction audit`, `Consumer contract: the root gate's own tests`, `Production compose tests`, `Version mirror checks`, `Changelog parsing and release notes`, `Deploy scenario test harness`, `CSP media origins`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1142 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.045847293246341035 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.04417773237997957 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._