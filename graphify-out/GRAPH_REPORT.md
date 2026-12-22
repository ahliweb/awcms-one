# Graph Report - .  (2026-12-22)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4411 nodes · 10566 edges · 185 communities (169 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `20cb872e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Dependency freshness report tooling
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Dev server routing & Daerah panel
- Storefront dev stub server (awcms API)
- Commerce catalog wire types
- L1 runner: ecosystem detection, linters and gate
- Storefront: Akun klien
- Release & changeset tooling
- Site build-profile config
- Gate: document audit
- Storefront: price formatting and affiliate page
- L1 tool installer and signature verification
- Storefront build-id and stub lifecycle
- Repo: Scripts
- Shared profile-route test harness
- Storefront: customer account session
- Storefront: marketing catalogue and site profile
- Storefront: news and profile navigation
- Storefront: Masuk
- News feed, rubric and pagination
- L1 Bandit and PHPStan pinned install
- Storefront: text catalog
- Storefront: reservations on the account page
- Knowledge-graph gate (audit:graf)
- Push enrolment and sign-out flow
- Storefront: article view, dates and archive
- Gates: Audit data pribadi
- Share-row (bagikan) tests
- Storefront: shop client and region select
- Storefront customer push
- Customer session & wishlist sync
- Local CI: SAST rules and lock
- Seed-profile validation tests
- Storefront: Awcms analitik
- Local CI: step execution and leg runners
- Storefront: media resolution and partner pages
- Checkout region & courier lookups
- Storefront: accessibility preferences panel
- Storefront: route registry
- Static page & portable text rendering
- Storefront: social meta and section pages
- Translation mirror checks and stamping
- Storefront: checkout script and region select
- Release images and translation stamp tooling
- Storefront: footer and install-app prompt
- Gates: Data pribadi config
- Storefront: Akun notifikasi
- Obsidian export tool tests
- DNS manifest: CLI tests and fakes
- Storefront: site configuration and feeds
- Storefront: shopping cart contract and client
- Local CI: OpenGrep runner
- Storefront: environment and API client
- Local CI: process execution, L1 layer and baselines
- Storefront: AWCMS API client
- Blog & ad-placement fetch helpers
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Storefront: account reviews script
- Storefront theme and brand tokens
- Storefront: Akun privasi
- Template init: CLI and colour
- Local CI: disposable worktrees and sweep
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- template:init rewriters
- E2E global setup
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Local CI: orchestration, fork and commit statuses
- L1 dated OSV database snapshot
- Storefront: theme tokens and colours
- First-party analytics beacon
- Booking e2e helpers
- Gate: agent-instruction audit
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- Sitemap XML rendering
- Bun-only scanners
- Obsidian export tool
- Local CI: leg definitions and derived product
- DNS manifest: plan diff
- Single-flight guard and account messages
- Ad popup widget
- Local CI: L1 security layer
- Storefront: build locale configuration
- Astro profile route injection
- E2E ports and global setup entry
- Storefront: search listing client
- Release publishing and tags
- PWA web manifest
- Storefront: push stub for builds
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Legacy importer tests
- L1 exception register
- DNS manifest: Cloudflare provider
- Account address book
- Storefront: product listing script
- Push browser port permissions and subscription
- Newsletter form tests
- Storefront tsconfig compiler options
- Production compose tests
- Local CI: watch mode and state
- Storefront: legacy news redirects
- Storefront: CMS origin and analytics script
- Storefront tests: commerce isolation of berita and landing
- Local CI: orchestration and statuses
- Repo: Package
- Release publishing and notes
- Bun-only deployment manifest tests
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Storefront: accessibility CSS tests
- Storefront: popular-content analytics
- E2E accessibility and responsive specs
- BPS table row fixtures
- Deploy scenario test harness
- Storefront package.json manifest
- Storefront: early accessibility preferences
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- template:init removals and cleanup plan
- template:init CLI and color parsing
- Storefront: region API client
- Product detail variant pricing
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- kontrak package manifest
- Log redaction
- Subtree-write guard tests
- Local CI: OpenGrep report parsing
- Bun-only Dockerfile stage checks
- Storefront: product index filter
- Missing contact fallback test
- Single-flight contract test
- Obsidian export tests
- Storefront consumer contract scan
- Consumer contract: fixture build and slice compare
- Storefront: shop request wrapper
- Push-only service worker click handling
- No-prerender guard tests
- Security leg and audit exceptions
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
- Storefront: applying accessibility preferences
- Storefront: analytics initialisation
- Promo popup script
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Storefront build id writer
- Storefront: reduced motion preference
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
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
1. `bun` - 85 edges
2. `ROUTES` - 63 edges
3. `scripts` - 55 edges
4. `kirimPermintaan()` - 54 edges
5. `bacaSesi()` - 51 edges
6. `getSiteIdentity()` - 40 edges
7. `formatPrice()` - 37 edges
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 33 edges

