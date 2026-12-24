# Graph Report - .  (2026-12-24)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4470 nodes · 10756 edges · 174 communities (156 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ed2dfcbc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront: news and profile navigation
- Dev server routing & Daerah panel
- Release tool and version mirrors
- Tooling: Lib storefront consumer contract
- L1 runner: ecosystem detection, linters and gate
- Storefront dev stub server (awcms API)
- Storefront: Akun klien
- Build profiles and web manifest
- Storefront: Masuk
- Storefront: shop client and region select
- Storefront: route registry
- Stored customer session and its clients
- Commerce catalog wire types
- Site build-profile config
- Storefront: accessibility preferences panel
- Repo: Scripts
- Storefront: marketing catalogue and site profile
- Order page script and refusals
- Local CI: step execution and leg runners
- Storefront: shopping cart contract and client
- L1 tool installer and signature verification
- Storefront customer push
- Storefront build-id and stub lifecycle
- Knowledge-graph gate (audit:graf)
- Storefront build environment and analytics
- L1 Bandit and PHPStan pinned install
- Gates: Audit data pribadi
- Blog & ad-placement fetch helpers
- Storefront media resolution and page loading
- News and video detail pages
- Push enrolment and sign-out flow
- Share-row (bagikan) tests
- Customer session & wishlist sync
- Local CI: SAST rules and lock
- Storefront: search listing client
- Local CI: OpenGrep runner
- Seed-profile validation tests
- Obsidian export tool tests
- Checkout region & courier lookups
- Static page & portable text rendering
- Single-flight guard and account messages
- Storefront: notification settings page
- Translation mirror checks and stamping
- Storefront: text catalog
- Booking order form script
- Product page, prices and shop feed
- News layout and social metadata
- Bun command runners
- Template init: CLI and colour
- Local CI: process execution, L1 layer and baselines
- Gate: document audit
- DNS manifest: CLI tests and fakes
- template:init rewrite plan
- Storefront: build locale and push stub
- E2E accessibility and responsive specs
- Local CI: disposable worktrees and sweep
- Account address book
- Release images and translation stamp tooling
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- Single-flight form guard
- Booking e2e helpers
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Deploy preflight tool
- Compose jobs: secrets per job test
- L1 dated OSV database snapshot
- Astro profile route injection
- PWA web manifest
- E2E global setup
- Gate: agent instruction files
- DNS manifest: command line
- Sitemap XML rendering
- Obsidian export tool
- DNS manifest: plan diff
- Ad popup widget
- Local CI Orchestrator, Statuses and Bun Pin
- Local CI: leg definitions and derived product
- Local CI: L1 security layer
- First-party analytics beacon
- Storefront tsconfig compiler options
- Release image signing and evidence
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Legacy importer tests
- Gate: Bun-only text scanner
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- Storefront: newsletter forms test
- Production compose tests
- Personal-data audit configuration
- Release publishing and notes
- Gate: Bun-only deployment manifests test
- Scanner Signature Verification Tests
- Browser test build and server
- Affiliate account page script
- Storefront: analytics loader and CMS origin
- Storefront: build canary
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- Local CI: orchestration, fork and commit statuses
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- BPS table row fixtures
- Deploy scenario test harness
- Fork checks of ci:pr
- Storefront package.json manifest
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Storefront: enrolling a device for push
- Product Detail Script
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- kontrak package manifest
- Secret redaction in logs
- Subtree-write guard tests
- Storefront: accessibility CSS tests
- E2E ports and global setup entry
- Single-flight contract test
- Production job-runner script
- Root dependency overrides
- Obsidian export: vault content tests
- Push-only service worker click handling
- No-prerender guard tests
- E2E: refused orders in the checkout
- Contract import-direction test
- Bun version pin of local CI
- Local CI lock
- Gate: Bun-only Dockerfile stages
- Push configuration and enrolment guard
- Booking build smoke test
- Gate: Bun-only compose services
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Google Analytics start
- Promo popup script
- Kontrak tsconfig compiler options
- Env-example coverage test
- Document cleanup of template:init
- Reduced motion preference
- Footer contrast tests
- Lynx direction doc test
- Toolchain version test
- Bun runtime image smoke
- Gate scope of template:init
- README screenshots
- Early accessibility script
- Storefront: video facade script
- Global Fonts CSS Test
- Newsletter path contract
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
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts
- `launcherViolations()` --indirect_call--> `token()`  [INFERRED]
  tests/support/bun-only-scan.mjs → apps/storefront/tests/e2e/a11y-panel.e2e.ts
