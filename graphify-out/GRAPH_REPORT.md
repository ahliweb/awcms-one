# Graph Report - .  (2026-12-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3726 nodes · 8869 edges · 149 communities (132 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.6)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b53972ab`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- OpenGrep SAST scan and adoption baseline
- News feed, rubric and pagination
- Dependency freshness report tooling
- Local CI fork and git helpers
- Booking contract and account reservations
- CMS seed CLI
- Cart contract and cart client
- Storefront: Akun klien
- Storefront dev stub server (awcms API)
- Template init planner
- Reading-preferences panel e2e
- Article/video schema & breadcrumbs
- Marketing data client
- Storefront: customer account client pages
- Site build-profile config
- Site identity composition
- Storefront: AWCMS API client
- Storefront build-id and stub lifecycle
- Gate report formatter
- News navigation
- Storefront: booking contract helpers
- Push enrolment and sign-out flow
- Repo: Scripts
- Knowledge-graph gate (audit:graf)
- Shared profile-route test harness
- Share-row (bagikan) tests
- Customer session & wishlist sync
- Storefront: Akun privasi
- Storefront customer push
- Dev server routing & Daerah panel
- Blog & ad-placement fetch helpers
- First-party analytics beacon
- Release image build tooling
- Seed-profile validation tests
- Storefront: Masuk
- Storefront: Media
- Product listing filters & sort
- Checkout region & courier lookups
- Commerce catalog wire types
- Release & changeset tooling
- Storefront package.json manifest
- Static page & portable text rendering
- Gate: documentation translation mirrors
- Storefront: Booking pesan
- Storefront: Akun notifikasi
- Tooling: Lib storefront consumer contract
- Storefront: customer account contract and storage keys
- Account contract types (akun-kontrak)
- Storefront: server redirect rules
- Root tests: temp-tree cleanup and the document audit gate
- Gate: release backlog audit
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Customer push device and status contract
- Release: CHANGELOG section parsing
- Root tests: Fixture skema
- CMS API fetch client
- E2E ports and global setup entry
- Single-flight guard and account messages
- Tooling: Knowledge graph combine
- Reading-preferences settings and early apply
- Storefront: theme tokens from the CMS
- Storefront: news taxonomy tree and pagination
- Booking e2e helpers
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- Consumer contract: the root gate's own tests
- Ad popup widget
- Astro profile route injection
- Read-aloud (dengar) player
- Legacy importer tests
- Account address book
- Storefront: order page renderer
- Storefront e2e: accessibility audit spec
- Production compose tests
- Gates: Data pribadi config
- Storefront: AWCMS origin configuration guard
- Gates: Audit data pribadi
- Release: image publish evidence and its tests
- MySQL dump reader
- Storefront: Awcms analitik
- E2E accessibility and responsive specs
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- PWA web manifest
- Storefront: a11y preference attributes and defaults
- Deploy scenario test harness
- Repo: Package
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Consumer contract: fixture build and slice compare
- Product detail variant pricing
- Consumer contract: schema reference collection
- Storefront: a11y preferences store
- Product JSON-LD and catalog
- Storefront tsconfig compiler options
- kontrak package manifest
- Subtree-write guard tests
- Reading-preferences CSS invariants test
- Gates: Data pribadi
- Storefront: catalog search index and price compare
- Storefront: CSP media origins artifact
- Push browser port permissions and subscription
- Storefront: push consent marker and config
- Single-flight contract test
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- Storefront: push stub for builds
- Storefront: recent-news section loader
- Contract import-direction test
- Consumer contract: bundle and fixture paths
- Storefront: a11y preference application
- Storefront: Booking build smoke tests
- Social-meta build-smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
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
- Footer contrast tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- Storefront: Daftar ketuk ganda tests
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
1. `bun` - 69 edges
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
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/bagikan-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/meta-sosial-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/sidebar-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (149 total, 17 thin omitted)

### Community 0 - "OpenGrep SAST scan and adoption baseline"
Cohesion: 0.05
Nodes (79): ADR-0060, redactLine(), redactText(), valid, ADR-0060, alive(), waitGone(), fakeBearerValue (+71 more)

### Community 1 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (78): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+70 more)

### Community 2 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 3 - "Local CI fork and git helpers"
Cohesion: 0.06
Nodes (63): ADR-0021, PKG, EXPECTED_CONTEXTS, WORKFLOWS_DIR, orchestrate, pkg, VERSION, main() (+55 more)

### Community 4 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (75): ADR-0045, labelTombolBayar(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan() (+67 more)

### Community 5 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 6 - "Cart contract and cart client"
Cohesion: 0.06
Nodes (63): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+55 more)