## Surprising Connections (you probably didn't know these)
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/dengar-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/meta-sosial-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (185 total, 16 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (89): alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatHoldAktif(), buatPathPesan(), dariSen(), formatPersen() (+81 more)

### Community 1 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 2 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 3 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 4 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (66): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+58 more)

### Community 5 - "Storefront dev stub server (awcms API)"
Cohesion: 0.06
Nodes (67): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+59 more)

### Community 6 - "Commerce catalog wire types"
Cohesion: 0.05
Nodes (50): assertNeverProductStatus(), buildCategoryTree(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent (+42 more)

### Community 7 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 8 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (58): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+50 more)

### Community 9 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (54): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+46 more)

### Community 10 - "Site build-profile config"
Cohesion: 0.06
Nodes (48): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+40 more)

### Community 11 - "Gate: document audit"
Cohesion: 0.06
Nodes (52): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+44 more)

### Community 12 - "Storefront: price formatting and affiliate page"
Cohesion: 0.07
Nodes (53): AfiliasiKomisiHalaman, AkunPesananHalaman, formatPrice(), PRICE_FORMATTER, ADR-0003, Cart, PesananRenderer, PesananRenderRefs (+45 more)

### Community 13 - "L1 tool installer and signature verification"
Cohesion: 0.07
Nodes (52): Biner, argValue(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, main(), NAMA_BINER, OpsiPasang (+44 more)

### Community 14 - "Storefront build-id and stub lifecycle"
Cohesion: 0.06
Nodes (29): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+21 more)

### Community 15 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 16 - "Shared profile-route test harness"
Cohesion: 0.09
Nodes (38): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+30 more)

### Community 17 - "Storefront: customer account session"
Cohesion: 0.09
Nodes (43): keluar(), Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun (+35 more)

### Community 18 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.07
Nodes (39): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+31 more)

### Community 19 - "Storefront: news and profile navigation"
Cohesion: 0.08
Nodes (41): socialIcons, tokoAktif, rubrikColumn, year, daerahActive, RawInstitution, getResolvableRegionsByCode(), flattenRubrikTree() (+33 more)

### Community 20 - "Storefront: Masuk"
Cohesion: 0.08
Nodes (42): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+34 more)

### Community 21 - "News feed, rubric and pagination"
Cohesion: 0.07
Nodes (39): RawTerm, AuthorArchive, buildIndex(), buildRubrikForest(), collectAncestors(), collectDescendantSlugs(), DaerahArchive, DaerahLink (+31 more)

### Community 22 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (44): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+36 more)

### Community 23 - "Storefront: text catalog"
Cohesion: 0.06
Nodes (34): SiteLocale, locale, shellLang, tags, ADR-0064, pushErrors, push, ADR-0064 (+26 more)

### Community 24 - "Storefront: reservations on the account page"
Cohesion: 0.10
Nodes (41): HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), buatPathDetailReservasi(), catatanPembayaran(), DetailReservasi, formatSisa(), isNol() (+33 more)

### Community 25 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 26 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (29): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilAktifkan, HasilMatikan, HasilSesiBaru (+21 more)

### Community 27 - "Storefront: article view, dates and archive"
Cohesion: 0.09
Nodes (31): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+23 more)

### Community 28 - "Gates: Audit data pribadi"
Cohesion: 0.08
Nodes (36): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+28 more)

### Community 29 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 30 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (35): KetersediaanMenginap, KuotaBooking, TawaranBooking, ambilTawaranBooking(), bearerHeader(), CartLineStatus, CreateOrderRequest, createPaymentProofUploadSession() (+27 more)

### Community 31 - "Storefront customer push"
Cohesion: 0.10
Nodes (38): PUSH_WORKER_SCOPE, DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), kunciSama() (+30 more)

### Community 32 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 33 - "Local CI: SAST rules and lock"
Cohesion: 0.10
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 34 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 35 - "Storefront: Awcms analitik"
Cohesion: 0.09
Nodes (30): DEFAULT_IDENTITY, AwcmsApiError, detailCache, fetchStaticPage(), fetchStaticPageList(), getStaticPage(), isExpectedRefusal(), listStaticPages() (+22 more)

