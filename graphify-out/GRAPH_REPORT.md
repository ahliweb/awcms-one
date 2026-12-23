# Graph Report - .  (2026-12-24)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4462 nodes · 10743 edges · 179 communities (166 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `be475d41`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Site build-profile config
- Storefront: article view, dates and archive
- Booking contract and account reservations
- Storefront: route registry
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront build-id and stub lifecycle
- Storefront: Akun klien
- L1 runner: ecosystem detection, linters and gate
- Storefront dev stub server (awcms API)
- Storefront: Masuk
- Storefront: marketing catalogue and site profile
- Storefront: accessibility preferences panel
- Storefront media resolution and page loading
- Storefront: shop client and region select
- Storefront: news and profile navigation
- Storefront: social meta and section pages
- Repo: Scripts
- Storefront: account pages, affiliate and reviews
- Local CI: step execution and leg runners
- Push enrolment and sign-out flow
- L1 tool installer and signature verification
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Storefront customer push
- Customer session & wishlist sync
- Share-row (bagikan) tests
- Local CI: SAST rules and lock
- Storefront: shopping cart contract and client
- Blog & ad-placement fetch helpers
- Local CI: disposable worktrees and sweep
- Stored customer session and its clients
- Order page script and refusals
- Commerce catalog wire types
- Storefront: notification settings page
- Local CI: process execution, L1 layer and baselines
- Dev server routing & Daerah panel
- Storefront: search listing client
- Checkout region & courier lookups
- Release images and translation stamp tooling
- Static page & portable text rendering
- Booking order form script
- Local CI Orchestrator, Statuses and Bun Pin
- Storefront: text catalog
- Single-flight guard and account messages
- Local CI: orchestration, fork and commit statuses
- Obsidian export tool tests
- Translation mirror checks and stamping
- Gate: document audit
- DNS manifest: CLI tests and fakes
- Seed-profile validation tests
- Storefront: build locale and push stub
- Storefront: permanent redirect rules
- E2E accessibility and responsive specs
- Gates: Audit data pribadi
- Release publishing and notes
- Account address book
- Local CI: OpenGrep runner
- PWA web manifest
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- template:init rewrite plan
- Booking e2e helpers
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- L1 dated OSV database snapshot
- First-party analytics beacon
- E2E global setup
- Gate: agent instruction files
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- Astro profile route injection
- Sitemap XML rendering
- Obsidian export tool
- DNS manifest: plan diff
- Storefront: accessibility CSS tests
- Ad popup widget
- Local CI: leg definitions and derived product
- Local CI: L1 security layer
- Storefront tsconfig compiler options
- Template init: CLI and colour
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Release: version and changeset parsing
- Release: folding changesets into a version
- Legacy importer tests
- Gate: Bun-only text scanner
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- Storefront: newsletter forms test
- Production compose tests
- Deploy preflight tool
- Gate: version mirrors across documents
- Gate: Bun-only deployment manifests test
- Scanner Signature Verification Tests
- Storefront: analytics loader and CMS origin
- Storefront: build canary
- Storefront tests: commerce isolation of berita and landing
- Release: changelog section reader
- Personal-data audit configuration
- Repo: Package
- Compose jobs: secrets per job test
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Gate: personal-data audit tests
- BPS table row fixtures
- Deploy scenario test harness
- Storefront package.json manifest
- Storefront: media origins in the content policy
- Product Detail Script
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Template init: argument parser and colours
- Customer push device and status contract
- Consumer contract: schema reference collection
- Document cleanup of template:init
- Storefront package scripts
- Social meta build smoke test
- kontrak package manifest
- Secret redaction in logs
- Subtree-write guard tests
- Product structured data
- Storefront: enrolling a device for push
- Push configuration and enrolment guard
- Order page rendering and account orders
- E2E ports and global setup entry
- Storefront: product index filter
- Single-flight contract test
- Root dependency overrides
- Gate: waiting changesets audit
- Obsidian export: vault content tests
- Storefront Contract Browser-Call Scan
- Storefront Contract Checks
- Push-only service worker click handling
- No-prerender guard tests
- E2E: refused orders in the checkout
- Dated dependency audit exceptions
- Storefront: latest news on the shop pages
- Production job-runner script
- Contract import-direction test
- Gate: Bun-only Dockerfile stages
- Storefront Contract Command
- Booking build smoke test
- Gate: Bun-only compose services
- Stale-phrase prose check
- packages/config manifest
- Gate: script standards and reporter
- packages/gerbang manifest
- Promo popup script
- Storefront: contact fallback test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Knowledge graph update tool
- Storefront: build id writer
- Product label styles
- Footer contrast tests
- Lynx direction doc test
- Bun runtime image smoke
- Gate scope of template:init
- Storefront: video facade script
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
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `run()` --references--> `bun`  [EXTRACTED]
  tools/knowledge-graph-update.mjs → package.json
