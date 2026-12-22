# Graph Report - .  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4404 nodes · 10580 edges · 180 communities (163 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.61)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7c7470ee`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- Storefront: route registry
- Commerce catalog wire types
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Storefront dev stub server (awcms API)
- L1 runner: ecosystem detection, linters and gate
- Storefront: news and profile navigation
- Storefront: Akun klien
- Storefront: Masuk
- Storefront: marketing catalogue and site profile
- Storefront: shop client and region select
- L1 tool installer and signature verification
- Storefront: shopping cart contract and client
- Storefront theme and brand tokens
- Shared profile-route test harness
- Site build-profile config
- Repo: Scripts
- Stored shopper session and wishlist sync
- L1 Bandit and PHPStan pinned install
- Storefront: social meta and section pages
- Local CI: orchestration, fork and commit statuses
- Storefront: Awcms analitik
- Knowledge-graph gate (audit:graf)
- Blog & ad-placement fetch helpers
- Storefront build-id and stub lifecycle
- Local CI: step execution and leg runners
- Push enrolment and sign-out flow
- Share-row (bagikan) tests
- Storefront customer push
- Local CI: SAST rules and lock
- Storefront: Akun privasi
- Release images and translation stamp tooling
- Local CI: process execution, L1 layer and baselines
- Dev server routing & Daerah panel
- Checkout region & courier lookups
- Translation mirror checks and stamping
- Static page & portable text rendering
- Storefront: Akun notifikasi
- Storefront: text catalog
- Storefront: checkout script and region select
- Storefront: build locale configuration
- Gate: document audit
- DNS manifest: CLI tests and fakes
- News navigation and rubric pages
- Customer session & wishlist sync
- Seed-profile validation tests
- Redirect rules of the static server
- E2E accessibility and responsive specs
- Sitemap XML rendering
- Local CI: orchestration and statuses
- Local CI: OpenGrep runner
- Storefront: accessibility preferences panel
- Tooling: Lib storefront consumer contract
- Legacy seputarborneo importer
- Gates: Audit data pribadi
- Release publishing and tags
- template:init removals and cleanup plan
- CMS API fetch client
- template:init rewriters
- Storefront: customer account session
- Single-flight guard and account messages
- Obsidian export tests
- Root tests: Fixture skema
- DNS manifest: records and parsing
- Local CI: disposable worktrees and sweep
- Tooling: Knowledge graph combine
- L1 dated OSV database snapshot
- E2E ports and global setup entry
- E2E global setup
- First-party analytics beacon
- Bun-only scanners
- Booking e2e helpers
- Gate: agent-instruction audit
- Gate: Bun-only scan and runtime entrypoints
- Consumer contract: the root gate's own tests
- DNS manifest: command line
- Storefront: search listing client
- Obsidian export tool
- DNS manifest: plan diff
- template:init CLI and color parsing
- Astro profile route injection
- Ad popup widget
- Local CI: leg definitions and derived product
- Local CI: L1 security layer
- Storefront: affiliate contract and capture
- Booking search script
- Semver and changeset bump rules
- Release cutting tool
- Legacy importer tests
- L1 exception register
- DNS manifest: Cloudflare provider
- Account address book
- Storefront: product listing script
- Push-only service worker click handling
- Read-aloud (dengar) player
- Newsletter form tests
- Storefront tsconfig compiler options
- Production compose tests
- Deploy preflight wrapper
- Version mirror checks
- Affiliate account page script
- Storefront: CMS origin and analytics script
- Build canary for fixture data
- Storefront tests: commerce isolation of berita and landing
- Changelog section extraction
- Gates: Data pribadi config
- Repo: Package
- Bun-only deployment manifest tests
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Storefront: popular-content analytics
- Personal data audit tests
- BPS table row fixtures
- Push browser port permissions and subscription
- PWA web manifest
- Reading preference logic and tests
- Deploy scenario test harness
- Storefront package.json manifest
- Media origins in the CSP
- Storefront: early accessibility preferences
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Customer push device and status contract
- Consumer contract: schema reference collection
- Storefront package scripts
- Storefront build id writer
- kontrak package manifest
- Log redaction
- Subtree-write guard tests
- Bun-only Dockerfile stage checks
- No StarSender in the template
- Single-flight contract test
- Release backlog gate
- Gate test scope and template gates
- Storefront consumer contract scan
- Consumer contract: fixture build and slice compare
- No-prerender guard tests
- Root dependency overrides
- Contract import-direction test
- Consumer contract: bundle and fixture paths
- Push key and guard helpers
- Booking build smoke test
- Social meta build smoke test
- Bun runtime smoke test of images
- Stale-phrase prose check
- packages/config manifest
- Gate report builder
- packages/gerbang manifest
- Storefront: accessibility CSS tests
- Storefront: analytics initialisation
- Promo popup script
- Missing contact fallback test
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Storefront: reduced motion preference
- Share buttons build check
- Read aloud build check
- Footer contrast tests
- Institution logo build check
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Payment gateway build check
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
10. `TokoApiError` - 33 edges

