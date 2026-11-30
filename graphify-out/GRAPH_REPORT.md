# Graph Report - .  (2026-12-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3722 nodes · 8817 edges · 148 communities (129 shown, 19 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.6)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1b46d2a5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- OpenGrep SAST scan and adoption baseline
- Booking contract and account reservations
- Release image build tooling
- News feed, rubric and pagination
- Cart contract and cart client
- Dependency freshness report tooling
- Local CI fork and git helpers
- CMS seed CLI
- Storefront dev stub server (awcms API)
- Dev server routing & Daerah panel
- Template init planner
- Marketing data client
- Reading-preferences panel e2e
- News navigation
- Gate report formatter
- Order status pages and rendering
- Site identity composition
- Storefront: Akun klien
- Release & changeset tooling
- Storefront: Media
- Site build-profile config
- Storefront: Masuk
- Static page & portable text rendering
- Account contract types (akun-kontrak)
- Article/video schema & breadcrumbs
- Repo: Scripts
- Knowledge-graph gate (audit:graf)
- Shared profile-route test harness
- Blog & ad-placement fetch helpers
- Storefront: AWCMS API client
- Storefront customer push
- Share-row (bagikan) tests
- Customer session & wishlist sync
- Storefront: Akun privasi
- First-party analytics beacon
- Seed-profile validation tests
- Product listing filters & sort
- Checkout region & courier lookups
- Commerce catalog wire types
- Storefront package.json manifest
- Push enrolment and sign-out flow
- Storefront: Booking pesan
- Tooling: Lib storefront consumer contract
- Storefront: Akun notifikasi
- Storefront build-id and stub lifecycle
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Push enrolment flow and keys
- Root tests: Fixture skema
- CMS API fetch client
- Customer push device and status contract
- Single-flight guard and account messages
- Tooling: Knowledge graph combine
- Storefront: theme tokens from the CMS
- Booking e2e helpers
- Consumer contract: the root gate's own tests
- Reading-preferences settings and early apply
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- Astro profile route injection
- Ad popup widget
- E2E ports and global setup entry
- Storefront: site identity and sitemap sources
- PWA web manifest
- Storefront: a11y preferences store
- Account address book
- Legacy importer tests
- Read-aloud (dengar) player
- Gates: Data pribadi config
- WhatsApp fallback and account status labels
- Production compose tests
- Gates: Audit data pribadi
- MySQL dump reader
- Storefront: Awcms analitik
- E2E accessibility and responsive specs
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- Storefront: a11y preference attributes and defaults
- Deploy scenario test harness
- Repo: Package
- Storefront e2e: accessibility audit spec
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Consumer contract: schema reference collection
- Review list rendering and status tones
- Product detail variant pricing
- Storefront: Bun
- Product JSON-LD and catalog
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Subtree-write guard tests
- Consumer contract: fixture build and slice compare
- Reading-preferences CSS invariants test
- Gates: Data pribadi
- Storefront: catalog search index and price compare
- Single-flight contract test
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- Storefront: recent-news section loader
- Storefront: news search page
- Root tests: Audit graf tests
- Contract import-direction test
- Consumer contract: bundle and fixture paths
- Storefront: Booking build smoke tests
- Social-meta build-smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Release audit tests
- Root tests: Deploy smoke bun runtime tests
- Storefront: early a11y bootstrap route
- Storefront: Google Analytics bootstrap
- Promo popup script
- Storefront: Kontak fallback null tests
- Sidebar build smoke tests
- Root dependency overrides
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Build id writer script
- Storefront: reduced-motion probe
- Storefront: Bagikan build smoke tests
- Storefront: Dengar build smoke tests
- Footer contrast tests
- Storefront: Logo instansi build smoke tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Storefront: Afiliasi build smoke tests
- Storefront: Daftar ketuk ganda tests
- Storefront global CSS fonts test
- Storefront: Pesan build smoke tests
- Offsite backup copy script
- Repo: Repository
- Workspace member globs
- Postgres least-privilege role init
- Backup compose runner
- Production deploy entrypoint
- Remote deploy trigger
- Production healthcheck
- Production rollback

## God Nodes (most connected - your core abstractions)
1. `bun` - 67 edges
2. `ROUTES` - 63 edges
3. `kirimPermintaan()` - 54 edges
4. `bacaSesi()` - 51 edges
5. `scripts` - 47 edges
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
- `run()` --references--> `bun`  [EXTRACTED]
  tests/audit-rilis.test.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/akun-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (148 total, 19 thin omitted)

