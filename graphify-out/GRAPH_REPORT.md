# Graph Report - .  (2026-12-13)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4279 nodes · 10238 edges · 160 communities (148 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `34d4bad1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- News feed, rubric and pagination
- Documentation translation checks and stamping
- Booking contract and account reservations
- L1 tool installer and signature verification
- Dependency freshness report tooling
- Storefront build-id and stub lifecycle
- Storefront: site profile, static pages and footer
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
- Storefront: PWA icon rendering
- Repo: Scripts
- Storefront: customer account session
- Commerce catalog wire types
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Shared profile-route test harness
- Share-row (bagikan) tests
- Storefront: blog posts, ad slots and legacy news redirects
- Storefront: news and profile navigation
- Storefront: media URLs and partner institutions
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
- Storefront server: page renderer and redirect rules
- Static page & portable text rendering
- Push enrolment and sign-out flow
- Local CI: orchestration, fork and commit statuses
- Local CI: SAST rule pack and lock
- Storefront: order page renderer
- Storefront: booking order script
- Storefront: customer push worker tests
- Storefront: latest news and product catalogue index
- Gate: document audit
- DNS manifest: CLI tests and fakes
- Release: image build and signing pipeline
- Storefront consumer contract tooling
- Storefront: shopping cart contract and client
- Local CI: OpenGrep command runner
- Storefront: booking search and availability
- Storefront: Akun notifikasi
- E2E accessibility and responsive specs
- Storefront: analytics, theme and AWCMS client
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
- Storefront: colour contrast and accessible theme tokens
- DNS manifest: command line
- PWA web manifest
- Release: cosign, buildx and pinned image evidence
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Release: tag derivation and publish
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
- Storefront: push configuration guards and no service worker
- Consumer contract: schema reference collection
- Storefront package scripts
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Log redaction helpers
- Subtree-write guard tests
- Template: no StarSender check and git worktrees
- Graph-update tool (knowledge:graph:update)
- Local CI: OpenGrep JSON result parsing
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
- Gate: personal data detection rules
- CI: GitHub Actions runner policy
- Local CI: dependency audit exceptions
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
- Storefront: push stub for builds
- Local CI: fork pull request policy
- Local CI: run lock
- Storefront: build ID writer
- Storefront: product label stylesheet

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

## Communities (160 total, 12 thin omitted)

### Community 0 - "News feed, rubric and pagination"
Cohesion: 0.05
Nodes (70): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+62 more)

### Community 1 - "Documentation translation checks and stamping"
Cohesion: 0.13
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 2 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (81): ADR-0045, HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY (+73 more)

### Community 3 - "L1 tool installer and signature verification"
Cohesion: 0.07
Nodes (56): Biner, argValue(), bacaCatatanVerifikasi(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, main(), NAMA_BINER (+48 more)

### Community 4 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 5 - "Storefront build-id and stub lifecycle"
Cohesion: 0.04
Nodes (43): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+35 more)

### Community 6 - "Storefront: site profile, static pages and footer"
Cohesion: 0.06
Nodes (47): socialIcons, tokoAktif, [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE (+39 more)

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
Nodes (71): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+63 more)

### Community 11 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.06
Nodes (62): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+54 more)

### Community 12 - "Template init: CLI and colour"
Cohesion: 0.06
Nodes (57): ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+49 more)

### Community 13 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (62): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+54 more)

### Community 14 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (47): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+39 more)

### Community 15 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (55): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+47 more)

### Community 16 - "Storefront: account scripts (affiliate, reviews, orders, cart)"
Cohesion: 0.08
Nodes (44): AfiliasiKomisiHalaman, UlasanAkun, formatPrice(), Cart, CartLineRequest, quoteCart(), QuoteLine, buildWhatsappCartMessage() (+36 more)

### Community 17 - "Site build-profile config"
Cohesion: 0.06
Nodes (43): CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), FeedEntry, FEEDS, FEEDS_ALL, feedsFor() (+35 more)

### Community 18 - "Storefront: social meta and section pages"
Cohesion: 0.08
Nodes (35): getRelatedPosts(), PostDetail, ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput (+27 more)