- `packageScriptViolations()` --indirect_call--> `token()`  [INFERRED]
  tests/support/bun-only-scan.mjs → apps/storefront/tests/e2e/a11y-panel.e2e.ts

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (174 total, 18 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (94): CONFIG, createBookingStub(), labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi() (+86 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (75): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+67 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Storefront: news and profile navigation"
Cohesion: 0.05
Nodes (64): rubrikColumn, year, daerahActive, NavItem, PROFILE_NAV, PROFILE_NAV_DYNAMIC, getAllInstitutions(), StaticPageSummary (+56 more)

### Community 6 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (65): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+57 more)

### Community 7 - "Release tool and version mirrors"
Cohesion: 0.05
Nodes (59): ADR-0023, dated, oldest, pending, reporter, todayIso, changelogSection(), findChangelogHeadings() (+51 more)

### Community 8 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.06
Nodes (67): ADR-0024, breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated() (+59 more)

### Community 9 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 10 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (66): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+58 more)

### Community 11 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (62): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+54 more)

### Community 12 - "Build profiles and web manifest"
Cohesion: 0.05
Nodes (52): socialIcons, tokoAktif, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), FeedEntry, FEEDS (+44 more)

### Community 13 - "Storefront: Masuk"
Cohesion: 0.07
Nodes (49): mintaKode(), OtpChannel, UlasanAkun, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI (+41 more)

### Community 14 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (49): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+41 more)

### Community 15 - "Storefront: route registry"
Cohesion: 0.10
Nodes (26): SEARCH_SURFACE, ROUTES, DEFAULT_IDENTITY, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD, fetchSiteIdentity(), getSiteIdentity() (+18 more)

### Community 16 - "Stored customer session and its clients"
Cohesion: 0.07
Nodes (45): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+37 more)

### Community 17 - "Commerce catalog wire types"
Cohesion: 0.06
Nodes (46): assertNeverProductStatus(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommerceCategory (+38 more)

### Community 18 - "Site build-profile config"
Cohesion: 0.08
Nodes (40): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, activeRouteKeys() (+32 more)

### Community 19 - "Storefront: accessibility preferences panel"
Cohesion: 0.08
Nodes (40): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+32 more)

### Community 20 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 21 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (43): CSP_NEEDS, getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+35 more)

### Community 22 - "Order page script and refusals"
Cohesion: 0.08
Nodes (41): AkunPesananHalaman, ambilPesananAkunByKode(), Percakapan, PercakapanHalaman, loadFailureText(), WORDED, createPesananRenderer(), PesananRenderer (+33 more)

### Community 23 - "Local CI: step execution and leg runners"
Cohesion: 0.13
Nodes (36): CMS, HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), DEFAULT_KILL_GRACE_MS (+28 more)

### Community 24 - "Storefront: shopping cart contract and client"
Cohesion: 0.11
Nodes (38): formatPrice(), PRICE_FORMATTER, addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart() (+30 more)

### Community 25 - "L1 tool installer and signature verification"
Cohesion: 0.09
Nodes (45): Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), bacaPin(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+37 more)

### Community 26 - "Storefront customer push"
Cohesion: 0.08
Nodes (40): PUSH_WORKER_SCOPE, DeskripsiTujuan, GalatPush, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush (+32 more)

### Community 27 - "Storefront build-id and stub lifecycle"
Cohesion: 0.10
Nodes (14): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, canSpawnBun(), FIXTURE_PATH (+6 more)

### Community 28 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 29 - "Storefront build environment and analytics"
Cohesion: 0.08
Nodes (25): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+17 more)

### Community 30 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (41): EkosistemSiap, Konteks, BerkasPin, Pengunduh, PIN_BAWAAN, PinPaketPython, PinPhar, sha256Bytes() (+33 more)

### Community 31 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (37): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+29 more)

### Community 32 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+22 more)

### Community 33 - "Storefront media resolution and page loading"
Cohesion: 0.08
Nodes (33): SITE_PROFILE_ENV, chunk(), fetchMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem, resetMediaCachesForTests() (+25 more)

### Community 34 - "News and video detail pages"
Cohesion: 0.07
Nodes (34): absoluteUrl(), BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), getPosts(), renderBeritaRssXml(), ADR-0109 (+26 more)

### Community 35 - "Push enrolment and sign-out flow"
Cohesion: 0.10
Nodes (28): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru, infoDari() (+20 more)

### Community 36 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 37 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 38 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 39 - "Storefront: search listing client"
Cohesion: 0.09
Nodes (34): preferredScrollBehavior(), ScrollWindow, labelClassName(), paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, GET() (+26 more)

### Community 40 - "Local CI: OpenGrep runner"
Cohesion: 0.10
Nodes (35): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+27 more)