### Community 0 - "OpenGrep SAST scan and adoption baseline"
Cohesion: 0.05
Nodes (79): redactLine(), redactText(), valid, ADR-0060, alive(), waitGone(), ADR-0060, fakeBearerValue (+71 more)

### Community 1 - "Booking contract and account reservations"
Cohesion: 0.05
Nodes (98): ADR-0045, labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan() (+90 more)

### Community 2 - "Release image build tooling"
Cohesion: 0.06
Nodes (79): ADR-0020, DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage() (+71 more)

### Community 3 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (76): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+68 more)

### Community 4 - "Cart contract and cart client"
Cohesion: 0.05
Nodes (75): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+67 more)

### Community 5 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 6 - "Local CI fork and git helpers"
Cohesion: 0.06
Nodes (63): ADR-0021, gitRunOrThrow(), PKG, EXPECTED_CONTEXTS, orchestrate, pkg, VERSION, main() (+55 more)

### Community 7 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 8 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 9 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (64): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+56 more)

### Community 10 - "Template init planner"
Cohesion: 0.06
Nodes (57): ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+49 more)

### Community 11 - "Marketing data client"
Cohesion: 0.05
Nodes (53): CSP_NEEDS, CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+45 more)

### Community 12 - "Reading-preferences panel e2e"
Cohesion: 0.05
Nodes (63): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+55 more)

### Community 13 - "News navigation"
Cohesion: 0.06
Nodes (56): rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode() (+48 more)

### Community 14 - "Gate report formatter"
Cohesion: 0.05
Nodes (56): ADR-0042, actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths() (+48 more)

### Community 15 - "Order status pages and rendering"
Cohesion: 0.05
Nodes (58): AkunPesananHalaman, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, cancelOrder(), CartLineRequest (+50 more)

### Community 16 - "Site identity composition"
Cohesion: 0.08
Nodes (32): socialIcons, tokoAktif, [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE (+24 more)

### Community 17 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (57): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+49 more)

### Community 18 - "Release & changeset tooling"
Cohesion: 0.06
Nodes (54): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody() (+46 more)

### Community 19 - "Storefront: Media"
Cohesion: 0.06
Nodes (44): getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), chunk() (+36 more)

### Community 20 - "Site build-profile config"
Cohesion: 0.07
Nodes (42): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+34 more)

### Community 21 - "Storefront: Masuk"
Cohesion: 0.08
Nodes (45): mintaKode(), OtpChannel, Percakapan, PercakapanHalaman, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal() (+37 more)

### Community 22 - "Static page & portable text rendering"
Cohesion: 0.08
Nodes (44): BeritaFeedItem, escapeCdata(), escapeXml(), getPost(), renderBeritaRssXml(), toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap() (+36 more)

### Community 23 - "Account contract types (akun-kontrak)"
Cohesion: 0.09
Nodes (43): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+35 more)

### Community 24 - "Article/video schema & breadcrumbs"
Cohesion: 0.08
Nodes (35): absoluteUrl(), PostDetail, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput, articleSocialMeta() (+27 more)

### Community 25 - "Repo: Scripts"
Cohesion: 0.04
Nodes (47): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:rilis, audit:translation, build, check (+39 more)

### Community 26 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 27 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (30): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+22 more)

### Community 28 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+22 more)

### Community 29 - "Storefront: AWCMS API client"
Cohesion: 0.08
Nodes (24): awcmsGet(), baseUrl(), Envelope, timeoutMs(), AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, EnvSource (+16 more)

### Community 30 - "Storefront customer push"
Cohesion: 0.09
Nodes (36): DeskripsiTujuan, HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush, kunciSama(), kunciServerKeBytes() (+28 more)

### Community 31 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 32 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 33 - "Storefront: Akun privasi"
Cohesion: 0.09
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 34 - "First-party analytics beacon"
Cohesion: 0.08
Nodes (22): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+14 more)

### Community 35 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 36 - "Product listing filters & sort"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 37 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 38 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 39 - "Storefront package.json manifest"
Cohesion: 0.06
Nodes (34): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, devDependencies, @astrojs/check, @axe-core/playwright (+26 more)

### Community 40 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (23): adalah401(), adalah404(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), keluarAman(), keluarLokal(), LanggananInfo, matikanPerangkatIni() (+15 more)