### Community 19 - "Storefront: PWA icon rendering"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 20 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 21 - "Storefront: customer account session"
Cohesion: 0.09
Nodes (42): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+34 more)

### Community 22 - "Commerce catalog wire types"
Cohesion: 0.08
Nodes (26): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+18 more)

### Community 23 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 24 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.11
Nodes (43): cariEkosistem(), EkosistemSiap, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN, sha256Bytes() (+35 more)

### Community 25 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (32): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, activeRouteKeys() (+24 more)

### Community 26 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 27 - "Storefront: blog posts, ad slots and legacy news redirects"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+22 more)

### Community 28 - "Storefront: news and profile navigation"
Cohesion: 0.06
Nodes (55): rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode() (+47 more)

### Community 29 - "Storefront: media URLs and partner institutions"
Cohesion: 0.09
Nodes (28): getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), chunk() (+20 more)

### Community 30 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 31 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.19
Nodes (19): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+11 more)

### Community 32 - "L1 dated OSV database snapshot"
Cohesion: 0.08
Nodes (33): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+25 more)

### Community 33 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (48): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+40 more)

### Community 34 - "Storefront: Akun privasi"
Cohesion: 0.09
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 35 - "First-party analytics beacon"
Cohesion: 0.08
Nodes (22): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+14 more)

### Community 36 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 37 - "Local CI: step execution and leg runners"
Cohesion: 0.15
Nodes (33): alive(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups, run(), RunOptions (+25 more)

### Community 38 - "Storefront: Masuk"
Cohesion: 0.08
Nodes (44): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal() (+36 more)

### Community 39 - "Storefront: search listing client"
Cohesion: 0.11
Nodes (29): paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid, heading, paginationEl (+21 more)

### Community 40 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 41 - "Storefront server: page renderer and redirect rules"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 42 - "Static page & portable text rendering"
Cohesion: 0.06
Nodes (53): absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, BeritaFeedItem, getPost(), getPosts(), renderBeritaRssXml() (+45 more)

### Community 43 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (34): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), DepsPush, HasilAktifkan, HasilMatikan (+26 more)

### Community 44 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.20
Nodes (17): ADR-0021, main(), parseArgs(), main(), parseArgs(), LegDefinition, parseGitHubRemoteUrl(), RepoRef (+9 more)

### Community 45 - "Local CI: SAST rule pack and lock"
Cohesion: 0.10
Nodes (38): COMMIT, dirs, fixture(), ADR-0060, put(), temp(), writeRules(), main() (+30 more)

### Community 46 - "Storefront: order page renderer"
Cohesion: 0.11
Nodes (28): AkunPesananHalaman, ambilPesananAkunByKode(), PESAN_KONFLIK_KUNCI, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS (+20 more)

### Community 47 - "Storefront: booking order script"
Cohesion: 0.19
Nodes (29): buatHoldAktif(), parseHoldAktif(), sidikPermintaan(), backToSearchHref(), focusHeading(), forgetHold(), handleSubmitError(), hideError() (+21 more)

### Community 48 - "Storefront: customer push worker tests"
Cohesion: 0.20
Nodes (7): PUSH_PURPOSES, PUSH_TARGET_PATHS, FakeClient, Harness, Listener, Shown, SOURCE

### Community 49 - "Storefront: latest news and product catalogue index"
Cohesion: 0.11
Nodes (18): getActiveFlashSales(), BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost, buildCategoryTree(), buildProdukIndex() (+10 more)

### Community 50 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 51 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 52 - "Release: image build and signing pipeline"
Cohesion: 0.22
Nodes (24): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+16 more)

### Community 53 - "Storefront consumer contract tooling"
Cohesion: 0.06
Nodes (66): ADR-0024, breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated() (+58 more)

### Community 54 - "Storefront: shopping cart contract and client"
Cohesion: 0.21
Nodes (21): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+13 more)

### Community 55 - "Local CI: OpenGrep command runner"
Cohesion: 0.14
Nodes (23): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, ADR-0062, serveSignatureFile(), sha256Text() (+15 more)