### Community 36 - "Local CI: step execution and leg runners"
Cohesion: 0.17
Nodes (29): alive(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups, run(), RunOptions (+21 more)

### Community 37 - "Storefront: media resolution and partner pages"
Cohesion: 0.09
Nodes (27): getAllInstitutions(), buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), chunk(), fetchMediaPublicOrigin() (+19 more)

### Community 38 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 39 - "Storefront: accessibility preferences panel"
Cohesion: 0.11
Nodes (26): A11Y_CHANGE_EVENT, A11Y_STORAGE_VERSION, ATTRIBUTES, clearAppliedPreferences(), clearStoredPreferences(), DEFAULT_PREFERENCES, OsPreferences, readStoredPreferences() (+18 more)

### Community 40 - "Storefront: route registry"
Cohesion: 0.17
Nodes (10): SEARCH_SURFACE, ROUTES, getStoreSettings(), getSiteIdentity(), isInstallHelpEnabled(), PUSH_SETTINGS_PATH, SIDENAV_ITEMS, SIDENAV_ITEMS (+2 more)

### Community 41 - "Static page & portable text rendering"
Cohesion: 0.10
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), collectGalleryMediaObjectIds(), documentHasPlayableVideo(), escapeHtml() (+24 more)

### Community 42 - "Storefront: social meta and section pages"
Cohesion: 0.08
Nodes (28): getPosts(), getRelatedPosts(), getVideo(), ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema() (+20 more)

### Community 43 - "Translation mirror checks and stamping"
Cohesion: 0.14
Nodes (27): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+19 more)

### Community 44 - "Storefront: checkout script and region select"
Cohesion: 0.13
Nodes (26): ambilPoin(), PESANAN_PHONE_KEY, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun (+18 more)

### Community 45 - "Release images and translation stamp tooling"
Cohesion: 0.16
Nodes (29): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+21 more)

### Community 46 - "Storefront: footer and install-app prompt"
Cohesion: 0.09
Nodes (16): detectInstallState(), INSTALL_HELP_PATH, InstallEnvironment, InstallState, applyInstallState(), FAILING_IMPACT, WCAG_TAGS, ACTIVE_PROFILE (+8 more)

### Community 47 - "Gates: Data pribadi config"
Cohesion: 0.08
Nodes (28): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+20 more)

### Community 48 - "Storefront: Akun notifikasi"
Cohesion: 0.15
Nodes (29): ambilPemberitahuan(), buatPortPenanda(), buatPortPeramban(), pushDidukungPeramban(), GalatPush, KeadaanPush, PESAN_PEMBERITAHUAN, textLocaleToSend() (+21 more)

### Community 49 - "Obsidian export tool tests"
Cohesion: 0.08
Nodes (17): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+9 more)

### Community 50 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 51 - "Storefront: site configuration and feeds"
Cohesion: 0.13
Nodes (21): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, BeritaFeedItem, getPost(), renderBeritaRssXml() (+13 more)

### Community 52 - "Storefront: shopping cart contract and client"
Cohesion: 0.20
Nodes (21): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+13 more)

### Community 53 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (25): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), bacaCatatanVerifikasi() (+17 more)

### Community 54 - "Storefront: environment and API client"
Cohesion: 0.13
Nodes (17): awcmsGet(), baseUrl(), Envelope, timeoutMs(), EnvSource, readEnv(), readEnvOr(), isValidGaMeasurementId() (+9 more)

### Community 55 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.19
Nodes (22): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+14 more)

### Community 56 - "Storefront: AWCMS API client"
Cohesion: 0.15
Nodes (19): ResolvedMedia, PostDetail, articleSocialMeta(), isHttpUrl(), listingSocialMeta(), MetaTag, ogImageMeta(), OgType (+11 more)

### Community 57 - "Blog & ad-placement fetch helpers"
Cohesion: 0.13
Nodes (17): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+9 more)

### Community 58 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 59 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 60 - "Storefront: account reviews script"
Cohesion: 0.14
Nodes (23): Percakapan, PercakapanHalaman, UlasanAkun, buildWhatsappAccountMessage(), appendConversationRows(), hideSubmitError(), loadDetail(), loadMore() (+15 more)

### Community 61 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 62 - "Storefront: Akun privasi"
Cohesion: 0.18
Nodes (20): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+12 more)

### Community 63 - "Template init: CLI and colour"
Cohesion: 0.20
Nodes (18): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), pruneAllowList(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, missingRequired() (+10 more)

### Community 64 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.14
Nodes (20): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), sweep(), uid, DEFAULT_MAX_AGE_MS, ignoreGone() (+12 more)

