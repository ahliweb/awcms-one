# Graph Report - .  (2026-12-01)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3724 nodes · 8810 edges · 152 communities (134 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.6)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6599ed8d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- OpenGrep SAST scan and adoption baseline
- News feed, rubric and pagination
- Tooling: Lib storefront consumer contract
- Dependency freshness report tooling
- CMS seed CLI
- Local CI fork and git helpers
- Booking contract and account reservations
- Marketing data client
- Storefront dev stub server (awcms API)
- Dev server routing & Daerah panel
- Template init planner
- Reading-preferences panel e2e
- Reading-preferences settings and early apply
- Storefront: Akun klien
- Storefront: Toko klien
- News navigation
- Gate report formatter
- Site identity composition
- Site build-profile config
- Storefront: Media
- First-party analytics beacon
- Release & changeset tooling
- Environment access and static page fetch
- Repo: Scripts
- Knowledge-graph gate (audit:graf)
- News article view
- Shared profile-route test harness
- Article/video schema & breadcrumbs
- Share-row (bagikan) tests
- Customer session & wishlist sync
- Account contract types (akun-kontrak)
- Seed-profile validation tests
- Product listing filters & sort
- Storefront: Masuk
- Storefront customer push
- Checkout region & courier lookups
- Storefront package.json manifest
- Push enrolment and sign-out flow
- Release image build tooling
- Static page & portable text rendering
- Storefront: Booking pesan
- Gate library and docs-translation audit
- Order status pages and rendering
- Cart page script and WhatsApp fallback
- Storefront footer and app-install prompt
- Cart contract and cart client
- Storefront: Akun notifikasi
- Storefront build-id and stub lifecycle
- E2E accessibility and responsive specs
- PWA web manifest
- Legacy seputarborneo importer
- Storefront theme and brand tokens
- Commerce catalog wire types
- Storefront: Akun privasi
- CMS API fetch client
- Customer push device and status contract
- Storefront sign-in flow
- Single-flight guard and account messages
- Tooling: Knowledge graph combine
- Root tests: Fixture skema
- Push enrolment flow and keys
- Booking e2e helpers
- Root tests: Changelog
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- Reading-preferences CSS invariants test
- Ad popup widget
- E2E ports and global setup entry
- Product JSON-LD and catalog
- Astro profile route injection
- Storefront: Afiliasi kontrak
- Blog & ad-placement fetch helpers
- Legacy importer tests
- Account address book
- Read-aloud (dengar) player
- Gates: Data pribadi config
- Release evidence and latest-flag tooling
- Gates: Audit data pribadi
- MySQL dump reader
- WhatsApp fallback and account status labels
- Storefront: Awcms analitik
- Root tests: Audit data pribadi tests
- BPS table row fixtures
- Storefront: Akun
- Deploy scenario test harness
- Repo: Package
- Storefront: Toko permintaan
- Production compose tests
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Storefront: Akun pesan
- Review list rendering and status tones
- Product detail variant pricing
- Storefront: Bun
- Release publish and process helpers
- Push browser port permissions and subscription
- Storefront tsconfig compiler options
- kontrak package manifest
- Subtree-write guard tests
- Storefront: Push pekerja tests
- Address region selector
- Gates: Data pribadi
- Single-flight contract test
- Release audit gate and script standards
- Obsidian export tool tests
- Push-only service worker click handling
- No-prerender guard tests
- Root tests: Audit graf tests
- Contract import-direction test
- Storefront: Booking build smoke tests
- Social-meta build-smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Release audit tests
- Root tests: Deploy smoke bun runtime tests
- Promo popup script
- Storefront: Kontak fallback null tests
- Sidebar build smoke tests
- Root dependency overrides
- Kontrak tsconfig compiler options
- Env-example coverage test
- Graph-update tool (knowledge:graph:update)
- Build id writer script
- labelClassName
- Storefront: Bagikan build smoke tests
- Storefront: Dengar build smoke tests
- Footer contrast tests
- Storefront: Logo instansi build smoke tests
- Lynx direction doc test
- Production job-runner script
- Bun runtime image smoke
- README screenshots script
- Storefront video facade script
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
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `run()` --references--> `bun`  [EXTRACTED]
  tests/audit-rilis.test.mjs → package.json
- `updateCountdowns()` --indirect_call--> `row()`  [INFERRED]
  apps/storefront/src/scripts/akun-reservasi.ts → tests/import-seputarborneo.test.mjs
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/akun-build-smoke.test.ts → package.json
- `canSpawnBun()` --references--> `bun`  [EXTRACTED]
  apps/storefront/tests/bagikan-build-smoke.test.ts → package.json

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (152 total, 18 thin omitted)