### Community 41 - "Storefront: Booking pesan"
Cohesion: 0.16
Nodes (32): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), PESANAN_PHONE_KEY, backToSearchHref(), focusHeading() (+24 more)

### Community 42 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.09
Nodes (30): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), findNegativeCaseProblems() (+22 more)

### Community 43 - "Storefront: Akun notifikasi"
Cohesion: 0.18
Nodes (26): ambilPemberitahuan(), pushDidukungPeramban(), deteksiPlatform(), perangkatIni(), tujuanDitawarkan(), ambilHasil(), bersihkan(), buatCheckbox() (+18 more)

### Community 44 - "Storefront build-id and stub lifecycle"
Cohesion: 0.10
Nodes (14): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+6 more)

### Community 45 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 46 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 47 - "Push enrolment flow and keys"
Cohesion: 0.13
Nodes (18): base64Url(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, HasilAktifkan, HasilMatikan, HasilSesiBaru (+10 more)

### Community 48 - "Root tests: Fixture skema"
Cohesion: 0.13
Nodes (20): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+12 more)

### Community 49 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 50 - "Customer push device and status contract"
Cohesion: 0.10
Nodes (17): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, ADR-0049, prerender (+9 more)

### Community 51 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 52 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 53 - "Storefront: theme tokens from the CMS"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 54 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 55 - "Consumer contract: the root gate's own tests"
Cohesion: 0.11
Nodes (19): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+11 more)

### Community 56 - "Reading-preferences settings and early apply"
Cohesion: 0.18
Nodes (18): A11Y_CHANGE_EVENT, A11Y_STORAGE_VERSION, clearAppliedPreferences(), OsPreferences, readStoredPreferences(), resolveEffectivePreferences(), ScrollDocument, SWITCH_KEYS (+10 more)

### Community 57 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 58 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 59 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 60 - "Astro profile route injection"
Cohesion: 0.17
Nodes (16): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+8 more)

### Community 61 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 62 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+5 more)

### Community 63 - "Storefront: site identity and sitemap sources"
Cohesion: 0.15
Nodes (14): SITEMAP_SOURCES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, mergeSiteIdentity(), parseSocialLinks(), KATALOG_SITEMAP_SOURCE_NAMES (+6 more)

### Community 64 - "PWA web manifest"
Cohesion: 0.16
Nodes (14): run, { values }, SITE_PROFILE, SITE_PROFILES, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE (+6 more)

### Community 65 - "Storefront: a11y preferences store"
Cohesion: 0.15
Nodes (13): A11Y_STORAGE_KEY, A11yPreferences, applyPreferences(), AttributeTarget, isTextSize(), parsePreferences(), toggleAttribute(), Attributes (+5 more)

### Community 66 - "Account address book"
Cohesion: 0.24
Nodes (17): Alamat, AlamatInput, PESAN_KONFLIK_KUNCI, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList() (+9 more)

### Community 67 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 68 - "Read-aloud (dengar) player"
Cohesion: 0.21
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 69 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 70 - "WhatsApp fallback and account status labels"
Cohesion: 0.22
Nodes (15): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+7 more)

### Community 71 - "Production compose tests"
Cohesion: 0.16
Nodes (11): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+3 more)

### Community 72 - "Gates: Audit data pribadi"
Cohesion: 0.14
Nodes (14): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+6 more)

### Community 73 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 74 - "Storefront: Awcms analitik"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 75 - "E2E accessibility and responsive specs"
Cohesion: 0.17
Nodes (11): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+3 more)

### Community 76 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 77 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 78 - "Storefront: a11y preference attributes and defaults"
Cohesion: 0.18
Nodes (8): ATTRIBUTES, clearStoredPreferences(), DEFAULT_PREFERENCES, serializePreferences(), StorageLike, writeStoredPreferences(), ALL_ON, throwingStorage

### Community 79 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 80 - "Repo: Package"
Cohesion: 0.15
Nodes (12): ajv, description, devDependencies, ajv, engines, homepage, license, name (+4 more)

### Community 81 - "Storefront e2e: accessibility audit spec"
Cohesion: 0.18
Nodes (8): FAILING_IMPACT, WCAG_TAGS, ACTIVE_PROFILE, KEY_PAGES, VIEWPORTS, ALL_VIEWPORTS, requestedPageNames, requestedViewportNames