## Surprising Connections (you probably didn't know these)
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/bagikan-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/dengar-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (180 total, 17 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (114): HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatHoldAktif() (+106 more)

### Community 1 - "Storefront: article view, dates and archive"
Cohesion: 0.04
Nodes (81): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+73 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.05
Nodes (87): fixture(), FIXTURES, HOLD, json(), valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs() (+79 more)

### Community 3 - "Storefront: route registry"
Cohesion: 0.06
Nodes (44): rubrikColumn, year, SEARCH_SURFACE, SITE_PROFILE_ENV, ROUTES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig (+36 more)

### Community 4 - "Commerce catalog wire types"
Cohesion: 0.04
Nodes (60): assertNeverProductStatus(), buildCategoryTree(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent (+52 more)

### Community 5 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 6 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 7 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 8 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahLockfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama() (+62 more)

### Community 9 - "Storefront: news and profile navigation"
Cohesion: 0.05
Nodes (55): socialIcons, tokoAktif, daerahActive, getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList() (+47 more)

### Community 10 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (57): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+49 more)

### Community 11 - "Storefront: Masuk"
Cohesion: 0.07
Nodes (57): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, UlasanAkun, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci() (+49 more)

### Community 12 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (46): CSP_NEEDS, getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+38 more)

### Community 13 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (52): AkunPesananHalaman, ambilPesananAkunByKode(), KetersediaanMenginap, KuotaBooking, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS (+44 more)

### Community 14 - "L1 tool installer and signature verification"
Cohesion: 0.07
Nodes (53): Biner, argValue(), bacaCatatanVerifikasi(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, kunciPlatform(), main() (+45 more)

### Community 15 - "Storefront: shopping cart contract and client"
Cohesion: 0.08
Nodes (48): findVariantForSelection(), addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity() (+40 more)

### Community 16 - "Storefront theme and brand tokens"
Cohesion: 0.06
Nodes (41): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, chunk() (+33 more)

### Community 17 - "Shared profile-route test harness"
Cohesion: 0.09
Nodes (39): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+31 more)

### Community 18 - "Site build-profile config"
Cohesion: 0.07
Nodes (41): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+33 more)

### Community 19 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 20 - "Stored shopper session and wishlist sync"
Cohesion: 0.08
Nodes (36): simpanWishlistAkun(), Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun (+28 more)

### Community 21 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.09
Nodes (47): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+39 more)

### Community 22 - "Storefront: social meta and section pages"
Cohesion: 0.09
Nodes (36): absoluteUrl(), ResolvedMedia, getRelatedPosts(), PostDetail, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema() (+28 more)

### Community 23 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.11
Nodes (34): FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs(), main() (+26 more)

### Community 24 - "Storefront: Awcms analitik"
Cohesion: 0.07
Nodes (35): AwcmsApiError, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin(), isExpectedRefusal() (+27 more)

### Community 25 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 26 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (31): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+23 more)

### Community 27 - "Storefront build-id and stub lifecycle"
Cohesion: 0.08
Nodes (21): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+13 more)

### Community 28 - "Local CI: step execution and leg runners"
Cohesion: 0.14
Nodes (33): CMS, alive(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), ADR-0021, DEFAULT_KILL_GRACE_MS, describeFailure() (+25 more)

### Community 29 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (29): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru, infoDari() (+21 more)

### Community 30 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 31 - "Storefront customer push"
Cohesion: 0.10
Nodes (38): PUSH_WORKER_SCOPE, DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush (+30 more)

### Community 32 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (37): ADR-0060, COMMIT, dirs, fixture(), put(), temp(), writeRules(), main() (+29 more)

### Community 33 - "Storefront: Akun privasi"
Cohesion: 0.09
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 34 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 35 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.13
Nodes (31): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+23 more)

### Community 36 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (31): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+23 more)

### Community 37 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 38 - "Translation mirror checks and stamping"
Cohesion: 0.13
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 39 - "Static page & portable text rendering"
Cohesion: 0.12
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), collectGalleryMediaObjectIds(), documentHasPlayableVideo(), escapeHtml() (+24 more)

### Community 40 - "Storefront: Akun notifikasi"
Cohesion: 0.15
Nodes (31): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+23 more)