### Community 41 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 42 - "Obsidian export tool tests"
Cohesion: 0.06
Nodes (21): ADR-0002, ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run() (+13 more)

### Community 43 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 44 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (33): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+25 more)

### Community 45 - "Single-flight guard and account messages"
Cohesion: 0.11
Nodes (28): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+20 more)

### Community 46 - "Storefront: notification settings page"
Cohesion: 0.14
Nodes (33): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+25 more)

### Community 47 - "Translation mirror checks and stamping"
Cohesion: 0.13
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 48 - "Storefront: text catalog"
Cohesion: 0.10
Nodes (24): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+16 more)

### Community 49 - "Booking order form script"
Cohesion: 0.16
Nodes (34): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), pesanGalatBooking(), sidikPermintaan(), teksSisa(), backToSearchHref(), focusHeading() (+26 more)

### Community 50 - "Product page, prices and shop feed"
Cohesion: 0.09
Nodes (20): ROBOTS_DISALLOW, DefaultIdentity, siteConfig, siteUrl, buildCategoryTree(), getCategories(), getProducts(), formatDiscountPercent() (+12 more)

### Community 51 - "News layout and social metadata"
Cohesion: 0.11
Nodes (23): PostDetail, articleSocialMeta(), isHttpUrl(), listingSocialMeta(), MetaTag, ogImageMeta(), OgType, postSeoText() (+15 more)

### Community 52 - "Bun command runners"
Cohesion: 0.06
Nodes (27): buildId, OUT_PATH, resolveBuildId(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild() (+19 more)

### Community 53 - "Template init: CLI and colour"
Cohesion: 0.15
Nodes (25): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), pruneAllowList(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+17 more)

### Community 54 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.16
Nodes (25): valid, main(), today(), ADR-0060, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions() (+17 more)

### Community 55 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 56 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 57 - "template:init rewrite plan"
Cohesion: 0.16
Nodes (25): isDir(), requiredRewriteTargets(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES, OLD_LAYOUT_SEED_DATA_FILES, extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE (+17 more)

### Community 58 - "Storefront: build locale and push stub"
Cohesion: 0.11
Nodes (22): CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub(), maskEndpoint() (+14 more)

### Community 59 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 60 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.13
Nodes (23): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid, DEFAULT_MAX_AGE_MS (+15 more)

### Community 61 - "Account address book"
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 62 - "Release images and translation stamp tooling"
Cohesion: 0.22
Nodes (24): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+16 more)

### Community 63 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 64 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 65 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 66 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 67 - "Single-flight form guard"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 68 - "Booking e2e helpers"
Cohesion: 0.12
Nodes (15): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+7 more)

### Community 69 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 70 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 71 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 72 - "Deploy preflight tool"
Cohesion: 0.15
Nodes (17): createReporter(), formatReport(), SCRIPT_DIRS, scripts, checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl() (+9 more)

### Community 73 - "Compose jobs: secrets per job test"
Cohesion: 0.11
Nodes (22): blankedFrom(), DOCUMENTED, envFileWith(), everyName, expectedBlanks(), FULL_ENV_FILE, GLOBAL, grants (+14 more)

### Community 74 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 75 - "Astro profile route injection"
Cohesion: 0.17
Nodes (18): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+10 more)

### Community 76 - "PWA web manifest"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 77 - "E2E global setup"
Cohesion: 0.15
Nodes (17): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+9 more)

### Community 78 - "Gate: agent instruction files"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 79 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 80 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 81 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 82 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 83 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 84 - "Local CI Orchestrator, Statuses and Bun Pin"
Cohesion: 0.21
Nodes (15): ADR-0021, FORMS, main(), parseArgs(), parseGitHubRemoteUrl(), RepoRef, resolveRepo(), resolveToken() (+7 more)

### Community 85 - "Local CI: leg definitions and derived product"
Cohesion: 0.17
Nodes (14): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+6 more)

### Community 86 - "Local CI: L1 security layer"
Cohesion: 0.22
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 87 - "First-party analytics beacon"
Cohesion: 0.20
Nodes (13): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+5 more)

### Community 88 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 89 - "Release image signing and evidence"
Cohesion: 0.16
Nodes (13): buildBuildxArgs(), ociLabels(), cosignSignArgs(), cosignVerifyArgs(), shouldUploadTlog(), buildEvidence(), validateEvidence(), COSIGN_IMAGE (+5 more)

### Community 90 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 91 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 92 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 93 - "Gate: Bun-only text scanner"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 94 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 95 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 96 - "Storefront: newsletter forms test"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 97 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 98 - "Personal-data audit configuration"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 99 - "Release publishing and notes"
Cohesion: 0.30
Nodes (13): gitRunInherit(), computeLatestFlag(), deriveImageTags(), highestTag(), isValidTag(), matchesOwnRelease(), parseTag(), TAG_REGEX (+5 more)