### Community 7 - "Storefront: Akun klien"
Cohesion: 0.07
Nodes (69): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+61 more)

### Community 8 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 9 - "Template init planner"
Cohesion: 0.06
Nodes (57): ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+49 more)

### Community 10 - "Reading-preferences panel e2e"
Cohesion: 0.05
Nodes (63): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+55 more)

### Community 11 - "Article/video schema & breadcrumbs"
Cohesion: 0.05
Nodes (52): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteConfig, siteUrl, PostDetail, ADR-0109, BreadcrumbItem (+44 more)

### Community 12 - "Marketing data client"
Cohesion: 0.06
Nodes (50): CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus, getActiveFlashSales() (+42 more)

### Community 13 - "Storefront: customer account client pages"
Cohesion: 0.07
Nodes (57): AfiliasiKomisiHalaman, AkunPesananHalaman, ambilPesananAkunByKode(), UlasanAkun, formatPrice(), PRICE_FORMATTER, CartLineRequest, quoteCart() (+49 more)

### Community 14 - "Site build-profile config"
Cohesion: 0.06
Nodes (46): activeRouteKeys(), CSP_NEEDS, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry (+38 more)

### Community 15 - "Site identity composition"
Cohesion: 0.10
Nodes (26): socialIcons, tokoAktif, ROUTES, DEFAULT_IDENTITY, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD, fetchSiteIdentity() (+18 more)

### Community 16 - "Storefront: AWCMS API client"
Cohesion: 0.06
Nodes (38): [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE, awcmsGet(), baseUrl() (+30 more)

### Community 17 - "Storefront build-id and stub lifecycle"
Cohesion: 0.06
Nodes (27): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+19 more)

### Community 18 - "Gate report formatter"
Cohesion: 0.08
Nodes (47): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+39 more)

### Community 19 - "News navigation"
Cohesion: 0.07
Nodes (43): rubrikColumn, year, daerahActive, getAllInstitutions(), buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf() (+35 more)

### Community 20 - "Storefront: booking contract helpers"
Cohesion: 0.07
Nodes (45): formatTanggalPendek(), KetersediaanMenginap, KuotaBooking, labelZonaWaktu(), nomorHari(), parseParamCari(), periksaTanggal(), tanggalLokal() (+37 more)

### Community 21 - "Push enrolment and sign-out flow"
Cohesion: 0.08
Nodes (32): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilAktifkan, HasilMatikan, HasilSesiBaru (+24 more)

### Community 22 - "Repo: Scripts"
Cohesion: 0.04
Nodes (47): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:rilis, audit:translation, build, check (+39 more)

### Community 23 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 24 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (30): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+22 more)

### Community 25 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 26 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 27 - "Storefront: Akun privasi"
Cohesion: 0.09
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 28 - "Storefront customer push"
Cohesion: 0.10
Nodes (37): isCustomerPushEnabled(), DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), KeadaanPush (+29 more)

### Community 29 - "Dev server routing & Daerah panel"
Cohesion: 0.12
Nodes (34): applyHeaders(), buildCsp(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), CSP, discoverCssPreloadPaths() (+26 more)

### Community 30 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (29): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+21 more)

### Community 31 - "First-party analytics beacon"
Cohesion: 0.08
Nodes (22): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+14 more)

### Community 32 - "Release image build tooling"
Cohesion: 0.14
Nodes (33): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+25 more)

### Community 33 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 34 - "Storefront: Masuk"
Cohesion: 0.11
Nodes (33): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+25 more)

### Community 35 - "Storefront: Media"
Cohesion: 0.09
Nodes (28): RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), chunk(), fetchMediaPublicOrigin() (+20 more)

### Community 36 - "Product listing filters & sort"
Cohesion: 0.10
Nodes (31): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter, emptyState, grid (+23 more)

### Community 37 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 38 - "Commerce catalog wire types"
Cohesion: 0.07
Nodes (30): assertNeverProductStatus(), buildPriceTiers(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage (+22 more)

### Community 39 - "Release & changeset tooling"
Cohesion: 0.08
Nodes (32): changesetBody(), gitRunOrThrow(), applyMirrorPlan(), findMirrorMismatches(), loadMirrors(), locate(), MIRRORS_CONFIG_PATH, parseMirrorConfig() (+24 more)

### Community 40 - "Storefront package.json manifest"
Cohesion: 0.06
Nodes (34): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, devDependencies, @astrojs/check, @axe-core/playwright (+26 more)

### Community 41 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 42 - "Gate: documentation translation mirrors"
Cohesion: 0.14
Nodes (27): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+19 more)

### Community 43 - "Storefront: Booking pesan"
Cohesion: 0.17
Nodes (32): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), ambilKuotaBooking(), backToSearchHref(), focusHeading() (+24 more)