### Community 56 - "Storefront: booking search and availability"
Cohesion: 0.22
Nodes (19): labelZonaWaktu(), parseParamCari(), periksaTanggal(), tanggalLokal(), ambilKetersediaanBooking(), ambilKuotaBooking(), ambilTawaranBooking(), bearerHeader() (+11 more)

### Community 57 - "Storefront: Akun notifikasi"
Cohesion: 0.17
Nodes (27): ambilPemberitahuan(), buatPortPenanda(), buatPortPeramban(), pushDidukungPeramban(), deteksiPlatform(), perangkatIni(), tujuanDitawarkan(), ambilHasil() (+19 more)

### Community 58 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 59 - "Storefront: analytics, theme and AWCMS client"
Cohesion: 0.06
Nodes (33): DEFAULT_THEME_COLORS, fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath() (+25 more)

### Community 60 - "Root tests: temp-tree cleanup and the document audit gate"
Cohesion: 0.08
Nodes (18): ADR-0002, ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run() (+10 more)

### Community 61 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 62 - "Gates: Audit data pribadi"
Cohesion: 0.14
Nodes (14): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+6 more)

### Community 63 - "Storefront: price formatting and product page"
Cohesion: 0.13
Nodes (13): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), formatDiscountPercent(), PRICE_FORMATTER, priceToNumber(), ADR-0003, formatRemaining() (+5 more)

### Community 64 - "Local CI: watcher state and locking"
Cohesion: 0.27
Nodes (15): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), fetchPullRequestInfo(), ghApiJson(), resolveRepo() (+7 more)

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
Cohesion: 0.16
Nodes (21): SITEMAP_SOURCES, chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), KATALOG_SITEMAP_SOURCE_NAMES, registerSitemapSource(), renderSitemapIndexXml() (+13 more)

### Community 73 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 74 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 75 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 76 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 77 - "Astro profile route injection"
Cohesion: 0.18
Nodes (16): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+8 more)

### Community 78 - "Storefront: marketing catalogue and CSP"
Cohesion: 0.08
Nodes (36): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+28 more)

### Community 79 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 80 - "Local CI: L1 security layer"
Cohesion: 0.22
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 81 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): isSiteProfile(), resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite (+5 more)

### Community 82 - "Storefront customer push"
Cohesion: 0.13
Nodes (28): DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama(), kunciServerKeBytes() (+20 more)

### Community 83 - "Storefront: colour contrast and accessible theme tokens"
Cohesion: 0.16
Nodes (14): contrastingForeground(), contrastRatio(), isValidHexColor(), relativeLuminance(), WCAG_AA_TEXT_CONTRAST, GET(), prerender, ATTRIBUTE_SECTION (+6 more)

### Community 84 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 85 - "PWA web manifest"
Cohesion: 0.22
Nodes (12): SITE_PROFILE, getSiteTheme(), buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput (+4 more)

### Community 86 - "Release: cosign, buildx and pinned image evidence"
Cohesion: 0.16
Nodes (13): buildBuildxArgs(), ociLabels(), cosignSignArgs(), cosignVerifyArgs(), shouldUploadTlog(), buildEvidence(), validateEvidence(), COSIGN_IMAGE (+5 more)

### Community 87 - "Read-aloud (dengar) player"
Cohesion: 0.21
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 88 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 89 - "Release: tag derivation and publish"
Cohesion: 0.30
Nodes (13): gitRunInherit(), computeLatestFlag(), deriveImageTags(), highestTag(), isValidTag(), matchesOwnRelease(), parseTag(), TAG_REGEX (+5 more)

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
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 95 - "Storefront: AWCMS origin configuration guard"
Cohesion: 0.22
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 96 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.15
Nodes (18): run, { values }, SITE_PROFILES, ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers() (+10 more)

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
Cohesion: 0.31
Nodes (10): EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS, LEG_GROUPS, LegGroup, LEGS (+2 more)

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
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, BreadcrumbItem, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 110 - "Product detail variant pricing"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 111 - "Storefront: push configuration guards and no service worker"
Cohesion: 0.10
Nodes (17): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, ADR-0049, PUSH_MARKER_KEY, PUSH_NOTICE_KEY, prerender (+9 more)