- `listMirrors()` --indirect_call--> `isMirrorInScope()`  [INFERRED]
  tools/docs-i18n-stamp.mjs → packages/gerbang/lib/docs-i18n-checks.mjs

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (179 total, 13 thin omitted)

### Community 0 - "Site build-profile config"
Cohesion: 0.04
Nodes (93): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, run (+85 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.03
Nodes (100): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+92 more)

### Community 2 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (94): CONFIG, createBookingStub(), labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi() (+86 more)

### Community 3 - "Storefront: route registry"
Cohesion: 0.06
Nodes (39): socialIcons, tokoAktif, FOOTER_PAGE_LINKS, SEARCH_SURFACE, ROUTES, StaticPageSummary, getStoreSettings(), ComposedSiteIdentity (+31 more)

### Community 4 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 5 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 6 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 7 - "Storefront build-id and stub lifecycle"
Cohesion: 0.06
Nodes (41): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+33 more)

### Community 8 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (64): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+56 more)

### Community 9 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 10 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (66): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+58 more)

### Community 11 - "Storefront: Masuk"
Cohesion: 0.05
Nodes (57): OtpChannel, Percakapan, PercakapanHalaman, buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga (+49 more)

### Community 12 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.05
Nodes (49): getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+41 more)

### Community 13 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 14 - "Storefront media resolution and page loading"
Cohesion: 0.06
Nodes (49): SITE_PROFILE_ENV, fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath() (+41 more)

### Community 15 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (53): KetersediaanMenginap, KuotaBooking, TawaranBooking, cartOrderedText(), orderRefusalText(), TEXTS, bacaPoinInput(), bolehPakaiPoin() (+45 more)

### Community 16 - "Storefront: news and profile navigation"
Cohesion: 0.06
Nodes (51): rubrikColumn, year, daerahActive, getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList() (+43 more)

### Community 17 - "Storefront: social meta and section pages"
Cohesion: 0.07
Nodes (44): absoluteUrl(), DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, ResolvedMedia, mergeSiteIdentity(), parseSocialLinks() (+36 more)

### Community 18 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 19 - "Storefront: account pages, affiliate and reviews"
Cohesion: 0.07
Nodes (48): AfiliasiKomisiHalaman, UlasanAkun, buildWhatsappAccountMessage(), buildWhatsappCartMessage(), buildWhatsappUrl(), lineText(), ADR-0003, ADR-0007 (+40 more)

### Community 20 - "Local CI: step execution and leg runners"
Cohesion: 0.13
Nodes (36): CMS, HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), DEFAULT_KILL_GRACE_MS (+28 more)

### Community 21 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (32): SiteLocale, adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilAktifkan, HasilMatikan (+24 more)

### Community 22 - "L1 tool installer and signature verification"
Cohesion: 0.09
Nodes (45): Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), bacaPin(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+37 more)

### Community 23 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 24 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (41): EkosistemSiap, Konteks, BerkasPin, Pengunduh, PIN_BAWAAN, PinPaketPython, PinPhar, sha256Bytes() (+33 more)

### Community 25 - "Storefront customer push"
Cohesion: 0.09
Nodes (37): DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama(), kunciServerKeBytes() (+29 more)

### Community 26 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 27 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 28 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 29 - "Storefront: shopping cart contract and client"
Cohesion: 0.13
Nodes (34): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+26 more)

### Community 30 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (28): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+20 more)

### Community 31 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.09
Nodes (31): gitLines(), gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), sweep(), uid, canSpawn() (+23 more)

### Community 32 - "Stored customer session and its clients"
Cohesion: 0.12
Nodes (30): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+22 more)

### Community 33 - "Order page script and refusals"
Cohesion: 0.11
Nodes (30): AkunPesananHalaman, ambilPesananAkunByKode(), loadFailureText(), WORDED, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS (+22 more)

### Community 34 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (31): assertNeverProductStatus(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage (+23 more)

### Community 35 - "Storefront: notification settings page"
Cohesion: 0.14
Nodes (34): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+26 more)

### Community 36 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.13
Nodes (31): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+23 more)

### Community 37 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (31): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+23 more)

### Community 38 - "Storefront: search listing client"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 39 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 40 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+23 more)

### Community 41 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 42 - "Booking order form script"
Cohesion: 0.16
Nodes (34): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), pesanGalatBooking(), sidikPermintaan(), ambilKuotaBooking(), backToSearchHref(), focusHeading() (+26 more)

### Community 43 - "Local CI Orchestrator, Statuses and Bun Pin"
Cohesion: 0.11
Nodes (26): ADR-0021, PKG, FORMS, orchestrate, pkg, VERSION, main(), parseArgs() (+18 more)