### Community 65 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 66 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 67 - "template:init rewriters"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 68 - "E2E global setup"
Cohesion: 0.14
Nodes (18): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+10 more)

### Community 69 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 70 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 71 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 72 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.20
Nodes (17): FORMS, main(), parseArgs(), main(), parseArgs(), enforceForkPolicyOrThrow(), fetchPullRequestInfo(), isFromFork() (+9 more)

### Community 73 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 74 - "Storefront: theme tokens and colours"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 75 - "First-party analytics beacon"
Cohesion: 0.17
Nodes (15): OpsiPenjagaUntuk, penjagaUntuk(), BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request() (+7 more)

### Community 76 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 77 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 78 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 79 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 80 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 81 - "Bun-only scanners"
Cohesion: 0.20
Nodes (20): token(), composeViolations(), BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_FILE (+12 more)

### Community 82 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 83 - "Local CI: leg definitions and derived product"
Cohesion: 0.16
Nodes (15): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+7 more)

### Community 84 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 85 - "Single-flight guard and account messages"
Cohesion: 0.13
Nodes (14): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, PenjagaTunggal (+6 more)

### Community 86 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 87 - "Local CI: L1 security layer"
Cohesion: 0.22
Nodes (18): adalahLockfile(), describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles() (+10 more)

### Community 88 - "Storefront: build locale configuration"
Cohesion: 0.18
Nodes (15): ADR-0064, SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), ADR-0064, DEFAULT_SITE_LOCALE, isSiteLocale() (+7 more)

### Community 89 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 90 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+5 more)

### Community 91 - "Storefront: search listing client"
Cohesion: 0.19
Nodes (15): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProdukIndexEntry, emptyState, grid, heading, paginationEl (+7 more)

### Community 92 - "Release publishing and tags"
Cohesion: 0.25
Nodes (13): buildEvidence(), validateEvidence(), computeLatestFlag(), checkPublishPreconditions(), deriveImageTags(), highestTag(), imageRepository(), isValidTag() (+5 more)

### Community 93 - "PWA web manifest"
Cohesion: 0.16
Nodes (14): run, { values }, SITE_PROFILE, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE (+6 more)

### Community 94 - "Storefront: push stub for builds"
Cohesion: 0.12
Nodes (13): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, FakeClient (+5 more)

### Community 95 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 96 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 97 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 98 - "L1 exception register"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 99 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 100 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 101 - "Storefront: product listing script"
Cohesion: 0.17
Nodes (16): ProductSort, ProdukIndexFilter, applyAndRender(), countEl, emptyState, form, grid, isProductSort() (+8 more)

### Community 102 - "Push browser port permissions and subscription"
Cohesion: 0.18
Nodes (9): aktifkanPerangkat(), DepsPush, PortPeramban, consentVersionForPage(), isGrantedUnderPageText(), consentSent(), OLD, ADR-0064 (+1 more)

### Community 103 - "Newsletter form tests"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 104 - "Storefront tsconfig compiler options"
Cohesion: 0.12
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 105 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 106 - "Local CI: watch mode and state"
Cohesion: 0.29
Nodes (13): hasRecordedResult(), listOpenPrs(), main(), OpenPr, recordResult(), ghApiJson(), ciDefinitionHash(), listFilesRecursive() (+5 more)

### Community 107 - "Storefront: legacy news redirects"
Cohesion: 0.18
Nodes (11): getLegacyRedirectRows(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET(), prerender (+3 more)

### Community 108 - "Storefront: CMS origin and analytics script"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 109 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 110 - "Local CI: orchestration and statuses"
Cohesion: 0.18
Nodes (12): ADR-0021, orchestrate, pkg, VERSION, RepoRef, OrchestrateOptions, OrchestrateResult, postStatus() (+4 more)

### Community 111 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 112 - "Release publishing and notes"
Cohesion: 0.25
Nodes (11): readFileIfPresent(), gitRunInherit(), runCapture(), runCaptureOrThrow(), fail(), log(), main(), parseArgs() (+3 more)

### Community 113 - "Bun-only deployment manifest tests"
Cohesion: 0.13
Nodes (12): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, pkg, REPO_ROOT (+4 more)

### Community 114 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 115 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 116 - "Storefront: accessibility CSS tests"
Cohesion: 0.14
Nodes (9): prerender, ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section() (+1 more)

### Community 117 - "Storefront: popular-content analytics"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 118 - "E2E accessibility and responsive specs"
Cohesion: 0.17
Nodes (11): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+3 more)