### Community 100 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 101 - "Scanner Signature Verification Tests"
Cohesion: 0.20
Nodes (13): blob(), bundleSpek(), cosign, enc(), H(), ISI, pinUji(), sementara (+5 more)

### Community 102 - "Browser test build and server"
Cohesion: 0.18
Nodes (12): resolveSiteProfile(), buildAndServe(), BuildAndServeOptions, BuiltSite, ADR-0007, globalSetup(), pump(), RunningServer (+4 more)

### Community 103 - "Affiliate account page script"
Cohesion: 0.22
Nodes (15): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+7 more)

### Community 104 - "Storefront: analytics loader and CMS origin"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 105 - "Storefront: build canary"
Cohesion: 0.21
Nodes (13): allowListedPublicValues(), assertCleanBuildOutput(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues (+5 more)

### Community 106 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 107 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 108 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.32
Nodes (12): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ciDefinitionHash(), listFilesRecursive(), evidenceDir() (+4 more)

### Community 109 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 110 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 111 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 112 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 113 - "Fork checks of ci:pr"
Cohesion: 0.29
Nodes (11): main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), ghApiJson(), isFromFork(), PullRequestInfo, pullRequestInfoFromRest() (+3 more)

### Community 114 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 115 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 116 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 117 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 118 - "Storefront: enrolling a device for push"
Cohesion: 0.24
Nodes (4): SiteLocale, aktifkanPerangkat(), PortPeramban, petakanGalatPeramban()

### Community 119 - "Product Detail Script"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 120 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 121 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 122 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 123 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 124 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 125 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 126 - "Storefront: accessibility CSS tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 127 - "E2E ports and global setup entry"
Cohesion: 0.33
Nodes (5): api(), register(), Sesi, PREVIEW_PORT, STUB_PORT

### Community 128 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 129 - "Production job-runner script"
Cohesion: 0.36
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 130 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml (+1 more)

### Community 131 - "Obsidian export: vault content tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 132 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 133 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 134 - "E2E: refused orders in the checkout"
Cohesion: 0.29
Nodes (3): LOOKUPS, openOrderCancelledElsewhere(), reviewOrder()

### Community 135 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 136 - "Bun version pin of local CI"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 137 - "Local CI lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 138 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 139 - "Push configuration and enrolment guard"
Cohesion: 0.47
Nodes (4): adaPenanda(), jagaPenandaPush(), PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 140 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 141 - "Gate: Bun-only compose services"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 142 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 143 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 144 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 145 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 147 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 148 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 150 - "Document cleanup of template:init"
Cohesion: 0.50
Nodes (4): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL

### Community 155 - "Toolchain version test"
Cohesion: 0.50
Nodes (3): orchestrate, pkg, VERSION

### Community 156 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 157 - "Gate scope of template:init"
Cohesion: 0.83
Nodes (3): run(), runFollowUpGates(), testScopeArgs()

## Knowledge Gaps
- **1148 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1143 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Bun command runners` to `Dependency freshness report tooling`, `Obsidian export: vault content tests`, `Release tool and version mirrors`, `L1 runner: ecosystem detection, linters and gate`, `Booking build smoke test`, `Social meta build smoke test`, `Site build-profile config`, `Local CI: step execution and leg runners`, `L1 tool installer and signature verification`, `Storefront build-id and stub lifecycle`, `L1 Bandit and PHPStan pinned install`, `Gates: Audit data pribadi`, `Local CI: OpenGrep runner`, `Seed-profile validation tests`, `Obsidian export tool tests`, `Local CI: process execution, L1 layer and baselines`, `Storefront: build locale and push stub`, `Local CI: disposable worktrees and sweep`, `Release images and translation stamp tooling`, `Deploy preflight tool`, `Gate: agent instruction files`, `Local CI Orchestrator, Statuses and Bun Pin`, `Release publishing and notes`, `Browser test build and server`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`, `Fork checks of ci:pr`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.287) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Bun command runners`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Blog & ad-placement fetch helpers`, `Storefront: article view, dates and archive`, `News and video detail pages`, `Booking contract and account reservations`, `Storefront: news and profile navigation`, `Build profiles and web manifest`, `Storefront: Masuk`, `Stored customer session and its clients`, `Product page, prices and shop feed`, `News layout and social metadata`, `Site build-profile config`, `Storefront: marketing catalogue and site profile`, `Order page script and refusals`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1148 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04636118598382749 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.042053184910327765 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._