### Community 44 - "Storefront: text catalog"
Cohesion: 0.09
Nodes (23): locale, shellLang, tags, pushErrors, push, locale, shellLang, tags (+15 more)

### Community 45 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (23): PenjagaTunggal, bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor() (+15 more)

### Community 46 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.14
Nodes (25): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), ghApiJson() (+17 more)

### Community 47 - "Obsidian export tool tests"
Cohesion: 0.07
Nodes (18): ADR-0002, ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run() (+10 more)

### Community 48 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (25): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+17 more)

### Community 49 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 50 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 51 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 52 - "Storefront: build locale and push stub"
Cohesion: 0.13
Nodes (21): ADR-0064, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+13 more)

### Community 53 - "Storefront: permanent redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 54 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 55 - "Gates: Audit data pribadi"
Cohesion: 0.12
Nodes (24): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+16 more)

### Community 56 - "Release publishing and notes"
Cohesion: 0.19
Nodes (20): readFileIfPresent(), gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), runCapture(), runCaptureOrThrow(), deriveImageTags() (+12 more)

### Community 57 - "Account address book"
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 58 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (24): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+16 more)

### Community 59 - "PWA web manifest"
Cohesion: 0.12
Nodes (20): SITE_PROFILE, DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors (+12 more)

### Community 60 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 61 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 62 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 63 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 64 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 65 - "template:init rewrite plan"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 66 - "Booking e2e helpers"
Cohesion: 0.12
Nodes (15): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+7 more)

### Community 67 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 68 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 69 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 70 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 71 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 72 - "E2E global setup"
Cohesion: 0.15
Nodes (17): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+9 more)

### Community 73 - "Gate: agent instruction files"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 74 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 75 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 76 - "Astro profile route injection"
Cohesion: 0.18
Nodes (17): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+9 more)

### Community 77 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 78 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 79 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 80 - "Storefront: accessibility CSS tests"
Cohesion: 0.16
Nodes (14): contrastingForeground(), contrastRatio(), isValidHexColor(), relativeLuminance(), WCAG_AA_TEXT_CONTRAST, GET(), prerender, ATTRIBUTE_SECTION (+6 more)

### Community 81 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 82 - "Local CI: leg definitions and derived product"
Cohesion: 0.17
Nodes (14): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+6 more)

### Community 83 - "Local CI: L1 security layer"
Cohesion: 0.22
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 84 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 85 - "Template init: CLI and colour"
Cohesion: 0.26
Nodes (14): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), pruneAllowList(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, missingRequired() (+6 more)

### Community 86 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 87 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 88 - "Release: version and changeset parsing"
Cohesion: 0.27
Nodes (15): CHANGESET_IMPACTS, CHANGESET_TYPES, isChangesetFile(), parseChangeset(), validateChangeset(), atLeastAsSignificant(), BUMP_LEVELS, bumpVersion() (+7 more)

### Community 89 - "Release: folding changesets into a version"
Cohesion: 0.11
Nodes (17): changesetBody(), apply, args, auditExit, body, changesetContent, commit, derivedLevel (+9 more)

### Community 90 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 91 - "Gate: Bun-only text scanner"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 92 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 93 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 94 - "Storefront: newsletter forms test"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 95 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 96 - "Deploy preflight tool"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 97 - "Gate: version mirrors across documents"
Cohesion: 0.19
Nodes (14): applyMirrorPlan(), findMirrorMismatches(), loadMirrors(), locate(), MIRRORS_CONFIG_PATH, parseMirrorConfig(), planMirrors(), dirs (+6 more)

### Community 98 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 99 - "Scanner Signature Verification Tests"
Cohesion: 0.20
Nodes (13): blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji(), sementara (+5 more)

### Community 100 - "Storefront: analytics loader and CMS origin"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 101 - "Storefront: build canary"
Cohesion: 0.19
Nodes (13): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+5 more)

### Community 102 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 103 - "Release: changelog section reader"
Cohesion: 0.19
Nodes (10): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), run(), SCRIPT, WORKFLOWS_DIR (+2 more)

### Community 104 - "Personal-data audit configuration"
Cohesion: 0.12
Nodes (15): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, MOBILE_PHONE_PATTERN (+7 more)

### Community 105 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 106 - "Compose jobs: secrets per job test"
Cohesion: 0.14
Nodes (14): grants, noWorkerTargets, OPS, REPO_ROOT, run(), RUN_JOB, scheduled, SCOPED (+6 more)

### Community 107 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 108 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 109 - "Gate: personal-data audit tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 110 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 111 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 112 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 113 - "Storefront: media origins in the content policy"
Cohesion: 0.24
Nodes (10): buildCsp(), CSP, sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002 (+2 more)