### Community 0 - "OpenGrep SAST scan and adoption baseline"
Cohesion: 0.05
Nodes (79): redactLine(), redactText(), valid, ADR-0060, alive(), waitGone(), ADR-0060, fakeBearerValue (+71 more)

### Community 1 - "News feed, rubric and pagination"
Cohesion: 0.04
Nodes (70): SITEMAP_SOURCES, RawTerm, AuthorArchive, BeritaFeedItem, collectAncestors(), collectDescendantSlugs(), DaerahArchive, DaerahLink (+62 more)

### Community 2 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.05
Nodes (81): ADR-0024, breaksFor(), bundle, clone(), currentSlice(), find(), frozen, ADR-0058 (+73 more)

### Community 3 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 4 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 5 - "Local CI fork and git helpers"
Cohesion: 0.06
Nodes (62): PKG, EXPECTED_CONTEXTS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs() (+54 more)

### Community 6 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (72): ADR-0045, HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY (+64 more)

### Community 7 - "Marketing data client"
Cohesion: 0.05
Nodes (57): getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+49 more)

### Community 8 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 9 - "Dev server routing & Daerah panel"
Cohesion: 0.06
Nodes (64): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+56 more)

### Community 10 - "Template init planner"
Cohesion: 0.06
Nodes (57): ADR-0053, canSpawnBun(), NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+49 more)

### Community 11 - "Reading-preferences panel e2e"
Cohesion: 0.05
Nodes (63): token(), COMPOSE_FILES, composeViolations(), DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS (+55 more)

### Community 12 - "Reading-preferences settings and early apply"
Cohesion: 0.06
Nodes (45): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+37 more)

### Community 13 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (61): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+53 more)

### Community 14 - "Storefront: Toko klien"
Cohesion: 0.05
Nodes (51): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+43 more)

### Community 15 - "News navigation"
Cohesion: 0.06
Nodes (49): socialIcons, tokoAktif, daerahActive, STATIC_PAGE_SLUGS, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf() (+41 more)

### Community 16 - "Gate report formatter"
Cohesion: 0.07
Nodes (51): ADR-0042, actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths() (+43 more)

### Community 17 - "Site identity composition"
Cohesion: 0.10
Nodes (26): ROUTES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD (+18 more)

### Community 18 - "Site build-profile config"
Cohesion: 0.06
Nodes (43): activeRouteKeys(), CSP_NEEDS, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry (+35 more)

### Community 19 - "Storefront: Media"
Cohesion: 0.07
Nodes (40): AwcmsApiError, awcmsGet(), baseUrl(), Envelope, timeoutMs(), chunk(), fetchMediaPublicOrigin(), isExpectedRefusal() (+32 more)

### Community 20 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 21 - "Release & changeset tooling"
Cohesion: 0.08
Nodes (46): CHANGESET_IMPACTS, CHANGESET_TYPES, changesetBody(), isChangesetFile(), parseChangeset(), validateChangeset(), gitRunOrThrow(), atLeastAsSignificant() (+38 more)

### Community 22 - "Environment access and static page fetch"
Cohesion: 0.07
Nodes (36): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+28 more)

### Community 23 - "Repo: Scripts"
Cohesion: 0.04
Nodes (47): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:rilis, audit:translation, build, check (+39 more)

### Community 24 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 25 - "News article view"
Cohesion: 0.08
Nodes (28): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+20 more)

### Community 26 - "Shared profile-route test harness"
Cohesion: 0.11
Nodes (31): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, isSiteProfile() (+23 more)

### Community 27 - "Article/video schema & breadcrumbs"
Cohesion: 0.10
Nodes (33): absoluteUrl(), getRelatedPosts(), PostDetail, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput (+25 more)

### Community 28 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 29 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 30 - "Account contract types (akun-kontrak)"
Cohesion: 0.11
Nodes (29): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+21 more)

### Community 31 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (30): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+22 more)

### Community 32 - "Product listing filters & sort"
Cohesion: 0.10
Nodes (33): preferredScrollBehavior(), ScrollWindow, filterProdukIndex(), normalizeSearchTerm(), paginateProdukIndex(), ProductSort, ProdukIndexEntry, ProdukIndexFilter (+25 more)

### Community 33 - "Storefront: Masuk"
Cohesion: 0.11
Nodes (32): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+24 more)