### Community 41 - "Storefront: text catalog"
Cohesion: 0.11
Nodes (21): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+13 more)

### Community 42 - "Storefront: checkout script and region select"
Cohesion: 0.14
Nodes (25): PESANAN_PHONE_KEY, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun, keepDigitsAndLeadingPlus() (+17 more)

### Community 43 - "Storefront: build locale configuration"
Cohesion: 0.10
Nodes (23): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+15 more)

### Community 44 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 45 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 46 - "News navigation and rubric pages"
Cohesion: 0.11
Nodes (25): NavItem, PROFILE_NAV_DYNAMIC, flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), selectNavUtamaRubrik() (+17 more)

### Community 47 - "Customer session & wishlist sync"
Cohesion: 0.19
Nodes (21): loadWishlist(), removeFromWishlist(), saveWishlist(), toggleWishlist(), addWishlistItem(), createEmptyWishlist(), isIsoDateString(), isWishlisted() (+13 more)

### Community 48 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 49 - "Redirect rules of the static server"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 50 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 51 - "Sitemap XML rendering"
Cohesion: 0.16
Nodes (21): SITEMAP_SOURCES, chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), KATALOG_SITEMAP_SOURCE_NAMES, registerSitemapSource(), renderSitemapIndexXml() (+13 more)

### Community 52 - "Local CI: orchestration and statuses"
Cohesion: 0.12
Nodes (21): ADR-0021, PKG, orchestrate, pkg, VERSION, LegDefinition, BunPinResult, checkBunPin() (+13 more)

### Community 53 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (24): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), tulisCatatanVerifikasi() (+16 more)

### Community 54 - "Storefront: accessibility preferences panel"
Cohesion: 0.15
Nodes (21): A11Y_CHANGE_EVENT, A11Y_STORAGE_VERSION, applyPreferences(), AttributeTarget, clearAppliedPreferences(), OsPreferences, readStoredPreferences(), resolveEffectivePreferences() (+13 more)

### Community 55 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.10
Nodes (24): ADR-0024, ALL, bop(), buildFixture(), buildSlice(), collectRefs(), COMPOSITION, direct() (+16 more)

### Community 56 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 57 - "Gates: Audit data pribadi"
Cohesion: 0.13
Nodes (23): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+15 more)

### Community 58 - "Release publishing and tags"
Cohesion: 0.19
Nodes (19): readFileIfPresent(), gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository() (+11 more)

### Community 59 - "template:init removals and cleanup plan"
Cohesion: 0.16
Nodes (19): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), ALLOW_LIST_PATH, pruneAllowList(), describeChecklist(), POST_INIT_CHECKLIST, listMarkdownFiles() (+11 more)

### Community 60 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 61 - "template:init rewriters"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 62 - "Storefront: customer account session"
Cohesion: 0.19
Nodes (21): hapusSesi(), HasilKeluar, adaPenandaPush(), bersihkanSebelumSesiBaru(), keluarDenganPush(), keluarLokalDenganPush(), muatAlur(), hideSubmitError() (+13 more)

### Community 63 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 64 - "Obsidian export tests"
Cohesion: 0.11
Nodes (16): ADR-0042, cleanup, run(), SCRIPT, cleanup, run(), SCRIPT, buildFixture() (+8 more)

### Community 65 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 66 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 67 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.15
Nodes (20): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid, DEFAULT_MAX_AGE_MS (+12 more)

### Community 68 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 69 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 70 - "E2E ports and global setup entry"
Cohesion: 0.13
Nodes (15): run, { values }, resolveSiteProfile(), SITE_PROFILES, api(), register(), Sesi, buildAndServe() (+7 more)

### Community 71 - "E2E global setup"
Cohesion: 0.15
Nodes (17): PUSH_WORKER_PATH, api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock() (+9 more)

### Community 72 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 73 - "Bun-only scanners"
Cohesion: 0.19
Nodes (21): token(), composeViolations(), BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_FILE (+13 more)

### Community 74 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 75 - "Gate: agent-instruction audit"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 76 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.11
Nodes (18): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), PROFILES, read(), readJson(), REPO_ROOT (+10 more)

### Community 77 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 78 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 79 - "Storefront: search listing client"
Cohesion: 0.17
Nodes (17): preferredScrollBehavior(), ScrollWindow, filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProdukIndexEntry, emptyState, grid (+9 more)

### Community 80 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 81 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 82 - "template:init CLI and color parsing"
Cohesion: 0.20
Nodes (16): applyPlan(), applyColorDefaults(), BOOLEAN_FLAGS, FLAG_KEYS, missingRequired(), parseArgs(), PROFILES, promptForMissing() (+8 more)