### Community 112 - "Consumer contract: schema reference collection"
Cohesion: 0.24
Nodes (13): asSet(), browserKeysOf(), collectRefs(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS (+5 more)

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

### Community 119 - "Template: no StarSender check and git worktrees"
Cohesion: 0.20
Nodes (10): gitRunOrThrow(), canSpawn(), configFiles(), FORBIDDEN_ASSIGNMENTS, listFiles(), makeTempCopy(), PROFILES, tempDirs (+2 more)

### Community 120 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 121 - "Local CI: OpenGrep JSON result parsing"
Cohesion: 0.29
Nodes (10): SAST_RULE_ID_PREFIX, EngineError, fatalReason(), isInRulesDir(), normalizeRuleId(), OpengrepReport, OpengrepSummary, parseOpengrepReport() (+2 more)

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

### Community 132 - "Gate: personal data detection rules"
Cohesion: 0.38
Nodes (9): applyAllowList(), covers(), isFakeNationalId(), isFakePhone(), isPlaceholderDomain(), longestRepeatedRun(), longestSequentialRun(), looksFake() (+1 more)

### Community 133 - "CI: GitHub Actions runner policy"
Cohesion: 0.25
Nodes (6): ci, CI_WORKFLOW, ciText, ADR-0063, STANDARD_RUNNERS, WORKFLOWS_DIR

### Community 134 - "Local CI: dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 135 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 136 - "Root dependency overrides"
Cohesion: 0.33
Nodes (6): overrides, css-what, sharp, shell-quote, smol-toml, source-map-js

### Community 137 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 143 - "Toolchain version tests"
Cohesion: 0.50
Nodes (3): orchestrate, pkg, VERSION

### Community 144 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 155 - "Storefront: push stub for builds"
Cohesion: 0.33
Nodes (6): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS

### Community 156 - "Local CI: fork pull request policy"
Cohesion: 0.48
Nodes (5): enforceForkPolicyOrThrow(), isFromFork(), PullRequestInfo, pullRequestInfoFromRest(), RestPullRequest

### Community 157 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 158 - "Storefront: build ID writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 159 - "Storefront: product label stylesheet"
Cohesion: 0.67
Nodes (3): labelClassName(), GET(), prerender

## Knowledge Gaps
- **1105 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1100 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `L1 tool installer and signature verification`, `Dependency freshness report tooling`, `Local CI: dependency audit exceptions`, `L1 runner: ecosystem detection, linters and gate`, `Template init: CLI and colour`, `Release & changeset tooling`, `L1 Bandit and PHPStan pinned install`, `Shared profile-route test harness`, `Storefront: build ID writer`, `Local CI: process execution, L1 layer and baselines`, `Local CI: step execution and leg runners`, `Local CI: orchestration, fork and commit statuses`, `Release: image build and signing pipeline`, `Local CI: OpenGrep command runner`, `Root tests: temp-tree cleanup and the document audit gate`, `Local CI: watcher state and locking`, `Gate: agent-instruction audit`, `E2E ports and global setup entry`, `Release: tag derivation and publish`, `Deploy preflight checks`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Subtree-write guard tests`, `Template: no StarSender check and git worktrees`, `Graph-update tool (knowledge:graph:update)`, `Obsidian export tool tests`?**
  _High betweenness centrality (0.314) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: site profile, static pages and footer` to `News feed, rubric and pagination`, `Booking contract and account reservations`, `Storefront: Masuk`, `Sitemap XML rendering`, `Static page & portable text rendering`, `Storefront: order page renderer`, `Site build-profile config`, `Storefront: social meta and section pages`, `Storefront: latest news and product catalogue index`, `Storefront: customer account session`, `Shared profile-route test harness`, `E2E accessibility and responsive specs`, `Storefront: blog posts, ad slots and legacy news redirects`, `Storefront: news and profile navigation`, `Storefront: media URLs and partner institutions`, `News search page`, `Storefront: price formatting and product page`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1105 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.04542124542124542 - nodes in this community are weakly interconnected._
- **Should `Documentation translation checks and stamping` be split into smaller, more focused modules?**
  _Cohesion score 0.13174603174603175 - nodes in this community are weakly interconnected._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.05694586312563841 - nodes in this community are weakly interconnected._