### Community 34 - "Storefront customer push"
Cohesion: 0.11
Nodes (32): isCustomerPushEnabled(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY, DeskripsiTujuan, HasilMuat, iosMendukungPush() (+24 more)

### Community 35 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 36 - "Storefront package.json manifest"
Cohesion: 0.06
Nodes (34): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, devDependencies, @astrojs/check, @axe-core/playwright (+26 more)

### Community 37 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (23): adalah401(), adalah404(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), keluarAman(), keluarLokal(), LanggananInfo, matikanPerangkatIni() (+15 more)

### Community 38 - "Release image build tooling"
Cohesion: 0.14
Nodes (30): ADR-0020, gitRun(), cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log() (+22 more)

### Community 39 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 40 - "Storefront: Booking pesan"
Cohesion: 0.16
Nodes (32): buatHoldAktif(), parseHoldAktif(), pengumumanAmbang(), sidikPermintaan(), teksSisa(), PESANAN_PHONE_KEY, backToSearchHref(), focusHeading() (+24 more)

### Community 41 - "Gate library and docs-translation audit"
Cohesion: 0.14
Nodes (26): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+18 more)

### Community 42 - "Order status pages and rendering"
Cohesion: 0.11
Nodes (28): AkunPesananHalaman, ambilPesananAkun(), ambilPesananAkunByKode(), PESAN_KONFLIK_KUNCI, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS (+20 more)

### Community 43 - "Cart page script and WhatsApp fallback"
Cohesion: 0.13
Nodes (26): comparePrices(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003, quoteCart(), buildWhatsappAccountMessage(), buildWhatsappCartMessage() (+18 more)

### Community 44 - "Storefront footer and app-install prompt"
Cohesion: 0.10
Nodes (18): rubrikColumn, year, [], channelCandidates, footerLinks, publishedSlugs, year, SEARCH_SURFACE (+10 more)

### Community 45 - "Cart contract and cart client"
Cohesion: 0.19
Nodes (22): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+14 more)

### Community 46 - "Storefront: Akun notifikasi"
Cohesion: 0.18
Nodes (26): ambilPemberitahuan(), pushDidukungPeramban(), deteksiPlatform(), perangkatIni(), tujuanDitawarkan(), ambilHasil(), bersihkan(), buatCheckbox() (+18 more)

### Community 47 - "Storefront build-id and stub lifecycle"
Cohesion: 0.10
Nodes (14): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun() (+6 more)

### Community 48 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 49 - "PWA web manifest"
Cohesion: 0.12
Nodes (20): SITE_PROFILE, DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors (+12 more)

### Community 50 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 51 - "Storefront theme and brand tokens"
Cohesion: 0.14
Nodes (18): chunk(), crc32(), CRC_TABLE, encodePng(), GLYPHS, hexToRgb(), iconInitial(), IconSpec (+10 more)

### Community 52 - "Commerce catalog wire types"
Cohesion: 0.09
Nodes (23): assertNeverProductStatus(), CategoryNode, CommerceBundle, CommerceBundleComponent, CommercePage, CommerceProductImage, DEFAULT_TIER_LABELS, getProduct() (+15 more)

### Community 53 - "Storefront: Akun privasi"
Cohesion: 0.18
Nodes (20): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+12 more)

### Community 54 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 55 - "Customer push device and status contract"
Cohesion: 0.10
Nodes (17): APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, createPushStub(), maskEndpoint(), PURPOSES, PUSH_HOSTS, ADR-0049, prerender (+9 more)

### Community 56 - "Storefront sign-in flow"
Cohesion: 0.19
Nodes (22): formatTanggalPendek(), labelZonaWaktu(), nomorHari(), parseParamCari(), periksaTanggal(), tanggalLokal(), teksMenginap(), ambilKetersediaanBooking() (+14 more)

### Community 57 - "Single-flight guard and account messages"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 58 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 59 - "Root tests: Fixture skema"
Cohesion: 0.15
Nodes (19): bundle, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty(), evaluateEntry() (+11 more)

### Community 60 - "Push enrolment flow and keys"
Cohesion: 0.14
Nodes (17): base64Url(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, HasilAktifkan, HasilMatikan, HasilSesiBaru (+9 more)

### Community 61 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 62 - "Root tests: Changelog"
Cohesion: 0.13
Nodes (15): ADR-0021, ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), formatVersion(), run() (+7 more)

### Community 63 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 64 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 65 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 66 - "Reading-preferences CSS invariants test"
Cohesion: 0.16
Nodes (14): contrastingForeground(), contrastRatio(), isValidHexColor(), relativeLuminance(), WCAG_AA_TEXT_CONTRAST, GET(), prerender, ATTRIBUTE_SECTION (+6 more)

### Community 67 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 68 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (13): resolveSiteProfile(), api(), register(), Sesi, buildAndServe(), BuildAndServeOptions, BuiltSite, waitForHttp() (+5 more)