### Community 83 - "Astro profile route injection"
Cohesion: 0.19
Nodes (17): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+9 more)

### Community 84 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 85 - "Local CI: leg definitions and derived product"
Cohesion: 0.17
Nodes (14): CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, DISABLED_LEG_GROUPS, filterDisabledGroups(), findLeg(), LEG_CONTEXTS (+6 more)

### Community 86 - "Local CI: L1 security layer"
Cohesion: 0.23
Nodes (17): describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary, LayerResult, listTrackedFiles(), osvLockfiles() (+9 more)

### Community 87 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 88 - "Booking search script"
Cohesion: 0.22
Nodes (17): buatPathPesan(), labelZonaWaktu(), tanggalLokal(), TawaranBooking, ambilKetersediaanBooking(), applyOffering(), clearError(), currentOffering() (+9 more)

### Community 89 - "Semver and changeset bump rules"
Cohesion: 0.27
Nodes (15): CHANGESET_IMPACTS, CHANGESET_TYPES, isChangesetFile(), parseChangeset(), validateChangeset(), atLeastAsSignificant(), BUMP_LEVELS, bumpVersion() (+7 more)

### Community 90 - "Release cutting tool"
Cohesion: 0.11
Nodes (17): changesetBody(), apply, args, auditExit, body, changesetContent, commit, derivedLevel (+9 more)

### Community 91 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 92 - "L1 exception register"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 93 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 94 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 95 - "Storefront: product listing script"
Cohesion: 0.17
Nodes (16): ProductSort, ProdukIndexFilter, applyAndRender(), countEl, emptyState, form, grid, isProductSort() (+8 more)

### Community 96 - "Push-only service worker click handling"
Cohesion: 0.15
Nodes (11): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text(), FakeClient, Harness, Listener (+3 more)

### Community 97 - "Read-aloud (dengar) player"
Cohesion: 0.21
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 98 - "Newsletter form tests"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 99 - "Storefront tsconfig compiler options"
Cohesion: 0.12
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 100 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 101 - "Deploy preflight wrapper"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 102 - "Version mirror checks"
Cohesion: 0.19
Nodes (14): applyMirrorPlan(), findMirrorMismatches(), loadMirrors(), locate(), MIRRORS_CONFIG_PATH, parseMirrorConfig(), planMirrors(), dirs (+6 more)

### Community 103 - "Affiliate account page script"
Cohesion: 0.22
Nodes (15): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+7 more)

### Community 104 - "Storefront: CMS origin and analytics script"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 105 - "Build canary for fixture data"
Cohesion: 0.19
Nodes (13): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+5 more)

### Community 106 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 107 - "Changelog section extraction"
Cohesion: 0.19
Nodes (10): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), run(), SCRIPT, WORKFLOWS_DIR (+2 more)

### Community 108 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (15): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, MOBILE_PHONE_PATTERN (+7 more)

### Community 109 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 110 - "Bun-only deployment manifest tests"
Cohesion: 0.13
Nodes (12): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, pkg, REPO_ROOT (+4 more)

### Community 111 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 112 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 113 - "Storefront: popular-content analytics"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 114 - "Personal data audit tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 115 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 116 - "Push browser port permissions and subscription"
Cohesion: 0.21
Nodes (6): SiteLocale, PushErrorsCatalog, aktifkanPerangkat(), PortPeramban, lamaTunggu(), petakanGalat()

### Community 117 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 118 - "Reading preference logic and tests"
Cohesion: 0.18
Nodes (8): ATTRIBUTES, clearStoredPreferences(), DEFAULT_PREFERENCES, serializePreferences(), StorageLike, writeStoredPreferences(), ALL_ON, throwingStorage

### Community 119 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 120 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 121 - "Media origins in the CSP"
Cohesion: 0.24
Nodes (10): buildCsp(), CSP, sanitizeOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002 (+2 more)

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

### Community 126 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 127 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 128 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 129 - "Storefront build id writer"
Cohesion: 0.16
Nodes (7): buildId, OUT_PATH, resolveBuildId(), cleanup, fixture(), run(), SCRIPT

### Community 130 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 131 - "Log redaction"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 132 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 133 - "Bun-only Dockerfile stage checks"
Cohesion: 0.33
Nodes (10): activeLines(), argDefaults(), countOf(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), isPinnedTag() (+2 more)

### Community 134 - "No StarSender in the template"
Cohesion: 0.24
Nodes (7): canSpawn(), configFiles(), FORBIDDEN_ASSIGNMENTS, listFiles(), makeTempCopy(), PROFILES, tempDirs

