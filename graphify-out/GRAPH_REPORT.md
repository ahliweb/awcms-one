# Graph Report - .  (2026-12-25)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4514 nodes · 10834 edges · 181 communities (165 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 81 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a58fad2f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Storefront: article view, dates and archive
- Consumer contract: operations and schema slice
- Booking contract and account reservations
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront dev stub server (awcms API)
- Dev server routing & Daerah panel
- Storefront: marketing catalogue and site profile
- Gate: document audit
- Release tool, changesets and changelog
- L1 tool installer and signature verification
- L1 runner: ecosystem detection, linters and gate
- Storefront: route registry
- Storefront: Akun klien
- Storefront: accessibility preferences panel
- Storefront: shop client and region select
- Storefront: regions and partner institutions
- Affiliate account page script
- Stored customer session and its clients
- Build profiles and web manifest
- Storefront media resolution and page loading
- Single-flight guard and account messages
- Repo: Scripts
- First-party analytics beacon
- Site build-profile config
- Static page & portable text rendering
- News and video detail pages
- Order page script and refusals
- L1 Bandit and PHPStan pinned install
- Local CI: step execution and leg runners
- Knowledge-graph gate (audit:graf)
- Push enrolment and sign-out flow
- Storefront customer push
- Gates: Audit data pribadi
- Share-row (bagikan) tests
- Storefront: shopping cart contract and client
- Customer session & wishlist sync
- Local CI: SAST rules and lock
- Seed-profile validation tests
- Dependency freshness report tooling
- Blog & ad-placement fetch helpers
- Storefront: notification settings page
- Release images and translation stamp tooling
- Checkout region & courier lookups
- Booking order form script
- Commerce catalog wire types
- Storefront build-id and stub lifecycle
- Translation mirror checks and stamping
- Storefront: text catalog
- Template init: CLI and colour
- Checkout: phone, region and points input
- Storefront: build canary
- E2E accessibility and responsive specs
- template:init rewrite plan
- DNS manifest: CLI tests and fakes
- Local CI: process execution, L1 layer and baselines
- Obsidian export tool tests
- Storefront: news and profile navigation
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Dependency freshness: image references and report
- Local CI: disposable worktrees and sweep
- Gate: Bun-only scan and runtime entrypoints
- Root tests: Fixture skema
- CMS API fetch client
- Single-flight form guard
- Booking e2e helpers
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Local CI: L1 security layer
- Compose jobs: secrets per job test
- L1 dated OSV database snapshot
- Storefront: theme tokens and color contrast
- E2E global setup
- Local CI: orchestration, fork and commit statuses
- DNS manifest: command line
- Storefront: search listing client
- Sitemap XML rendering
- Obsidian export tool
- Local CI: leg definitions and derived product
- DNS manifest: plan diff
- Ad popup widget
- Lockfile consistency check
- Astro profile route injection
- PWA web manifest
- Storefront: site config, feeds and sitemap sources
- Local CI: status posting and toolchain version tests
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Legacy importer tests
- Local CI: watcher and recorded results
- Gate: Bun-only text scanner
- Scanner Signature Verification Tests
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- E2E ports and global setup entry
- Build id writer, graph gate test and analytics build test
- Account address book
- Storefront: product listing script
- Production compose tests
- Gate: Bun-only deployment manifests test
- Dependency freshness: drift classes and held-back entries
- Release publishing and notes
- Push stub and consent language test
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Storefront: build locale and push stub
- Storefront: most-read articles from analytics
- BPS table row fixtures
- Deploy scenario test harness
- OpenGrep report parsing
- Storefront package.json manifest
- Product page variant selection script
- Browser test build and server
- Storefront type-check settings and catalog build test
- Base tsconfig compiler options
- Deploy shell common library
- Storefront: enrolling a device for push
- Customer push device and status contract
- Storefront package scripts
- kontrak package manifest
- Git helper and release publishing
- Secret redaction in logs
- Subtree-write guard tests
- Product and category structured data
- Accessibility style sheet test
- Catalog price and search filter
- Single-flight contract test
- Storefront tsconfig compiler options
- Production job-runner script
- Root dependency overrides
- Gate scope of template:init
- Push-only service worker click handling
- No-prerender guard tests
- Local CI: dependency audit exceptions
- News search page script
- Contract import-direction test
- Local CI: Bun version pin
- Local CI: run lock
- Gate: Bun-only Dockerfile stages
- Booking build smoke test
- Gate: Bun-only compose services
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Promo popup script
- Contact fallback and institution logo build tests
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Bun runtime smoke script test
- Local CI: ad-hoc database suite list
- Env-example coverage test
- Graph update tool and read-aloud build test
- Document cleanup of template:init
- Account dashboard build test
- Share row build test
- Read-aloud build test
- Footer contrast tests
- Institution logo build test
- Lynx direction doc test
- Bun runtime image smoke
- Dependency freshness: image tag drift
- Push error texts
- E2E: double tap on sign-up
- Payment gateway build test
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
1. `bun` - 88 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 55 edges
4. `scripts` - 55 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `TokoApiError` - 37 edges
9. `authHeader()` - 37 edges
10. `denganPembersihanSesi()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `run()` --references--> `bun`  [EXTRACTED]
  tools/knowledge-graph-update.mjs → package.json
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts
- `launcherViolations()` --indirect_call--> `token()`  [INFERRED]
  tests/support/bun-only-scan.mjs → apps/storefront/tests/e2e/a11y-panel.e2e.ts
- `packageScriptViolations()` --indirect_call--> `token()`  [INFERRED]
  tests/support/bun-only-scan.mjs → apps/storefront/tests/e2e/a11y-panel.e2e.ts
- `fixtureTree()` --references--> `bun`  [EXTRACTED]
  tests/audit-data-pribadi.test.mjs → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (181 total, 16 thin omitted)

### Community 0 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (72): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+64 more)

### Community 1 - "Consumer contract: operations and schema slice"
Cohesion: 0.05
Nodes (83): ADR-0024, breaksFor(), bundle, clone(), currentSlice(), find(), frozen, ADR-0058 (+75 more)

### Community 2 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (77): labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan(), catatanPembayaran() (+69 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (71): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+63 more)

### Community 6 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 7 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.05
Nodes (56): CSP_NEEDS, getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+48 more)

### Community 8 - "Gate: document audit"
Cohesion: 0.05
Nodes (65): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+57 more)

### Community 9 - "Release tool, changesets and changelog"
Cohesion: 0.05
Nodes (59): ADR-0023, dated, oldest, pending, reporter, todayIso, changelogSection(), findChangelogHeadings() (+51 more)

### Community 10 - "L1 tool installer and signature verification"
Cohesion: 0.06
Nodes (67): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, ADR-0062, serveSignatureFile(), sha256Text() (+59 more)

### Community 11 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 12 - "Storefront: route registry"
Cohesion: 0.08
Nodes (29): rubrikColumn, year, SEARCH_SURFACE, ROUTES, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD, fetchSiteIdentity() (+21 more)

### Community 13 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (62): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+54 more)

### Community 14 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (47): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+39 more)

### Community 15 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (58): KetersediaanMenginap, KuotaBooking, labelZonaWaktu(), tanggalLokal(), TawaranBooking, formatPrice(), PRICE_FORMATTER, ADR-0003 (+50 more)

### Community 16 - "Storefront: regions and partner institutions"
Cohesion: 0.06
Nodes (49): socialIcons, tokoAktif, daerahActive, STATIC_PAGE_SLUGS, getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug() (+41 more)

### Community 17 - "Affiliate account page script"
Cohesion: 0.06
Nodes (57): AfiliasiKomisiHalaman, mintaKode(), OtpChannel, UlasanAkun, buildWhatsappAccountMessage(), buildWhatsappUrl(), ADR-0003, ADR-0007 (+49 more)

### Community 18 - "Stored customer session and its clients"
Cohesion: 0.07
Nodes (47): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+39 more)

### Community 19 - "Build profiles and web manifest"
Cohesion: 0.06
Nodes (41): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+33 more)

### Community 20 - "Storefront media resolution and page loading"
Cohesion: 0.07
Nodes (40): AwcmsApiError, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin(), isExpectedRefusal() (+32 more)

### Community 21 - "Single-flight guard and account messages"
Cohesion: 0.08
Nodes (39): buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid(), NAMA_HEADER_KUNCI, PengelolaKunci (+31 more)

### Community 22 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 23 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 24 - "Site build-profile config"
Cohesion: 0.09
Nodes (37): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+29 more)

### Community 25 - "Static page & portable text rendering"
Cohesion: 0.07
Nodes (45): BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), renderBeritaRssXml(), toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap() (+37 more)

### Community 26 - "News and video detail pages"
Cohesion: 0.08
Nodes (38): absoluteUrl(), ResolvedMedia, getRelatedPosts(), PostDetail, ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas() (+30 more)

### Community 27 - "Order page script and refusals"
Cohesion: 0.08
Nodes (41): AkunPesananHalaman, ambilPesananAkunByKode(), Percakapan, PercakapanHalaman, PESAN_KONFLIK_KUNCI, loadFailureText(), WORDED, createPesananRenderer() (+33 more)

### Community 28 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (45): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+37 more)

### Community 29 - "Local CI: step execution and leg runners"
Cohesion: 0.14
Nodes (35): HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups (+27 more)

### Community 30 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 31 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (29): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru, infoDari() (+21 more)

### Community 32 - "Storefront customer push"
Cohesion: 0.09
Nodes (37): PUSH_WORKER_SCOPE, DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama() (+29 more)

### Community 33 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (37): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+29 more)

### Community 34 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 35 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (29): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+21 more)

### Community 36 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 37 - "Local CI: SAST rules and lock"
Cohesion: 0.10
Nodes (37): COMMIT, dirs, fixture(), ADR-0060, put(), temp(), writeRules(), main() (+29 more)

### Community 38 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 39 - "Dependency freshness report tooling"
Cohesion: 0.10
Nodes (38): argValue(), collectAdvisories(), collectBun(), collectImageRefs(), collectImages(), collectOutdated(), collectOverrides(), COMPOSE_FILES (+30 more)

### Community 40 - "Blog & ad-placement fetch helpers"
Cohesion: 0.09
Nodes (28): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+20 more)

### Community 41 - "Storefront: notification settings page"
Cohesion: 0.14
Nodes (34): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+26 more)

### Community 42 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 43 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 44 - "Booking order form script"
Cohesion: 0.16
Nodes (34): buatHoldAktif(), MetodeBayarBooking, ParamPesan, pengumumanAmbang(), pesanGalatBooking(), sidikPermintaan(), ambilKuotaBooking(), backToSearchHref() (+26 more)

### Community 45 - "Commerce catalog wire types"
Cohesion: 0.08
Nodes (29): assertNeverProductStatus(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage (+21 more)

### Community 46 - "Storefront build-id and stub lifecycle"
Cohesion: 0.10
Nodes (17): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+9 more)

### Community 47 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (27): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+19 more)

### Community 48 - "Storefront: text catalog"
Cohesion: 0.11
Nodes (22): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+14 more)

### Community 49 - "Template init: CLI and colour"
Cohesion: 0.14
Nodes (26): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), pruneAllowList(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+18 more)

### Community 50 - "Checkout: phone, region and points input"
Cohesion: 0.14
Nodes (26): bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun, keepDigitsAndLeadingPlus(), previewIndonesianPhone() (+18 more)

### Community 51 - "Storefront: build canary"
Cohesion: 0.08
Nodes (28): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+20 more)

### Community 52 - "E2E accessibility and responsive specs"
Cohesion: 0.08
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 53 - "template:init rewrite plan"
Cohesion: 0.16
Nodes (25): ADR-0018, requiredRewriteTargets(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES, OLD_LAYOUT_SEED_DATA_FILES, extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE (+17 more)

### Community 54 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 55 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.18
Nodes (24): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+16 more)

### Community 56 - "Obsidian export tool tests"
Cohesion: 0.09
Nodes (18): ADR-0042, cleanup, run(), SCRIPT, cleanup, run(), SCRIPT, buildFixture() (+10 more)

### Community 57 - "Storefront: news and profile navigation"
Cohesion: 0.13
Nodes (23): StaticPageSummary, flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), selectNavUtamaRubrik(), getPrimaryNav() (+15 more)

### Community 58 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 59 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 60 - "Dependency freshness: image references and report"
Cohesion: 0.11
Nodes (24): AuditAdvisory, AuditReport, BunPinData, cell(), Disposition, DriftLevel, FreshnessManifest, HeldBackEntry (+16 more)

### Community 61 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.14
Nodes (21): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid, DEFAULT_MAX_AGE_MS (+13 more)

### Community 62 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 63 - "Root tests: Fixture skema"
Cohesion: 0.13
Nodes (20): bundle, ADR-0058, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+12 more)

### Community 64 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 65 - "Single-flight form guard"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 66 - "Booking e2e helpers"
Cohesion: 0.12
Nodes (15): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+7 more)

### Community 67 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 68 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 69 - "Local CI: L1 security layer"
Cohesion: 0.20
Nodes (20): adalahLockfile(), RunResult, describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult (+12 more)

### Community 70 - "Compose jobs: secrets per job test"
Cohesion: 0.11
Nodes (22): blankedFrom(), DOCUMENTED, envFileWith(), everyName, expectedBlanks(), FULL_ENV_FILE, GLOBAL, grants (+14 more)

### Community 71 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 72 - "Storefront: theme tokens and color contrast"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 73 - "E2E global setup"
Cohesion: 0.15
Nodes (17): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+9 more)

### Community 74 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.21
Nodes (16): FORMS, main(), parseArgs(), main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), isFromFork() (+8 more)

### Community 75 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 76 - "Storefront: search listing client"
Cohesion: 0.16
Nodes (16): labelClassName(), paginateProdukIndex(), ProdukIndexEntry, GET(), prerender, emptyState, grid, heading (+8 more)

### Community 77 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 78 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 79 - "Local CI: leg definitions and derived product"
Cohesion: 0.16
Nodes (15): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+7 more)

### Community 80 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 81 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 82 - "Lockfile consistency check"
Cohesion: 0.15
Nodes (16): isBelow(), overriddenPackage(), requestsHeldBack(), stripTrailingCommas(), REPO, ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces() (+8 more)

### Community 83 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 84 - "PWA web manifest"
Cohesion: 0.15
Nodes (15): run, { values }, resolveSiteProfile(), SITE_PROFILE, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID (+7 more)

### Community 85 - "Storefront: site config, feeds and sitemap sources"
Cohesion: 0.15
Nodes (14): SITEMAP_SOURCES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, mergeSiteIdentity(), parseSocialLinks(), KATALOG_SITEMAP_SOURCE_NAMES (+6 more)

### Community 86 - "Local CI: status posting and toolchain version tests"
Cohesion: 0.15
Nodes (14): ADR-0021, WORKFLOWS_DIR, orchestrate, pkg, VERSION, RepoRef, OrchestrateOptions, OrchestrateResult (+6 more)

### Community 87 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 88 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 89 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 90 - "Local CI: watcher and recorded results"
Cohesion: 0.27
Nodes (14): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ghApiJson(), ciDefinitionHash(), listFilesRecursive() (+6 more)

### Community 91 - "Gate: Bun-only text scanner"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 92 - "Scanner Signature Verification Tests"
Cohesion: 0.18
Nodes (14): trustedRootDariPin(), blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji() (+6 more)

### Community 93 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 94 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 95 - "E2E ports and global setup entry"
Cohesion: 0.17
Nodes (8): api(), register(), Sesi, LOOKUPS, openOrderCancelledElsewhere(), reviewOrder(), PREVIEW_PORT, STUB_PORT

### Community 96 - "Build id writer, graph gate test and analytics build test"
Cohesion: 0.13
Nodes (10): buildId, OUT_PATH, resolveBuildId(), canSpawnBun(), runBuild(), bun, cleanup, fixture() (+2 more)

### Community 97 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 98 - "Storefront: product listing script"
Cohesion: 0.17
Nodes (16): ProductSort, ProdukIndexFilter, applyAndRender(), countEl, emptyState, form, grid, isProductSort() (+8 more)

### Community 99 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 100 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 101 - "Dependency freshness: drift classes and held-back entries"
Cohesion: 0.21
Nodes (15): fixture(), FIXTURES, HOLD, json(), assignDispositions(), buildManifest(), buildOverrideRow(), classifyDrift() (+7 more)

### Community 102 - "Release publishing and notes"
Cohesion: 0.29
Nodes (12): buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag(), lowerCaseOwnerRepo() (+4 more)

### Community 103 - "Push stub and consent language test"
Cohesion: 0.15
Nodes (12): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, HasilAktifkan (+4 more)

### Community 104 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 105 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 106 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 107 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 108 - "Storefront: build locale and push stub"
Cohesion: 0.25
Nodes (11): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), DEFAULT_SITE_LOCALE, isSiteLocale(), resolveSiteLocale(), SITE_LOCALE (+3 more)

### Community 109 - "Storefront: most-read articles from analytics"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 110 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 111 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 112 - "OpenGrep report parsing"
Cohesion: 0.26
Nodes (13): SAST_RULE_ID_PREFIX, BLIND_SPOTS, EngineError, fatalReason(), isInRulesDir(), isUnfinished(), normalizeRuleId(), OpengrepReport (+5 more)

### Community 113 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 114 - "Product page variant selection script"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 115 - "Browser test build and server"
Cohesion: 0.24
Nodes (9): buildAndServe(), BuildAndServeOptions, BuiltSite, ADR-0007, globalSetup(), startServer(), STUB_READY_LINE, StubHandle (+1 more)

### Community 116 - "Storefront type-check settings and catalog build test"
Cohesion: 0.15
Nodes (8): canSpawnBun(), compilerOptions, baseUrl, types, extends, astro/tsconfigs/strict, bun, ../../packages/config/tsconfig.base.json

### Community 117 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 118 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 119 - "Storefront: enrolling a device for push"
Cohesion: 0.24
Nodes (4): SiteLocale, aktifkanPerangkat(), PortPeramban, petakanGalatPeramban()

### Community 120 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 121 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 122 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 123 - "Git helper and release publishing"
Cohesion: 0.38
Nodes (8): readFileIfPresent(), gitRun(), gitRunInherit(), fail(), log(), main(), parseArgs(), resolveToken()

### Community 124 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 125 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 126 - "Product and category structured data"
Cohesion: 0.33
Nodes (6): CommerceCategory, CommerceProduct, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 127 - "Accessibility style sheet test"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 128 - "Catalog price and search filter"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 129 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 130 - "Storefront tsconfig compiler options"
Cohesion: 0.22
Nodes (9): paths, @i18n/catalog, @profil/beranda, @profil/shop-account-script, @profil/shop-header-scripts, ./src/i18n/id/index.ts, ./src/profil/toko/Beranda.astro, ./src/profil/toko/ShopAccountScript.astro (+1 more)

### Community 131 - "Production job-runner script"
Cohesion: 0.36
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 132 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml@<1.9.0 (+1 more)

### Community 133 - "Gate scope of template:init"
Cohesion: 0.31
Nodes (4): canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 134 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 135 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 136 - "Local CI: dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 137 - "News search page script"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 138 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 139 - "Local CI: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 140 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 141 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 142 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 143 - "Gate: Bun-only compose services"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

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

### Community 148 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 149 - "Contact fallback and institution logo build tests"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 151 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 152 - "Bun runtime smoke script test"
Cohesion: 0.40
Nodes (4): GOOD, REPO_ROOT, SCRIPT, smoke()

### Community 153 - "Local CI: ad-hoc database suite list"
Cohesion: 0.60
Nodes (3): CMS, AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite()

### Community 155 - "Graph update tool and read-aloud build test"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 156 - "Document cleanup of template:init"
Cohesion: 0.50
Nodes (4): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL

### Community 158 - "Share row build test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 159 - "Read-aloud build test"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 161 - "Institution logo build test"
Cohesion: 0.50
Nodes (3): ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 164 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 165 - "Dependency freshness: image tag drift"
Cohesion: 0.67
Nodes (4): analyzeHubTags(), classifyTagDrift(), compareParts(), pickNewestTag()

### Community 166 - "Push error texts"
Cohesion: 1.00
Nodes (3): PushErrorsCatalog, lamaTunggu(), petakanGalat()

## Knowledge Gaps
- **1170 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1165 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Build id writer, graph gate test and analytics build test` to `Gate scope of template:init`, `Gate: document audit`, `Release tool, changesets and changelog`, `L1 tool installer and signature verification`, `L1 runner: ecosystem detection, linters and gate`, `Local CI: dependency audit exceptions`, `Booking build smoke test`, `Social meta build smoke test`, `Contact fallback and institution logo build tests`, `Sidebar build smoke test`, `Site build-profile config`, `Bun runtime smoke script test`, `Graph update tool and read-aloud build test`, `L1 Bandit and PHPStan pinned install`, `Account dashboard build test`, `Share row build test`, `Read-aloud build test`, `Local CI: step execution and leg runners`, `Institution logo build test`, `Gates: Audit data pribadi`, `Seed-profile validation tests`, `Dependency freshness report tooling`, `Payment gateway build test`, `Release images and translation stamp tooling`, `Storefront build-id and stub lifecycle`, `Local CI: process execution, L1 layer and baselines`, `Obsidian export tool tests`, `Local CI: disposable worktrees and sweep`, `Local CI: orchestration, fork and commit statuses`, `Local CI: watcher and recorded results`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `Storefront: build locale and push stub`, `BPS table row fixtures`, `Deploy scenario test harness`, `Browser test build and server`, `Storefront type-check settings and catalog build test`, `Git helper and release publishing`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.306) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Build id writer, graph gate test and analytics build test`, `Push stub and consent language test`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Storefront: article view, dates and archive`, `Booking contract and account reservations`, `Storefront: shopping cart contract and client`, `Storefront: marketing catalogue and site profile`, `Blog & ad-placement fetch helpers`, `News search page script`, `Storefront: regions and partner institutions`, `Affiliate account page script`, `Build profiles and web manifest`, `Storefront: site config, feeds and sitemap sources`, `Site build-profile config`, `Storefront: news and profile navigation`, `News and video detail pages`, `Order page script and refusals`, `Static page & portable text rendering`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1170 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.044956140350877194 - nodes in this community are weakly interconnected._
- **Should `Consumer contract: operations and schema slice` be split into smaller, more focused modules?**
  _Cohesion score 0.050156739811912224 - nodes in this community are weakly interconnected._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.06259183073758448 - nodes in this community are weakly interconnected._