### Community 69 - "Product JSON-LD and catalog"
Cohesion: 0.15
Nodes (11): buildPriceTiers(), collectCategorySubtreeIds(), CommerceCategory, CommerceProduct, CommerceProductVariant, getCategoryBySlug(), productsInCategory(), breadcrumbListNode() (+3 more)

### Community 70 - "Astro profile route injection"
Cohesion: 0.20
Nodes (14): SITE, BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil() (+6 more)

### Community 71 - "Storefront: Afiliasi kontrak"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 72 - "Blog & ad-placement fetch helpers"
Cohesion: 0.16
Nodes (13): getLegacyRedirectRows(), getVideo(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET() (+5 more)

### Community 73 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 74 - "Account address book"
Cohesion: 0.26
Nodes (16): Alamat, AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate() (+8 more)

### Community 75 - "Read-aloud (dengar) player"
Cohesion: 0.21
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 76 - "Gates: Data pribadi config"
Cohesion: 0.12
Nodes (16): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, EMAIL_PATTERN, FILE_SHARE_LINKS, MAX_SCAN_BYTES (+8 more)

### Community 77 - "Release evidence and latest-flag tooling"
Cohesion: 0.29
Nodes (12): buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag(), lowerCaseOwnerRepo() (+4 more)

### Community 78 - "Gates: Audit data pribadi"
Cohesion: 0.14
Nodes (14): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+6 more)

### Community 79 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 80 - "WhatsApp fallback and account status labels"
Cohesion: 0.22
Nodes (14): AfiliasiKomisiHalaman, appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi(), render(), renderEnrolled() (+6 more)

### Community 81 - "Storefront: Awcms analitik"
Cohesion: 0.23
Nodes (10): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+2 more)

### Community 82 - "Root tests: Audit data pribadi tests"
Cohesion: 0.13
Nodes (13): cleanup, EMAIL, EMAIL_PLACEHOLDER, fixtureTree(), NATIONAL_ID, NATIONAL_ID_REPEATED, NATIONAL_ID_RESERVED, PHONE (+5 more)

### Community 83 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 84 - "Storefront: Akun"
Cohesion: 0.29
Nodes (13): hideSubmitError(), initialsFor(), jalankanKeluar(), LEVEL_LABELS, levelLabel(), loadStats(), render(), renderProfile() (+5 more)

### Community 85 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 86 - "Repo: Package"
Cohesion: 0.15
Nodes (12): ajv, description, devDependencies, ajv, engines, homepage, license, name (+4 more)

### Community 87 - "Storefront: Toko permintaan"
Cohesion: 0.17
Nodes (4): Envelope, STOREFRONT_PATH_PREFIX, TokoApiError, SESI

### Community 88 - "Production compose tests"
Cohesion: 0.15
Nodes (7): ADR-0019, ADR-0160, ADR-0162, COMPOSE_PATH, doc, raw, REPO_ROOT

### Community 89 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 90 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 91 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 92 - "Storefront: Akun pesan"
Cohesion: 0.29
Nodes (11): Percakapan, PercakapanHalaman, appendConversationRows(), hideSubmitError(), loadDetail(), loadMore(), render(), renderMessages() (+3 more)

### Community 93 - "Review list rendering and status tones"
Cohesion: 0.27
Nodes (11): UlasanAkun, hideSubmitError(), loadList(), render(), renderItem(), root, showGuestView(), showSubmitError() (+3 more)

### Community 94 - "Product detail variant pricing"
Cohesion: 0.26
Nodes (11): findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload, refresh() (+3 more)

### Community 95 - "Storefront: Bun"
Cohesion: 0.18
Nodes (5): canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun(), bun

### Community 96 - "Release publish and process helpers"
Cohesion: 0.38
Nodes (9): readFileIfPresent(), gitRunInherit(), runCapture(), runCaptureOrThrow(), fail(), log(), main(), parseArgs() (+1 more)

### Community 97 - "Push browser port permissions and subscription"
Cohesion: 0.27
Nodes (4): aktifkanPerangkat(), PortPeramban, petakanGalatPeramban(), TeksPersetujuan

### Community 98 - "Storefront tsconfig compiler options"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, paths, types, extends, @profil/beranda, astro/tsconfigs/strict, bun (+2 more)

### Community 99 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 100 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (8): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, write()

### Community 101 - "Storefront: Push pekerja tests"
Cohesion: 0.20
Nodes (7): PUSH_PURPOSES, PUSH_TARGET_PATHS, FakeClient, Harness, Listener, Shown, SOURCE