### Community 44 - "Storefront: Akun notifikasi"
Cohesion: 0.17
Nodes (28): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), tujuanDitawarkan() (+20 more)

### Community 45 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.09
Nodes (29): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), FIXTURE_NOTICE (+21 more)

### Community 46 - "Storefront: customer account contract and storage keys"
Cohesion: 0.12
Nodes (22): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+14 more)

### Community 47 - "Account contract types (akun-kontrak)"
Cohesion: 0.15
Nodes (26): bacaSesi(), hapusSesi(), HasilBayar, mulaiPembayaranGateway(), pesanGalatBooking(), HasilKeluar, adaPenandaPush(), bersihkanSebelumSesiBaru() (+18 more)

### Community 48 - "Storefront: server redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 49 - "Root tests: temp-tree cleanup and the document audit gate"
Cohesion: 0.09
Nodes (17): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+9 more)

### Community 50 - "Gate: release backlog audit"
Cohesion: 0.15
Nodes (20): dated, oldest, pending, reporter, todayIso, CHANGESET_IMPACTS, CHANGESET_TYPES, isChangesetFile() (+12 more)

### Community 51 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 52 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 53 - "Customer push device and status contract"
Cohesion: 0.09
Nodes (16): ADR-0049, prerender, FakeClient, Harness, Listener, Shown, SOURCE, ADR-0048 (+8 more)

### Community 54 - "Release: CHANGELOG section parsing"
Cohesion: 0.16
Nodes (16): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), readFileIfPresent(), gitRunInherit(), run() (+8 more)

### Community 55 - "Root tests: Fixture skema"
Cohesion: 0.13
Nodes (20): ADR-0058, bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+12 more)

### Community 56 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 57 - "E2E ports and global setup entry"
Cohesion: 0.13
Nodes (16): run, { values }, resolveSiteProfile(), SITE_PROFILES, api(), register(), Sesi, buildAndServe() (+8 more)

### Community 58 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 59 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 60 - "Reading-preferences settings and early apply"
Cohesion: 0.16
Nodes (19): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, clearStoredPreferences(), OsPreferences, resolveEffectivePreferences(), ScrollDocument (+11 more)

### Community 61 - "Storefront: theme tokens from the CMS"
Cohesion: 0.16
Nodes (16): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, contrastingForeground() (+8 more)

### Community 62 - "Storefront: news taxonomy tree and pagination"
Cohesion: 0.15
Nodes (19): flattenRubrikTree(), getRubrikTree(), paginate(), getNavUtama(), getUmumList(), getPrimaryNav(), getStaticPaths(), prerender (+11 more)

### Community 63 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 64 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 65 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 66 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 67 - "Consumer contract: the root gate's own tests"
Cohesion: 0.12
Nodes (19): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+11 more)

### Community 68 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 69 - "Astro profile route injection"
Cohesion: 0.19
Nodes (15): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+7 more)

### Community 70 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 71 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 72 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 73 - "Storefront: order page renderer"
Cohesion: 0.19
Nodes (14): createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS, STATUS_TONE_CLASS, getOrder(), Order, OrderStatus (+6 more)

### Community 74 - "Storefront e2e: accessibility audit spec"
Cohesion: 0.18
Nodes (11): FAILING_IMPACT, WCAG_TAGS, ACTIVE_PROFILE, firstSlug(), KEY_PAGES, KeyPage, keyPagesFor(), VIEWPORTS (+3 more)

### Community 75 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0160, ADR-0162, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 76 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 77 - "Storefront: AWCMS origin configuration guard"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 78 - "Gates: Audit data pribadi"
Cohesion: 0.14
Nodes (14): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+6 more)

### Community 79 - "Release: image publish evidence and its tests"
Cohesion: 0.31
Nodes (11): buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag(), lowerCaseOwnerRepo() (+3 more)

### Community 80 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 81 - "Storefront: Awcms analitik"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 82 - "E2E accessibility and responsive specs"
Cohesion: 0.17
Nodes (11): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+3 more)

### Community 83 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 84 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 85 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 86 - "Storefront: a11y preference attributes and defaults"
Cohesion: 0.18
Nodes (8): ATTRIBUTES, DEFAULT_PREFERENCES, readStoredPreferences(), serializePreferences(), StorageLike, writeStoredPreferences(), ALL_ON, throwingStorage

### Community 87 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 88 - "Repo: Package"
Cohesion: 0.15
Nodes (12): ajv, description, devDependencies, ajv, engines, homepage, license, name (+4 more)