### Community 82 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 83 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 84 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 85 - "Consumer contract: schema reference collection"
Cohesion: 0.24
Nodes (13): asSet(), browserKeysOf(), collectRefs(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS (+5 more)

### Community 86 - "Review list rendering and status tones"
Cohesion: 0.27
Nodes (11): UlasanAkun, hideSubmitError(), loadList(), render(), renderItem(), root, showGuestView(), showSubmitError() (+3 more)

### Community 87 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 88 - "Storefront: Bun"
Cohesion: 0.18
Nodes (5): canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), bun

### Community 89 - "Product JSON-LD and catalog"
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, CommerceProductVariant, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 90 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 91 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 92 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 93 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (8): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, write()

### Community 94 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.31
Nodes (11): buildFixture(), buildSlice(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey() (+3 more)

### Community 95 - "Reading-preferences CSS invariants test"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 96 - "Gates: Data pribadi"
Cohesion: 0.38
Nodes (9): applyAllowList(), covers(), isFakeNationalId(), isFakePhone(), isPlaceholderDomain(), longestRepeatedRun(), longestSequentialRun(), looksFake() (+1 more)

### Community 97 - "Storefront: catalog search index and price compare"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 98 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 99 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (7): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, write()

### Community 100 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 101 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 102 - "Storefront: recent-news section loader"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 103 - "Storefront: news search page"
Cohesion: 0.29
Nodes (5): input, matches, needle, resultsList, status

### Community 104 - "Root tests: Audit graf tests"
Cohesion: 0.29
Nodes (4): cleanup, fixture(), run(), SCRIPT

### Community 105 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 106 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 107 - "Storefront: Booking build smoke tests"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 108 - "Social-meta build-smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 109 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 110 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 111 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 112 - "Release audit tests"
Cohesion: 0.33
Nodes (3): cleanup, run(), SCRIPT

### Community 113 - "Root tests: Deploy smoke bun runtime tests"
Cohesion: 0.33
Nodes (5): GOOD, ADR-0002, REPO_ROOT, SCRIPT, smoke()

### Community 116 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 117 - "Storefront: Kontak fallback null tests"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 119 - "Root dependency overrides"
Cohesion: 0.40
Nodes (5): overrides, sharp, shell-quote, smol-toml, source-map-js

### Community 120 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 122 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 123 - "Build id writer script"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 125 - "Storefront: Bagikan build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 126 - "Storefront: Dengar build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 128 - "Storefront: Logo instansi build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 132 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 138 - "Repo: Repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 139 - "Workspace member globs"
Cohesion: 0.67
Nodes (3): workspaces, apps/*, packages/*

## Knowledge Gaps
- **981 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+976 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront: Bun` to `Storefront: Logo instansi build smoke tests`, `OpenGrep SAST scan and adoption baseline`, `Release image build tooling`, `Storefront: Afiliasi build smoke tests`, `Local CI fork and git helpers`, `Dependency freshness report tooling`, `Storefront: Pesan build smoke tests`, `Template init planner`, `Gate report formatter`, `Release & changeset tooling`, `Shared profile-route test harness`, `Seed-profile validation tests`, `Storefront build-id and stub lifecycle`, `E2E ports and global setup entry`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Repo: Package`, `Root tests: Audit graf tests`, `Storefront: Booking build smoke tests`, `Social-meta build-smoke test`, `Release audit tests`, `Root tests: Deploy smoke bun runtime tests`, `Storefront: Kontak fallback null tests`, `Sidebar build smoke tests`, `Graph-update tool (knowledge:graph:update)`, `Build id writer script`, `Storefront: Bagikan build smoke tests`, `Storefront: Dengar build smoke tests`?**
  _High betweenness centrality (0.301) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Site identity composition` to `Booking contract and account reservations`, `News feed, rubric and pagination`, `Storefront: news search page`, `Marketing data client`, `News navigation`, `Order status pages and rendering`, `Storefront: Media`, `Site build-profile config`, `Storefront: Masuk`, `Static page & portable text rendering`, `Article/video schema & breadcrumbs`, `Shared profile-route test harness`, `Blog & ad-placement fetch helpers`, `Storefront: site identity and sitemap sources`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront: Bun`, `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _981 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `OpenGrep SAST scan and adoption baseline` be split into smaller, more focused modules?**
  _Cohesion score 0.05444743935309973 - nodes in this community are weakly interconnected._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.04871794871794872 - nodes in this community are weakly interconnected._
- **Should `Release image build tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.05603960396039604 - nodes in this community are weakly interconnected._