### Community 119 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 120 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 121 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 122 - "Storefront: early accessibility preferences"
Cohesion: 0.19
Nodes (10): A11Y_STORAGE_KEY, A11yPreferences, isTextSize(), parsePreferences(), Attributes, fakeRoot(), runEarly(), SOURCE (+2 more)

### Community 123 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 124 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 125 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 126 - "template:init removals and cleanup plan"
Cohesion: 0.23
Nodes (10): ALLOW_LIST_PATH, listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, isDir(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES (+2 more)

### Community 127 - "template:init CLI and color parsing"
Cohesion: 0.24
Nodes (11): applyColorDefaults(), BOOLEAN_FLAGS, FLAG_KEYS, PROFILES, REQUIRED_FLAGS, USAGE, validateFlags(), darken() (+3 more)

### Community 128 - "Storefront: region API client"
Cohesion: 0.30
Nodes (10): buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), listLintasKalimantanProvinces(), listRegions(), matchesProvinceName(), regenciesCache (+2 more)

### Community 129 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 130 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 131 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 132 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 133 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 134 - "Log redaction"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 135 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 136 - "Local CI: OpenGrep report parsing"
Cohesion: 0.29
Nodes (10): SAST_RULE_ID_PREFIX, EngineError, fatalReason(), isInRulesDir(), normalizeRuleId(), OpengrepReport, OpengrepSummary, parseOpengrepReport() (+2 more)

### Community 137 - "Bun-only Dockerfile stage checks"
Cohesion: 0.33
Nodes (10): activeLines(), argDefaults(), countOf(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), isPinnedTag() (+2 more)

### Community 138 - "Storefront: product index filter"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 139 - "Missing contact fallback test"
Cohesion: 0.19
Nodes (6): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 140 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 141 - "Obsidian export tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 142 - "Storefront consumer contract scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 143 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 144 - "Storefront: shop request wrapper"
Cohesion: 0.25
Nodes (3): Envelope, STOREFRONT_PATH_PREFIX, TokoApiError

### Community 145 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 146 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 147 - "Security leg and audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 148 - "Storefront: latest news feed"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 149 - "News search page"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 150 - "Root dependency overrides"
Cohesion: 0.29
Nodes (7): overrides, css-what, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 151 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 152 - "Toolchain: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 153 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 154 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 155 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 156 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 157 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 158 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 159 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 160 - "Storefront: applying accessibility preferences"
Cohesion: 0.60
Nodes (3): applyPreferences(), AttributeTarget, toggleAttribute()

### Community 162 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 164 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 166 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 167 - "Storefront build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 172 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1144 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1139 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Dependency freshness report tooling`, `Subtree-write guard tests`, `L1 runner: ecosystem detection, linters and gate`, `Release & changeset tooling`, `Missing contact fallback test`, `Gate: document audit`, `Obsidian export tests`, `L1 tool installer and signature verification`, `Shared profile-route test harness`, `Security leg and audit exceptions`, `L1 Bandit and PHPStan pinned install`, `Booking build smoke test`, `Gates: Audit data pribadi`, `Social meta build smoke test`, `Seed-profile validation tests`, `Sidebar build smoke test`, `Local CI: step execution and leg runners`, `Graph-update tool (knowledge:graph:update)`, `Storefront build id writer`, `Release images and translation stamp tooling`, `Obsidian export tool tests`, `Local CI: OpenGrep runner`, `Local CI: process execution, L1 layer and baselines`, `Local CI: disposable worktrees and sweep`, `Local CI: orchestration, fork and commit statuses`, `Gate: agent-instruction audit`, `E2E ports and global setup entry`, `Local CI: watch mode and state`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `Release publishing and notes`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`?**
  _High betweenness centrality (0.266) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Commerce catalog wire types`, `Site build-profile config`, `Storefront: price formatting and affiliate page`, `Shared profile-route test harness`, `Storefront: marketing catalogue and site profile`, `Storefront: news and profile navigation`, `Storefront: Masuk`, `News feed, rubric and pagination`, `News search page`, `Storefront: reservations on the account page`, `Storefront: article view, dates and archive`, `Storefront: media resolution and partner pages`, `Storefront: social meta and section pages`, `Storefront: footer and install-app prompt`, `Storefront: site configuration and feeds`, `Storefront: environment and API client`, `Storefront: AWCMS API client`, `Blog & ad-placement fetch helpers`, `Storefront: account reviews script`, `Storefront: legacy news redirects`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1144 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.05375139977603583 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._
- **Should `CMS seed CLI` be split into smaller, more focused modules?**
  _Cohesion score 0.05540499849442939 - nodes in this community are weakly interconnected._