### Community 114 - "Product Detail Script"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 115 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 116 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 117 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 118 - "Template init: argument parser and colours"
Cohesion: 0.24
Nodes (11): applyColorDefaults(), BOOLEAN_FLAGS, FLAG_KEYS, PROFILES, REQUIRED_FLAGS, USAGE, validateFlags(), darken() (+3 more)

### Community 119 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 120 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 121 - "Document cleanup of template:init"
Cohesion: 0.26
Nodes (9): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, isDir(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES (+1 more)

### Community 122 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 123 - "Social meta build smoke test"
Cohesion: 0.20
Nodes (5): canSpawnBun(), headOf(), relLinks(), socialMeta(), canSpawnBun()

### Community 124 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 125 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 126 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 127 - "Product structured data"
Cohesion: 0.33
Nodes (6): CommerceCategory, CommerceProduct, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 128 - "Storefront: enrolling a device for push"
Cohesion: 0.31
Nodes (3): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban()

### Community 129 - "Push configuration and enrolment guard"
Cohesion: 0.29
Nodes (7): adaPenanda(), jagaPenandaPush(), isCustomerPushEnabled(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 130 - "Order page rendering and account orders"
Cohesion: 0.24
Nodes (5): Envelope, STOREFRONT_PATH_PREFIX, TokoApiError, tooManyRequestsText(), waitSeconds()

### Community 131 - "E2E ports and global setup entry"
Cohesion: 0.33
Nodes (5): api(), register(), Sesi, PREVIEW_PORT, STUB_PORT

### Community 132 - "Storefront: product index filter"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 133 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 134 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml (+1 more)

### Community 135 - "Gate: waiting changesets audit"
Cohesion: 0.22
Nodes (5): dated, oldest, pending, reporter, todayIso

### Community 136 - "Obsidian export: vault content tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 137 - "Storefront Contract Browser-Call Scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 138 - "Storefront Contract Checks"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 139 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 140 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 141 - "E2E: refused orders in the checkout"
Cohesion: 0.29
Nodes (3): LOOKUPS, openOrderCancelledElsewhere(), reviewOrder()

### Community 142 - "Dated dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 143 - "Storefront: latest news on the shop pages"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 144 - "Production job-runner script"
Cohesion: 0.52
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 145 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 146 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 147 - "Storefront Contract Command"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 148 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 149 - "Gate: Bun-only compose services"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 150 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 151 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 152 - "Gate: script standards and reporter"
Cohesion: 0.40
Nodes (3): formatReport(), SCRIPT_DIRS, scripts

### Community 153 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 154 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 155 - "Storefront: contact fallback test"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 156 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 158 - "Knowledge graph update tool"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 159 - "Storefront: build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 160 - "Product label styles"
Cohesion: 0.67
Nodes (3): labelClassName(), GET(), prerender

### Community 164 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 165 - "Gate scope of template:init"
Cohesion: 0.83
Nodes (3): run(), runFollowUpGates(), testScopeArgs()

## Knowledge Gaps
- **1146 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1141 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Site build-profile config`, `Dependency freshness report tooling`, `Obsidian export: vault content tests`, `L1 runner: ecosystem detection, linters and gate`, `Dated dependency audit exceptions`, `Booking build smoke test`, `Local CI: step execution and leg runners`, `L1 tool installer and signature verification`, `L1 Bandit and PHPStan pinned install`, `Storefront: contact fallback test`, `Knowledge graph update tool`, `Local CI: disposable worktrees and sweep`, `Storefront: build id writer`, `Local CI: process execution, L1 layer and baselines`, `Release images and translation stamp tooling`, `Local CI Orchestrator, Statuses and Bun Pin`, `Local CI: orchestration, fork and commit statuses`, `Obsidian export tool tests`, `Storefront: build locale and push stub`, `Release publishing and notes`, `Local CI: OpenGrep runner`, `Gate: agent instruction files`, `Deploy preflight tool`, `Gate: version mirrors across documents`, `Storefront tests: commerce isolation of berita and landing`, `Release: changelog section reader`, `Repo: Package`, `MySQL dump reader`, `Gate: personal-data audit tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Social meta build smoke test`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.286) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Site build-profile config`, `Storefront: article view, dates and archive`, `Stored customer session and its clients`, `Order page script and refusals`, `Booking contract and account reservations`, `Storefront: Masuk`, `Storefront: marketing catalogue and site profile`, `Storefront: news and profile navigation`, `Storefront: social meta and section pages`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1146 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Site build-profile config` be split into smaller, more focused modules?**
  _Cohesion score 0.03531003937007874 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.03349581302337208 - nodes in this community are weakly interconnected._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04707996406109614 - nodes in this community are weakly interconnected._