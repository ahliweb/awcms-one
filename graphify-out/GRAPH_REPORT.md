# Graph Report - .  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4521 nodes · 10867 edges · 171 communities (158 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 82 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9360f4a0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Storefront: article view, dates and archive
- Storefront: route registry
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront dev stub server (awcms API)
- Dev server routing & Daerah panel
- L1 runner: ecosystem detection, linters and gate
- Storefront: regions and partner institutions
- Storefront: Akun klien
- Storefront: accessibility preferences panel
- Release tool, changesets and changelog
- Gate: document audit
- Storefront build smoke tests and their stub server
- Storefront: shop client and region select
- Single-flight guard and account messages
- Site build-profile config
- Stored customer session and its clients
- Build profiles and web manifest
- Repo: Scripts
- News and video detail pages
- First-party analytics beacon
- Commerce catalog wire types
- Push enrolment and sign-out flow
- Local CI: step execution and leg runners
- Storefront customer push
- Affiliate account page script
- Storefront: most-read articles from analytics
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Gates: Audit data pribadi
- Storefront: marketing catalogue and site profile
- Local CI: orchestration, fork and commit statuses
- Local CI: SAST rules and lock
- Share-row (bagikan) tests
- Storefront media resolution and page loading
- Customer session & wishlist sync
- Storefront: news posts, institutions and ad slots
- Checkout: phone, region and points input
- Seed-profile validation tests
- Dependency freshness report tooling
- Order page script and refusals
- Storefront: sign-in, sign-up and idempotency keys
- Static page & portable text rendering
- Release images and translation stamp tooling
- Obsidian export tool tests
- Storefront: product listing script
- Storefront theme and brand tokens
- Checkout region & courier lookups
- Scanner Signature Verification Tests
- Translation mirror checks and stamping
- Consumer contract: operations and schema slice
- Storefront: text catalog
- Storefront: build locale and push stub
- E2E accessibility and responsive specs
- DNS manifest: CLI tests and fakes
- template:init rewrite plan
- Storefront: notification settings page
- Local CI: leg definitions and derived product
- L1 tool installer and signature verification
- Dependency freshness: image references and report
- Storefront: news and profile navigation
- Storefront: shopping cart contract and client
- Local CI: process execution, L1 layer and baselines
- Build id writer, graph update tool and booking build test
- Local CI: L1 tool installer and signature checks
- Legacy seputarborneo importer
- Release publishing and notes
- Local CI: L1 security layer
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- Template init: CLI and colour
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Root tests: Fixture skema
- Compose jobs: secrets per job test
- L1 dated OSV database snapshot
- Catalog price and search filter
- E2E global setup
- Booking e2e helpers
- Agent instruction gate
- Local CI: disposable worktrees and sweep
- DNS manifest: command line
- Sitemap XML rendering
- Obsidian export tool
- DNS manifest: plan diff
- Ad popup widget
- Local CI: Bun version pin
- Lockfile consistency check
- Storefront contract gate test
- Astro profile route injection
- Storefront tests: commerce isolation of berita and landing
- Storefront tsconfig compiler options
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Storefront: cart page and WhatsApp fallback
- Legacy importer tests
- Gate: Bun-only text scanner
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- E2E ports and global setup entry
- Storefront: build canary
- Production compose tests
- Gate: Bun-only deployment manifests test
- Dependency freshness: drift classes and held-back entries
- Account address book
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Personal Data Scan Configuration
- runExport
- PWA web manifest
- Deploy scenario test harness
- OpenGrep report parsing
- Storefront package.json manifest
- Base tsconfig compiler options
- Deploy shell common library
- Storefront contract: what counts as a break
- Template Init CLI Flags
- Storefront: enrolling a device for push
- Product page variant selection script
- Customer push device and status contract
- Storefront Consumer Contract Check
- Storefront package scripts
- Storefront Theme Tokens
- kontrak package manifest
- Secret redaction in logs
- Subtree-write guard tests
- Customer Web Push Configuration
- Accessibility Panel CSS Tests
- Single-flight contract test
- Production job-runner script
- Root dependency overrides
- Obsidian export test
- Storefront contract: slice, drift and checks
- Push-only service worker click handling
- No-prerender guard tests
- Local CI: dependency audit exceptions
- Recent News Loader
- Contract import-direction test
- Local CI: run lock
- Gate: Bun-only Dockerfile stages
- Booking Build Smoke Test
- Gate: Bun-only compose services
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Promo Popup
- Sidebar build smoke test
- Offsite backup copy script
- Kontrak tsconfig compiler options
- Env-example coverage test
- Bun Version Pin Test
- Knowledge Graph Update Script
- Document cleanup of template:init
- Footer contrast tests
- Lynx direction doc test
- Bun runtime image smoke
- Global Fonts CSS Test
- Formal-document manifest
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 89 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 55 edges
4. `scripts` - 55 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 38 edges
8. `TokoApiError` - 37 edges
9. `authHeader()` - 37 edges
10. `denganPembersihanSesi()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `addWorktree()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tests/local-ci-sweep.test.mjs → packages/gerbang/lib/git.mjs
- `fixtureRepo()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tests/local-ci-sweep.test.mjs → packages/gerbang/lib/git.mjs
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `run()` --references--> `bun`  [EXTRACTED]
  tools/knowledge-graph-update.mjs → package.json
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (171 total, 13 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (108): labelTombolBayar(), alasanTidakBisaBatal(), balanceAfterDeposit(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatHoldAktif(), buatPathDetailReservasi() (+100 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (72): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+64 more)

### Community 2 - "Storefront: route registry"
Cohesion: 0.06
Nodes (43): socialIcons, tokoAktif, SEARCH_SURFACE, SITEMAP_SOURCES, ROUTES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig (+35 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (70): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+62 more)

### Community 6 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 7 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.07
Nodes (69): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+61 more)

### Community 8 - "Storefront: regions and partner institutions"
Cohesion: 0.05
Nodes (55): rubrikColumn, year, daerahActive, STATIC_PAGE_SLUGS, getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug() (+47 more)

### Community 9 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (60): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+52 more)

### Community 10 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 11 - "Release tool, changesets and changelog"
Cohesion: 0.06
Nodes (55): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+47 more)

### Community 12 - "Gate: document audit"
Cohesion: 0.06
Nodes (53): ADR-0002, actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths() (+45 more)

### Community 13 - "Storefront build smoke tests and their stub server"
Cohesion: 0.07
Nodes (27): canSpawnBun(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, buildAndServe() (+19 more)

### Community 14 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (48): Alamat, ADR-0043, KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun() (+40 more)

### Community 15 - "Single-flight guard and account messages"
Cohesion: 0.06
Nodes (44): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+36 more)

### Community 16 - "Site build-profile config"
Cohesion: 0.08
Nodes (41): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, activeRouteKeys() (+33 more)

### Community 17 - "Stored customer session and its clients"
Cohesion: 0.08
Nodes (44): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+36 more)

### Community 18 - "Build profiles and web manifest"
Cohesion: 0.06
Nodes (40): CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), FeedEntry, FEEDS, FEEDS_ALL, feedsFor() (+32 more)

### Community 19 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 20 - "News and video detail pages"
Cohesion: 0.09
Nodes (35): absoluteUrl(), getRelatedPosts(), PostDetail, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput (+27 more)

### Community 21 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 22 - "Commerce catalog wire types"
Cohesion: 0.06
Nodes (43): assertNeverProductStatus(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommerceCategory, CommercePage (+35 more)

### Community 23 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (30): SiteLocale, adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru (+22 more)

### Community 24 - "Local CI: step execution and leg runners"
Cohesion: 0.12
Nodes (37): CMS, HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), DEFAULT_KILL_GRACE_MS (+29 more)

### Community 25 - "Storefront customer push"
Cohesion: 0.09
Nodes (39): PushErrorsCatalog, DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama() (+31 more)

### Community 26 - "Affiliate account page script"
Cohesion: 0.08
Nodes (42): AfiliasiKomisiHalaman, Percakapan, PercakapanHalaman, UlasanAkun, buildWhatsappAccountMessage(), buildWhatsappUrl(), appendKomisiRows(), hideSubmitError() (+34 more)

### Community 27 - "Storefront: most-read articles from analytics"
Cohesion: 0.08
Nodes (25): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+17 more)

### Community 28 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 29 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (44): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+36 more)

### Community 30 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (38): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+30 more)

### Community 31 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.08
Nodes (37): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+29 more)

### Community 32 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.14
Nodes (31): gitRunOrThrow(), FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs() (+23 more)

### Community 33 - "Local CI: SAST rules and lock"
Cohesion: 0.10
Nodes (38): COMMIT, dirs, fixture(), ADR-0060, put(), temp(), writeRules(), main() (+30 more)

### Community 34 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 35 - "Storefront media resolution and page loading"
Cohesion: 0.09
Nodes (32): chunk(), fetchMediaPublicOrigin(), getMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem, resetMediaCachesForTests() (+24 more)

### Community 36 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 37 - "Storefront: news posts, institutions and ad slots"
Cohesion: 0.08
Nodes (29): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+21 more)

### Community 38 - "Checkout: phone, region and points input"
Cohesion: 0.22
Nodes (19): labelZonaWaktu(), parseParamCari(), periksaTanggal(), tanggalLokal(), ambilKetersediaanBooking(), ambilKuotaBooking(), ambilTawaranBooking(), bearerHeader() (+11 more)

### Community 39 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 40 - "Dependency freshness report tooling"
Cohesion: 0.11
Nodes (37): argValue(), collectAdvisories(), collectBun(), collectImageRefs(), collectImages(), collectOutdated(), collectOverrides(), COMPOSE_FILES (+29 more)

### Community 41 - "Order page script and refusals"
Cohesion: 0.11
Nodes (30): AkunPesananHalaman, ambilPesananAkunByKode(), loadFailureText(), WORDED, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS (+22 more)

### Community 42 - "Storefront: sign-in, sign-up and idempotency keys"
Cohesion: 0.09
Nodes (35): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+27 more)

### Community 43 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (34): ResolvedMedia, toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), collectGalleryMediaObjectIds(), documentHasPlayableVideo() (+26 more)

### Community 44 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 45 - "Obsidian export tool tests"
Cohesion: 0.06
Nodes (20): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+12 more)

### Community 46 - "Storefront: product listing script"
Cohesion: 0.11
Nodes (31): preferredScrollBehavior(), ScrollWindow, filterProdukIndex(), paginateProdukIndex(), ProductSort, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 47 - "Storefront theme and brand tokens"
Cohesion: 0.11
Nodes (26): getSiteTheme(), chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial() (+18 more)

### Community 48 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 49 - "Scanner Signature Verification Tests"
Cohesion: 0.07
Nodes (55): Biner, argValue(), bacaCatatanVerifikasi(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, kunciPlatform(), main() (+47 more)

### Community 50 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (27): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+19 more)

### Community 51 - "Consumer contract: operations and schema slice"
Cohesion: 0.08
Nodes (30): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), BUNDLE_PATH, collectRefs(), COMPOSITION (+22 more)

### Community 52 - "Storefront: text catalog"
Cohesion: 0.10
Nodes (21): locale, shellLang, tags, pushErrors, push, locale, shellLang, tags (+13 more)

### Community 53 - "Storefront: build locale and push stub"
Cohesion: 0.11
Nodes (23): ADR-0064, SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS (+15 more)

### Community 54 - "E2E accessibility and responsive specs"
Cohesion: 0.08
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 55 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 56 - "template:init rewrite plan"
Cohesion: 0.16
Nodes (25): isDir(), requiredRewriteTargets(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES, OLD_LAYOUT_SEED_DATA_FILES, extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE (+17 more)

### Community 57 - "Storefront: notification settings page"
Cohesion: 0.13
Nodes (35): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+27 more)

### Community 58 - "Local CI: leg definitions and derived product"
Cohesion: 0.10
Nodes (22): ALLOWED_ACTIONS, ci, CI_WORKFLOW, ciText, ADR-0063, STANDARD_RUNNERS, WORKFLOWS_DIR, CONTEXT_DOCUMENTS (+14 more)

### Community 59 - "L1 tool installer and signature verification"
Cohesion: 0.12
Nodes (27): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, ADR-0062, serveSignatureFile(), sha256Text() (+19 more)

### Community 60 - "Dependency freshness: image references and report"
Cohesion: 0.10
Nodes (29): AdvisoryData, analyzeHubTags(), AuditAdvisory, AuditReport, cell(), classifyTagDrift(), compareParts(), Disposition (+21 more)

### Community 61 - "Storefront: news and profile navigation"
Cohesion: 0.12
Nodes (24): flattenRubrikTree(), getRubrikTree(), paginate(), rubrikPaginationLinks(), getNavUtama(), getUmumList(), selectNavUtamaRubrik(), getPrimaryNav() (+16 more)

### Community 62 - "Storefront: shopping cart contract and client"
Cohesion: 0.18
Nodes (21): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+13 more)

### Community 63 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.17
Nodes (24): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+16 more)

### Community 64 - "Build id writer, graph update tool and booking build test"
Cohesion: 0.07
Nodes (23): buildId, OUT_PATH, resolveBuildId(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun() (+15 more)

### Community 65 - "Local CI: L1 tool installer and signature checks"
Cohesion: 0.14
Nodes (15): BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), getPosts(), renderBeritaRssXml(), GET(), prerender (+7 more)

### Community 66 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 67 - "Release publishing and notes"
Cohesion: 0.19
Nodes (19): readFileIfPresent(), gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository() (+11 more)

### Community 68 - "Local CI: L1 security layer"
Cohesion: 0.18
Nodes (21): ADR-0062, adalahLockfile(), RunOptions, RunResult, describeL1Failure(), describeL1Success(), firstLine(), L1_DIR (+13 more)

### Community 69 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 70 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 71 - "Template init: CLI and colour"
Cohesion: 0.20
Nodes (17): ADR-0018, ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, missingRequired() (+9 more)

### Community 72 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 73 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 74 - "Root tests: Fixture skema"
Cohesion: 0.14
Nodes (19): bundle, ADR-0058, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 75 - "Compose jobs: secrets per job test"
Cohesion: 0.11
Nodes (22): blankedFrom(), DOCUMENTED, envFileWith(), everyName, expectedBlanks(), FULL_ENV_FILE, GLOBAL, grants (+14 more)

### Community 76 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 77 - "Catalog price and search filter"
Cohesion: 0.15
Nodes (14): buildPriceTiers(), comparePrices(), formatDiscountPercent(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003, getStaticPaths() (+6 more)

### Community 78 - "E2E global setup"
Cohesion: 0.15
Nodes (17): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+9 more)

### Community 79 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 80 - "Agent instruction gate"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 81 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.16
Nodes (19): gitRun(), addWorktree(), fixtureRepo(), later(), sweep(), uid, DEFAULT_MAX_AGE_MS, ignoreGone() (+11 more)

### Community 82 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 83 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 84 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 85 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 86 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 87 - "Local CI: Bun version pin"
Cohesion: 0.17
Nodes (15): ADR-0021, PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion(), RepoRef, OrchestrateOptions (+7 more)

### Community 88 - "Lockfile consistency check"
Cohesion: 0.15
Nodes (16): isBelow(), overriddenPackage(), requestsHeldBack(), stripTrailingCommas(), REPO, ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces() (+8 more)

### Community 89 - "Storefront contract gate test"
Cohesion: 0.12
Nodes (18): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), withTree() (+10 more)

### Community 90 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 91 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.15
Nodes (17): run, { values }, SITE_PROFILES, ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers() (+9 more)

### Community 92 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 93 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 94 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 95 - "Storefront: cart page and WhatsApp fallback"
Cohesion: 0.18
Nodes (16): Cart, CartLineRequest, quoteCart(), QuoteLine, buildWhatsappCartMessage(), lineText(), ADR-0003, ADR-0007 (+8 more)

### Community 96 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 97 - "Gate: Bun-only text scanner"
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

### Community 101 - "Storefront: build canary"
Cohesion: 0.18
Nodes (14): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+6 more)

### Community 102 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 103 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 104 - "Dependency freshness: drift classes and held-back entries"
Cohesion: 0.21
Nodes (15): fixture(), FIXTURES, HOLD, json(), assignDispositions(), buildManifest(), buildOverrideRow(), classifyDrift() (+7 more)

### Community 105 - "Account address book"
Cohesion: 0.18
Nodes (24): AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces(), RegionOption (+16 more)

### Community 106 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 107 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 108 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 109 - "Personal Data Scan Configuration"
Cohesion: 0.13
Nodes (14): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, NATIONAL_ID_PATTERN (+6 more)

### Community 110 - "runExport"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 111 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 112 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 113 - "OpenGrep report parsing"
Cohesion: 0.26
Nodes (13): SAST_RULE_ID_PREFIX, BLIND_SPOTS, EngineError, fatalReason(), isInRulesDir(), isUnfinished(), normalizeRuleId(), OpengrepReport (+5 more)

### Community 114 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 115 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 116 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 117 - "Storefront contract: what counts as a break"
Cohesion: 0.26
Nodes (13): acceptsNull(), asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS (+5 more)

### Community 118 - "Template Init CLI Flags"
Cohesion: 0.24
Nodes (11): applyColorDefaults(), BOOLEAN_FLAGS, FLAG_KEYS, PROFILES, REQUIRED_FLAGS, USAGE, validateFlags(), darken() (+3 more)

### Community 119 - "Storefront: enrolling a device for push"
Cohesion: 0.31
Nodes (3): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban()

### Community 120 - "Product page variant selection script"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 121 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 122 - "Storefront Consumer Contract Check"
Cohesion: 0.23
Nodes (12): rel(), problemsFor(), tree(), BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources() (+4 more)

### Community 123 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 124 - "Storefront Theme Tokens"
Cohesion: 0.25
Nodes (8): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), tenantCode(), ThemeColors, FIXTURE_CSS, ADR-0009

### Community 125 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 126 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 127 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 128 - "Customer Web Push Configuration"
Cohesion: 0.29
Nodes (7): adaPenanda(), jagaPenandaPush(), isCustomerPushEnabled(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 129 - "Accessibility Panel CSS Tests"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 130 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 131 - "Production job-runner script"
Cohesion: 0.36
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 132 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml@<1.9.0 (+1 more)

### Community 133 - "Obsidian export test"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 134 - "Storefront contract: slice, drift and checks"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 135 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 136 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 137 - "Local CI: dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 139 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 140 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 141 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 142 - "Booking Build Smoke Test"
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

### Community 148 - "Promo Popup"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 150 - "Offsite backup copy script"
Cohesion: 0.60
Nodes (3): add_with_sidecars(), die(), select-and-offsite-copy.sh script

### Community 151 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 153 - "Bun Version Pin Test"
Cohesion: 0.40
Nodes (4): ADR-0063, orchestrate, pkg, VERSION

### Community 154 - "Knowledge Graph Update Script"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 155 - "Document cleanup of template:init"
Cohesion: 0.50
Nodes (4): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL

### Community 159 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1166 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1161 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Build id writer, graph update tool and booking build test` to `Obsidian export test`, `L1 runner: ecosystem detection, linters and gate`, `Local CI: dependency audit exceptions`, `Release tool, changesets and changelog`, `Gate: document audit`, `Storefront build smoke tests and their stub server`, `Booking Build Smoke Test`, `Social meta build smoke test`, `Site build-profile config`, `Sidebar build smoke test`, `Local CI: step execution and leg runners`, `Knowledge Graph Update Script`, `L1 Bandit and PHPStan pinned install`, `Gates: Audit data pribadi`, `Local CI: orchestration, fork and commit statuses`, `Seed-profile validation tests`, `Dependency freshness report tooling`, `Release images and translation stamp tooling`, `Obsidian export tool tests`, `Scanner Signature Verification Tests`, `Storefront: build locale and push stub`, `L1 tool installer and signature verification`, `Local CI: process execution, L1 layer and baselines`, `Release publishing and notes`, `Agent instruction gate`, `Local CI: disposable worktrees and sweep`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `runExport`, `Deploy scenario test harness`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.331) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Build id writer, graph update tool and booking build test`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Booking contract and account reservations`, `Storefront: article view, dates and archive`, `Local CI: L1 tool installer and signature checks`, `Storefront: news posts, institutions and ad slots`, `Storefront: regions and partner institutions`, `Order page script and refusals`, `Storefront: sign-in, sign-up and idempotency keys`, `Catalog price and search filter`, `Site build-profile config`, `Stored customer session and its clients`, `Build profiles and web manifest`, `News and video detail pages`, `Affiliate account page script`, `Storefront: news and profile navigation`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1166 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.05186880244088482 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.039553965916263416 - nodes in this community are weakly interconnected._
- **Should `Storefront: route registry` be split into smaller, more focused modules?**
  _Cohesion score 0.0628174284950548 - nodes in this community are weakly interconnected._