### Community 135 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 136 - "Release backlog gate"
Cohesion: 0.22
Nodes (5): dated, oldest, pending, reporter, todayIso

### Community 137 - "Gate test scope and template gates"
Cohesion: 0.31
Nodes (4): canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 138 - "Storefront consumer contract scan"
Cohesion: 0.28
Nodes (9): BROWSER_DIRS, extractPathLiterals(), normaliseStorefrontPath(), RENDER_DIRS, scanBrowserCallSources(), scanBuildReadSources(), stringConstants(), stripComments() (+1 more)

### Community 139 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.39
Nodes (9): compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey(), runChecks() (+1 more)

### Community 140 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 141 - "Root dependency overrides"
Cohesion: 0.29
Nodes (7): overrides, css-what, semver, sharp, shell-quote, smol-toml, source-map-js

### Community 142 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 143 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 144 - "Push key and guard helpers"
Cohesion: 0.47
Nodes (4): adaPenanda(), jagaPenandaPush(), PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 145 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 146 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 147 - "Bun runtime smoke test of images"
Cohesion: 0.33
Nodes (5): ADR-0002, GOOD, REPO_ROOT, SCRIPT, smoke()

### Community 148 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 149 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 150 - "Gate report builder"
Cohesion: 0.40
Nodes (3): formatReport(), SCRIPT_DIRS, scripts

### Community 151 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 154 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 155 - "Missing contact fallback test"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 157 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 159 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 161 - "Share buttons build check"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 162 - "Read aloud build check"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 164 - "Institution logo build check"
Cohesion: 0.50
Nodes (3): ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 167 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1131 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1126 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Storefront build id writer`, `Dependency freshness report tooling`, `Subtree-write guard tests`, `No StarSender in the template`, `L1 runner: ecosystem detection, linters and gate`, `Gate test scope and template gates`, `L1 tool installer and signature verification`, `Booking build smoke test`, `Social meta build smoke test`, `Shared profile-route test harness`, `Bun runtime smoke test of images`, `L1 Bandit and PHPStan pinned install`, `Local CI: orchestration, fork and commit statuses`, `Missing contact fallback test`, `Sidebar build smoke test`, `Local CI: step execution and leg runners`, `Graph-update tool (knowledge:graph:update)`, `Share buttons build check`, `Read aloud build check`, `Local CI: process execution, L1 layer and baselines`, `Institution logo build check`, `Release images and translation stamp tooling`, `Translation mirror checks and stamping`, `Payment gateway build check`, `Storefront: build locale configuration`, `Local CI: orchestration and statuses`, `Local CI: OpenGrep runner`, `Release publishing and tags`, `Obsidian export tests`, `Local CI: disposable worktrees and sweep`, `E2E ports and global setup entry`, `Gate: agent-instruction audit`, `Deploy preflight wrapper`, `Version mirror checks`, `Storefront tests: commerce isolation of berita and landing`, `Changelog section extraction`, `Repo: Package`, `MySQL dump reader`, `Personal data audit tests`, `BPS table row fixtures`, `Deploy scenario test harness`?**
  _High betweenness centrality (0.285) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Booking contract and account reservations`, `Storefront: article view, dates and archive`, `Commerce catalog wire types`, `Storefront: news and profile navigation`, `Storefront: Masuk`, `Storefront: marketing catalogue and site profile`, `Storefront: shop client and region select`, `News navigation and rubric pages`, `Shared profile-route test harness`, `Site build-profile config`, `Sitemap XML rendering`, `Stored shopper session and wishlist sync`, `Storefront: social meta and section pages`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Why does `removeTempTree()` connect `Obsidian export tests` to `Storefront build id writer`, `Dependency freshness report tooling`, `Subtree-write guard tests`, `No StarSender in the template`, `Gate test scope and template gates`, `Bun runtime smoke test of images`, `Local CI: orchestration, fork and commit statuses`, `Local CI: step execution and leg runners`, `Local CI: SAST rules and lock`, `Translation mirror checks and stamping`, `Local CI: OpenGrep runner`, `template:init removals and cleanup plan`, `Local CI: disposable worktrees and sweep`, `Gate: agent-instruction audit`, `Consumer contract: the root gate's own tests`, `Production compose tests`, `Version mirror checks`, `Changelog section extraction`, `Personal data audit tests`, `Deploy scenario test harness`, `Media origins in the CSP`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1131 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04651472744235639 - nodes in this community are weakly interconnected._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.035507985049269455 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.054464703132304816 - nodes in this community are weakly interconnected._