### Community 102 - "Address region selector"
Cohesion: 0.44
Nodes (9): applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces(), RegionOption, RegionSelects (+1 more)

### Community 103 - "Gates: Data pribadi"
Cohesion: 0.38
Nodes (9): applyAllowList(), covers(), isFakeNationalId(), isFakePhone(), isPlaceholderDomain(), longestRepeatedRun(), longestSequentialRun(), looksFake() (+1 more)

### Community 104 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 105 - "Release audit gate and script standards"
Cohesion: 0.22
Nodes (5): dated, oldest, pending, reporter, todayIso

### Community 106 - "Obsidian export tool tests"
Cohesion: 0.31
Nodes (7): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, write()

### Community 107 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 108 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 109 - "Root tests: Audit graf tests"
Cohesion: 0.29
Nodes (4): cleanup, fixture(), run(), SCRIPT

### Community 110 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 111 - "Storefront: Booking build smoke tests"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 112 - "Social-meta build-smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 113 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 114 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 115 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 116 - "Release audit tests"
Cohesion: 0.33
Nodes (3): cleanup, run(), SCRIPT

### Community 117 - "Root tests: Deploy smoke bun runtime tests"
Cohesion: 0.33
Nodes (5): GOOD, ADR-0002, REPO_ROOT, SCRIPT, smoke()

### Community 118 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 119 - "Storefront: Kontak fallback null tests"
Cohesion: 0.40
Nodes (3): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH

### Community 121 - "Root dependency overrides"
Cohesion: 0.40
Nodes (5): overrides, sharp, shell-quote, smol-toml, source-map-js

### Community 122 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 124 - "Graph-update tool (knowledge:graph:update)"
Cohesion: 0.40
Nodes (4): COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 125 - "Build id writer script"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 126 - "labelClassName"
Cohesion: 0.67
Nodes (3): labelClassName(), GET(), prerender

### Community 127 - "Storefront: Bagikan build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 128 - "Storefront: Dengar build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE

### Community 130 - "Storefront: Logo instansi build smoke tests"
Cohesion: 0.50
Nodes (3): ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 134 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 142 - "Repo: Repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 143 - "Workspace member globs"
Cohesion: 0.67
Nodes (3): workspaces, apps/*, packages/*

## Knowledge Gaps
- **986 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+981 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront: Bun` to `Storefront: Dengar build smoke tests`, `OpenGrep SAST scan and adoption baseline`, `Storefront: Logo instansi build smoke tests`, `Dependency freshness report tooling`, `Local CI fork and git helpers`, `Storefront: Afiliasi build smoke tests`, `Template init planner`, `Storefront: Pesan build smoke tests`, `Gate report formatter`, `Release & changeset tooling`, `Shared profile-route test harness`, `Seed-profile validation tests`, `Release image build tooling`, `Storefront build-id and stub lifecycle`, `Root tests: Changelog`, `E2E ports and global setup entry`, `MySQL dump reader`, `Root tests: Audit data pribadi tests`, `BPS table row fixtures`, `Deploy scenario test harness`, `Repo: Package`, `Release publish and process helpers`, `Root tests: Audit graf tests`, `Storefront: Booking build smoke tests`, `Social-meta build-smoke test`, `Release audit tests`, `Root tests: Deploy smoke bun runtime tests`, `Storefront: Kontak fallback null tests`, `Sidebar build smoke tests`, `Graph-update tool (knowledge:graph:update)`, `Build id writer script`, `Storefront: Bagikan build smoke tests`?**
  _High betweenness centrality (0.310) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Site identity composition` to `News feed, rubric and pagination`, `Storefront: Masuk`, `Booking contract and account reservations`, `Marketing data client`, `Blog & ad-placement fetch helpers`, `Order status pages and rendering`, `Storefront footer and app-install prompt`, `News navigation`, `Site build-profile config`, `Environment access and static page fetch`, `News article view`, `Shared profile-route test harness`, `Article/video schema & breadcrumbs`, `Storefront: Akun pesan`, `Account contract types (akun-kontrak)`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Why does `buildProfile()` connect `Shared profile-route test harness` to `Storefront: Bun`, `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _986 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `OpenGrep SAST scan and adoption baseline` be split into smaller, more focused modules?**
  _Cohesion score 0.05444743935309973 - nodes in this community are weakly interconnected._
- **Should `News feed, rubric and pagination` be split into smaller, more focused modules?**
  _Cohesion score 0.04437316225608126 - nodes in this community are weakly interconnected._
- **Should `Tooling: Lib storefront consumer contract` be split into smaller, more focused modules?**
  _Cohesion score 0.05052125100240577 - nodes in this community are weakly interconnected._