### Community 89 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 90 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 91 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 92 - "Consumer contract: fixture build and slice compare"
Cohesion: 0.26
Nodes (13): buildFixture(), buildSlice(), collectRefs(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findNegativeCaseProblems(), findRequestBodyGaps() (+5 more)

### Community 93 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 94 - "Consumer contract: schema reference collection"
Cohesion: 0.27
Nodes (12): asSet(), browserKeysOf(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems(), HTTP_METHODS, isAdditiveSuperset() (+4 more)

### Community 95 - "Storefront: a11y preferences store"
Cohesion: 0.24
Nodes (8): isTextSize(), parsePreferences(), Attributes, fakeRoot(), runEarly(), SOURCE, VALID, viaModule()

### Community 96 - "Product JSON-LD and catalog"
Cohesion: 0.29
Nodes (7): CommerceCategory, CommerceProduct, CommerceProductVariant, breadcrumbListNode(), buildCategoryPageSchema(), buildProductPageSchema(), ProductSchemaInput

### Community 97 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 98 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 99 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 100 - "Reading-preferences CSS invariants test"
Cohesion: 0.22
Nodes (7): ATTRIBUTE_SECTION, CSS, GLOBAL_CSS, OS_SECTION, PANEL, RAW_CSS, section()

### Community 101 - "Gates: Data pribadi"
Cohesion: 0.38
Nodes (9): applyAllowList(), covers(), isFakeNationalId(), isFakePhone(), isPlaceholderDomain(), longestRepeatedRun(), longestSequentialRun(), looksFake() (+1 more)

### Community 102 - "Storefront: catalog search index and price compare"
Cohesion: 0.31
Nodes (8): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), priceToNumber(), HARGA_FILE, SCANNABLE_EXTENSIONS, SRC_ROOT, walk()

### Community 103 - "Storefront: CSP media origins artifact"
Cohesion: 0.39
Nodes (7): buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002, FIXTURE_DIRS, fixtureDir()

### Community 105 - "Storefront: push consent marker and config"
Cohesion: 0.33
Nodes (6): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 106 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 107 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 108 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 109 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 110 - "Storefront: push stub for builds"
Cohesion: 0.33
Nodes (6): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS

### Community 111 - "Storefront: recent-news section loader"
Cohesion: 0.33
Nodes (5): BeritaLoader, BeritaModule, defaultLoader(), getRecentPosts(), RecentPost

### Community 112 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 113 - "Consumer contract: bundle and fixture paths"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 114 - "Storefront: a11y preference application"
Cohesion: 0.47
Nodes (4): applyPreferences(), AttributeTarget, clearAppliedPreferences(), toggleAttribute()

### Community 115 - "Storefront: Booking build smoke tests"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 116 - "Social-meta build-smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 117 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 118 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 119 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 122 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 123 - "Storefront: Kontak fallback null tests"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 125 - "Root dependency overrides"
Cohesion: 0.40
Nodes (5): overrides, sharp, shell-quote, smol-toml, source-map-js

### Community 126 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 128 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 129 - "Build id writer script"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 131 - "Storefront: Bagikan build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 136 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 139 - "Repo: Repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 140 - "Workspace member globs"
Cohesion: 0.67
Nodes (3): workspaces, apps/*, packages/*

## Knowledge Gaps
- **981 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+976 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `OpenGrep SAST scan and adoption baseline`, `Build id writer script`, `Dependency freshness report tooling`, `Storefront: Bagikan build smoke tests`, `Local CI fork and git helpers`, `Graph-update tool (knowledge:graph:update)`, `Template init planner`, `Gate report formatter`, `Shared profile-route test harness`, `Release image build tooling`, `Seed-profile validation tests`, `Release & changeset tooling`, `Root tests: temp-tree cleanup and the document audit gate`, `Release: CHANGELOG section parsing`, `E2E ports and global setup entry`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Repo: Package`, `Subtree-write guard tests`, `Obsidian export tool tests`, `Storefront: Booking build smoke tests`, `Social-meta build-smoke test`, `Storefront: Kontak fallback null tests`, `Sidebar build smoke tests`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Site identity composition` to `News feed, rubric and pagination`, `Storefront: Masuk`, `Storefront: Media`, `Booking contract and account reservations`, `Storefront: Akun klien`, `Storefront e2e: accessibility audit spec`, `Article/video schema & breadcrumbs`, `Marketing data client`, `Storefront: customer account client pages`, `Site build-profile config`, `Storefront: AWCMS API client`, `News navigation`, `Storefront: news taxonomy tree and pagination`, `Shared profile-route test harness`, `Blog & ad-placement fetch helpers`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _981 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `OpenGrep SAST scan and adoption baseline` be split into smaller, more focused modules?**
  _Cohesion score 0.05444743935309973 - nodes in this community are weakly interconnected._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.04088872292755788 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._