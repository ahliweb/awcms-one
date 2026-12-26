# Graph Report - .  (2026-12-25)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4512 nodes · 10851 edges · 175 communities (162 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 82 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `68ee2881`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Booking contract and account reservations
- CMS seed CLI
- Storefront dev stub server (awcms API)
- Formal-document generator: model, status and rendering
- Dev server routing & Daerah panel
- Storefront: article view, dates and archive
- L1 runner: ecosystem detection, linters and gate
- Release tool, changesets and changelog
- Storefront: accessibility preferences panel
- Storefront: Akun klien
- Commerce catalog wire types
- Storefront: route registry
- News and video detail pages
- Stored customer session and its clients
- Site build-profile config
- Storefront: shop client and region select
- Storefront theme and brand tokens
- Storefront: marketing catalogue and site profile
- First-party analytics beacon
- Repo: Scripts
- Build profiles and web manifest
- Storefront build smoke tests and their stub server
- Local CI: step execution and leg runners
- L1 Bandit and PHPStan pinned install
- Storefront: regions and partner institutions
- Local CI: orchestration, fork and commit statuses
- Order page script and refusals
- Storefront: most-read articles from analytics
- Knowledge-graph gate (audit:graf)
- Storefront: sign-in, sign-up and idempotency keys
- Push enrolment and sign-out flow
- Storefront customer push
- Gates: Audit data pribadi
- Local CI: SAST rules and lock
- Share-row (bagikan) tests
- Storefront: news posts, institutions and ad slots
- Storefront media resolution and page loading
- Single-flight guard and account messages
- Dependency freshness report tooling
- Translation mirror checks and stamping
- Release images and translation stamp tooling
- Obsidian export tool tests
- Storefront: article view and Jakarta dates
- Checkout region & courier lookups
- Static page & portable text rendering
- Booking order form script
- Storefront: notification settings page
- Customer session & wishlist sync
- E2E accessibility and responsive specs
- L1 tool installer and signature verification
- Build id writer, graph update tool and booking build test
- Storefront: product listing script
- Template init: CLI and colour
- Scanner Signature Verification Tests
- Storefront: text catalog
- Checkout: phone, region and points input
- Storefront: build canary
- Consumer contract: operations and schema slice
- template:init rewrite plan
- Gate: document audit
- DNS manifest: CLI tests and fakes
- Storefront: build locale and push stub
- Astro profile route injection
- Affiliate account page script
- Seed-profile validation tests
- Storefront: news and profile navigation
- Storefront: shopping cart contract and client
- Local CI: leg definitions and derived product
- Legacy seputarborneo importer
- Local CI: process execution, L1 layer and baselines
- Dependency freshness: image references and report
- Local CI: disposable worktrees and sweep
- Release publishing and notes
- Gate: Bun-only scan and runtime entrypoints
- CMS API fetch client
- Catalog price and search filter
- Single-flight form guard
- Booking e2e helpers
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Root tests: Fixture skema
- Compose jobs: secrets per job test
- Local CI: L1 tool installer and signature checks
- L1 dated OSV database snapshot
- E2E global setup
- Local CI: L1 security layer
- Agent instruction gate
- Storefront contract gate test
- DNS manifest: command line
- Sitemap XML rendering
- Obsidian export tool
- DNS manifest: plan diff
- Ad popup widget
- Lockfile consistency check
- Storefront: cart page and WhatsApp fallback
- Storefront tsconfig compiler options
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Blog & ad-placement fetch helpers
- Legacy importer tests
- Gate: Bun-only text scanner
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- E2E ports and global setup entry
- Production compose tests
- Deploy preflight
- Gate: Bun-only deployment manifests test
- Dependency freshness: drift classes and held-back entries
- Account address book
- Storefront tests: commerce isolation of berita and landing
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- BPS table row fixtures
- OpenGrep report parsing
- PWA web manifest
- Deploy scenario test harness
- Storefront contract: what counts as a break
- Storefront package.json manifest
- Product page variant selection script
- Base tsconfig compiler options
- Deploy shell common library
- Customer push device and status contract
- Storefront package scripts
- Storefront: enrolling a device for push
- kontrak package manifest
- Secret redaction in logs
- Subtree-write guard tests
- Storefront contract: slice, drift and checks
- Storefront browser tests: server start and stop
- Local CI: watcher and recorded results
- Template init test: removed WhatsApp provider
- Single-flight contract test
- Production job-runner script
- Root dependency overrides
- Obsidian export test
- Push-only service worker click handling
- No-prerender guard tests
- Local CI: dependency audit exceptions
- Contract import-direction test
- Local CI: Bun version pin
- Local CI: run lock
- Gate: Bun-only Dockerfile stages
- Storefront contract tool
- Wishlist merge after sign-in
- Gate: Bun-only compose services
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- Gate script standards and report format
- packages/gerbang manifest
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Local CI: ad-hoc database suite list
- Env-example coverage test
- Document cleanup of template:init
- Push error texts
- Footer contrast tests
- Lynx direction doc test
- Bun runtime image smoke
- Dependency freshness: image tag drift
- Gate scope of template:init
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
- `listMirrors()` --indirect_call--> `isMirrorInScope()`  [INFERRED]
  tools/docs-i18n-stamp.mjs → packages/gerbang/lib/docs-i18n-checks.mjs
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (175 total, 13 thin omitted)

### Community 0 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (78): labelTombolBayar(), alasanTidakBisaBatal(), balanceAfterDeposit(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi(), buatPathPesan() (+70 more)

### Community 1 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 2 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (72): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+64 more)

### Community 3 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 4 - "Dev server routing & Daerah panel"
Cohesion: 0.05
Nodes (69): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+61 more)

### Community 5 - "Storefront: article view, dates and archive"
Cohesion: 0.05
Nodes (65): RawTerm, AuthorArchive, BeritaFeedItem, buildIndex(), buildRubrikForest(), collectAncestors(), collectDescendantSlugs(), DaerahArchive (+57 more)

### Community 6 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (71): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+63 more)

### Community 7 - "Release tool, changesets and changelog"
Cohesion: 0.05
Nodes (58): ADR-0023, dated, oldest, pending, reporter, todayIso, changelogSection(), findChangelogHeadings() (+50 more)

### Community 8 - "Storefront: accessibility preferences panel"
Cohesion: 0.06
Nodes (47): A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, A11Y_STORAGE_VERSION, A11yPreferences, applyPreferences(), ATTRIBUTES, AttributeTarget, clearAppliedPreferences() (+39 more)

### Community 9 - "Storefront: Akun klien"
Cohesion: 0.09
Nodes (61): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+53 more)

### Community 10 - "Commerce catalog wire types"
Cohesion: 0.06
Nodes (48): assertNeverProductStatus(), buildCategoryTree(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent (+40 more)

### Community 11 - "Storefront: route registry"
Cohesion: 0.09
Nodes (28): socialIcons, tokoAktif, FOOTER_PAGE_LINKS, PRIMARY_NAV, SEARCH_SURFACE, ROUTE_GROUPS, ROUTES, STATIC_PAGE_SLUGS (+20 more)

### Community 12 - "News and video detail pages"
Cohesion: 0.06
Nodes (46): SITEMAP_SOURCES, absoluteUrl(), DefaultIdentity, siteUrl, ResolvedMedia, getRelatedPosts(), PostDetail, ADR-0109 (+38 more)

### Community 13 - "Stored customer session and its clients"
Cohesion: 0.07
Nodes (46): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+38 more)

### Community 14 - "Site build-profile config"
Cohesion: 0.08
Nodes (41): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, run (+33 more)

### Community 15 - "Storefront: shop client and region select"
Cohesion: 0.06
Nodes (51): formatTanggalPendek(), KetersediaanMenginap, KuotaBooking, labelZonaWaktu(), nomorHari(), parseParamCari(), periksaTanggal(), tanggalLokal() (+43 more)

### Community 16 - "Storefront theme and brand tokens"
Cohesion: 0.06
Nodes (41): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, chunk() (+33 more)

### Community 17 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (45): getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry, FlashSaleStatus (+37 more)

### Community 18 - "First-party analytics beacon"
Cohesion: 0.06
Nodes (32): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+24 more)

### Community 19 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 20 - "Build profiles and web manifest"
Cohesion: 0.06
Nodes (41): activeRouteKeys(), CSP_NEEDS, CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry (+33 more)

### Community 21 - "Storefront build smoke tests and their stub server"
Cohesion: 0.08
Nodes (20): canSpawnBun(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, BuildAndServeOptions (+12 more)

### Community 22 - "Local CI: step execution and leg runners"
Cohesion: 0.14
Nodes (35): HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), DEFAULT_KILL_GRACE_MS, describeFailure(), installSignalForwarders(), liveGroups (+27 more)

### Community 23 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (44): cariEkosistem(), EkosistemSiap, Konteks, bacaPin(), BerkasPin, cacheDir(), Pengunduh, PIN_BAWAAN (+36 more)

### Community 24 - "Storefront: regions and partner institutions"
Cohesion: 0.08
Nodes (37): rubrikColumn, year, daerahActive, buildRegionIndex(), findKaltengProvince(), getProvinces(), getRegenciesOf(), getResolvableRegionsByCode() (+29 more)

### Community 25 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.12
Nodes (35): gitRunOrThrow(), FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs() (+27 more)

### Community 26 - "Order page script and refusals"
Cohesion: 0.08
Nodes (38): AkunPesananHalaman, Percakapan, PercakapanHalaman, PESAN_KONFLIK_KUNCI, loadFailureText(), WORDED, createPesananRenderer(), STATUS_LABELS (+30 more)

### Community 27 - "Storefront: most-read articles from analytics"
Cohesion: 0.08
Nodes (25): fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath(), TERPOPULER_RANGE (+17 more)

### Community 28 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 29 - "Storefront: sign-in, sign-up and idempotency keys"
Cohesion: 0.09
Nodes (36): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+28 more)

### Community 30 - "Push enrolment and sign-out flow"
Cohesion: 0.09
Nodes (30): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru, infoDari() (+22 more)

### Community 31 - "Storefront customer push"
Cohesion: 0.09
Nodes (38): DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), kunciSama(), kunciServerKeBytes() (+30 more)

### Community 32 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (37): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+29 more)

### Community 33 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (38): COMMIT, dirs, fixture(), ADR-0060, put(), temp(), writeRules(), main() (+30 more)

### Community 34 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 35 - "Storefront: news posts, institutions and ad slots"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllInstitutions() (+22 more)

### Community 36 - "Storefront media resolution and page loading"
Cohesion: 0.09
Nodes (31): SITE_PROFILE_ENV, chunk(), fetchMediaPublicOrigin(), isExpectedRefusal(), markUnresolved(), MediaPublicOrigin, RawResolvedMediaItem, resetMediaCachesForTests() (+23 more)

### Community 37 - "Single-flight guard and account messages"
Cohesion: 0.10
Nodes (27): bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan, kodeValid(), namaBerkasEkspor(), PESAN_KODE_SALAH (+19 more)

### Community 38 - "Dependency freshness report tooling"
Cohesion: 0.10
Nodes (38): argValue(), collectAdvisories(), collectBun(), collectImageRefs(), collectImages(), collectOutdated(), collectOverrides(), COMPOSE_FILES (+30 more)

### Community 39 - "Translation mirror checks and stamping"
Cohesion: 0.12
Nodes (28): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+20 more)

### Community 40 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 41 - "Obsidian export tool tests"
Cohesion: 0.06
Nodes (20): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+12 more)

### Community 42 - "Storefront: article view and Jakarta dates"
Cohesion: 0.09
Nodes (23): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+15 more)

### Community 43 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 44 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (32): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+24 more)

### Community 45 - "Booking order form script"
Cohesion: 0.16
Nodes (34): buatHoldAktif(), MetodeBayarBooking, ParamPesan, parseHoldAktif(), pesanGalatBooking(), sidikPermintaan(), backToSearchHref(), focusHeading() (+26 more)

### Community 46 - "Storefront: notification settings page"
Cohesion: 0.13
Nodes (32): ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata(), consentVersionForPage() (+24 more)

### Community 47 - "Customer session & wishlist sync"
Cohesion: 0.17
Nodes (26): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+18 more)

### Community 48 - "E2E accessibility and responsive specs"
Cohesion: 0.08
Nodes (22): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+14 more)

### Community 49 - "L1 tool installer and signature verification"
Cohesion: 0.12
Nodes (32): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), bacaCatatanVerifikasi() (+24 more)

### Community 50 - "Build id writer, graph update tool and booking build test"
Cohesion: 0.06
Nodes (26): buildId, OUT_PATH, resolveBuildId(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), canSpawnBun() (+18 more)

### Community 51 - "Storefront: product listing script"
Cohesion: 0.11
Nodes (29): labelClassName(), paginateProdukIndex(), ProductSort, ProdukIndexFilter, emptyState, grid, heading, paginationEl (+21 more)

### Community 52 - "Template init: CLI and colour"
Cohesion: 0.14
Nodes (26): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), pruneAllowList(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults() (+18 more)

### Community 53 - "Scanner Signature Verification Tests"
Cohesion: 0.10
Nodes (28): periksaPin(), trustedRootDariPin(), ambilDanCek(), ekor(), HasilAnak, jalankanNyata(), KonteksVerifikasi, lingkunganVerifikasi() (+20 more)

### Community 54 - "Storefront: text catalog"
Cohesion: 0.12
Nodes (21): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, tags (+13 more)

### Community 55 - "Checkout: phone, region and points input"
Cohesion: 0.13
Nodes (26): Alamat, ADR-0043, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin(), PoinAkun (+18 more)

### Community 56 - "Storefront: build canary"
Cohesion: 0.08
Nodes (28): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+20 more)

### Community 57 - "Consumer contract: operations and schema slice"
Cohesion: 0.09
Nodes (30): ADR-0024, ALL, bop(), BROWSER_DIRS, COMPOSITION, direct(), extractPathLiterals(), findNegativeCaseProblems() (+22 more)

### Community 58 - "template:init rewrite plan"
Cohesion: 0.16
Nodes (25): ADR-0018, requiredRewriteTargets(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES, BJEKMART_SEED_ASSET_FILES, OLD_LAYOUT_SEED_DATA_FILES, extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE (+17 more)

### Community 59 - "Gate: document audit"
Cohesion: 0.15
Nodes (30): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+22 more)

### Community 60 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 61 - "Storefront: build locale and push stub"
Cohesion: 0.11
Nodes (22): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+14 more)

### Community 62 - "Astro profile route injection"
Cohesion: 0.12
Nodes (24): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+16 more)

### Community 63 - "Affiliate account page script"
Cohesion: 0.12
Nodes (27): AfiliasiKomisiHalaman, UlasanAkun, buildWhatsappUrl(), appendKomisiRows(), hideSubmitError(), KOMISI_STATUS_LABELS, KOMISI_STATUS_TONES, loadMoreKomisi() (+19 more)

### Community 64 - "Seed-profile validation tests"
Cohesion: 0.15
Nodes (23): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, check(), isNonEmptyString() (+15 more)

### Community 65 - "Storefront: news and profile navigation"
Cohesion: 0.12
Nodes (22): StaticPageSummary, flattenRubrikTree(), getRubrikTree(), paginate(), selectNavUtamaRubrik(), getPrimaryNav(), insertAfter(), ResolvedNavItem (+14 more)

### Community 66 - "Storefront: shopping cart contract and client"
Cohesion: 0.20
Nodes (21): addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart(), updateCartLineQuantity(), addOrMergeLine() (+13 more)

### Community 67 - "Local CI: leg definitions and derived product"
Cohesion: 0.12
Nodes (18): ADR-0021, CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, WORKFLOWS_DIR, orchestrate, pkg (+10 more)

### Community 68 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 69 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.21
Nodes (20): ADR-0060, main(), today(), ADR-0060, BaselineEntry, isBaselined(), parseBaseline(), partitionBlockingFindings() (+12 more)

### Community 70 - "Dependency freshness: image references and report"
Cohesion: 0.11
Nodes (24): AuditAdvisory, AuditReport, BunPinData, cell(), Disposition, DriftLevel, FreshnessManifest, HeldBackEntry (+16 more)

### Community 71 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.14
Nodes (21): gitLines(), gitRun(), addWorktree(), fixtureRepo(), later(), sweep(), uid, DEFAULT_MAX_AGE_MS (+13 more)

### Community 72 - "Release publishing and notes"
Cohesion: 0.21
Nodes (18): gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag() (+10 more)

### Community 73 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 74 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 75 - "Catalog price and search filter"
Cohesion: 0.15
Nodes (15): filterProdukIndex(), normalizeSearchTerm(), comparePrices(), formatDiscountPercent(), formatPrice(), PRICE_FORMATTER, priceToNumber(), ADR-0003 (+7 more)

### Community 76 - "Single-flight form guard"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 77 - "Booking e2e helpers"
Cohesion: 0.12
Nodes (15): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+7 more)

### Community 78 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 79 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 80 - "Root tests: Fixture skema"
Cohesion: 0.14
Nodes (19): bundle, ADR-0058, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+11 more)

### Community 81 - "Compose jobs: secrets per job test"
Cohesion: 0.11
Nodes (22): blankedFrom(), DOCUMENTED, envFileWith(), everyName, expectedBlanks(), FULL_ENV_FILE, GLOBAL, grants (+14 more)

### Community 82 - "Local CI: L1 tool installer and signature checks"
Cohesion: 0.13
Nodes (22): Biner, argValue(), cetakVerifikasi(), ekstrakAnggota(), HasilPasang, main(), NAMA_BINER, OpsiPasang (+14 more)

### Community 83 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 84 - "E2E global setup"
Cohesion: 0.15
Nodes (17): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+9 more)

### Community 85 - "Local CI: L1 security layer"
Cohesion: 0.20
Nodes (19): ADR-0062, adalahLockfile(), RunResult, describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary (+11 more)

### Community 86 - "Agent instruction gate"
Cohesion: 0.14
Nodes (18): files, HERE, listing, reporter, rootFlag, tracked, checkInstructionText(), FILLER_NAMES (+10 more)

### Community 87 - "Storefront contract gate test"
Cohesion: 0.11
Nodes (20): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, mutated(), problemsFor() (+12 more)

### Community 88 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 89 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 90 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 91 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 92 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 93 - "Lockfile consistency check"
Cohesion: 0.15
Nodes (16): isBelow(), overriddenPackage(), requestsHeldBack(), stripTrailingCommas(), REPO, ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces() (+8 more)

### Community 94 - "Storefront: cart page and WhatsApp fallback"
Cohesion: 0.17
Nodes (17): Cart, CartLineRequest, CartQuote, quoteCart(), QuoteLine, buildWhatsappCartMessage(), lineText(), ADR-0003 (+9 more)

### Community 95 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 96 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 97 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 98 - "Blog & ad-placement fetch helpers"
Cohesion: 0.16
Nodes (13): getLegacyRedirectRows(), getVideo(), buildLegacyRedirectMap(), lastPathSegment(), LegacyRedirectRow, normalizeLegacyPath(), ADR-0071, GET() (+5 more)

### Community 99 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 100 - "Gate: Bun-only text scanner"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 101 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 102 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 103 - "E2E ports and global setup entry"
Cohesion: 0.17
Nodes (8): api(), register(), Sesi, LOOKUPS, openOrderCancelledElsewhere(), reviewOrder(), PREVIEW_PORT, STUB_PORT

### Community 104 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 105 - "Deploy preflight"
Cohesion: 0.22
Nodes (14): createReporter(), checkDistForToken(), checkStorefrontEnvShape(), collectFiles(), isHttpsUrl(), loadEnv(), looksLikeToken(), main() (+6 more)

### Community 106 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 107 - "Dependency freshness: drift classes and held-back entries"
Cohesion: 0.21
Nodes (15): fixture(), FIXTURES, HOLD, json(), assignDispositions(), buildManifest(), buildOverrideRow(), classifyDrift() (+7 more)

### Community 108 - "Account address book"
Cohesion: 0.28
Nodes (15): AlamatInput, clearFieldErrors(), closeForm(), deleteAlamat(), hideSubmitError(), loadList(), openFormForCreate(), openFormForEdit() (+7 more)

### Community 109 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.20
Nodes (15): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+7 more)

### Community 110 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 111 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 112 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 113 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 114 - "OpenGrep report parsing"
Cohesion: 0.24
Nodes (14): Severity, SAST_RULE_ID_PREFIX, BLIND_SPOTS, EngineError, fatalReason(), isInRulesDir(), isUnfinished(), normalizeRuleId() (+6 more)

### Community 115 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 116 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 117 - "Storefront contract: what counts as a break"
Cohesion: 0.23
Nodes (14): acceptsNull(), asSet(), browserKeysOf(), collectRefs(), componentRoles(), dereference(), findContractBreaks(), findRequestProblems() (+6 more)

### Community 118 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 119 - "Product page variant selection script"
Cohesion: 0.23
Nodes (12): CommerceProductVariant, findVariantForSelection(), currentVariant(), effectiveMaxQuantity(), effectivePrice(), FlashSalePayload, hasSelection(), ProdukDetailPayload (+4 more)

### Community 120 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 121 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 122 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 123 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 124 - "Storefront: enrolling a device for push"
Cohesion: 0.27
Nodes (3): SiteLocale, aktifkanPerangkat(), PortPeramban

### Community 125 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 126 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 127 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 128 - "Storefront contract: slice, drift and checks"
Cohesion: 0.31
Nodes (11): buildFixture(), buildSlice(), compareBrowserScanToSlice(), compareScanToSlice(), findFixtureDrift(), findRequestBodyGaps(), findUndeclaredQueryParams(), opKey() (+3 more)

### Community 129 - "Storefront browser tests: server start and stop"
Cohesion: 0.24
Nodes (8): buildAndServe(), globalSetup(), pump(), RunningServer, ServerOptions, startServer(), STUB_START_DEADLINE_MS, ADR-0002

### Community 130 - "Local CI: watcher and recorded results"
Cohesion: 0.42
Nodes (7): ciDefinitionHash(), listFilesRecursive(), evidenceDir(), lockFilePath(), resultKey(), resultsDir(), stateRoot()

### Community 131 - "Template init test: removed WhatsApp provider"
Cohesion: 0.24
Nodes (7): canSpawn(), configFiles(), FORBIDDEN_ASSIGNMENTS, listFiles(), makeTempCopy(), PROFILES, tempDirs

### Community 132 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 133 - "Production job-runner script"
Cohesion: 0.36
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 134 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml@<1.9.0 (+1 more)

### Community 135 - "Obsidian export test"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 136 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 137 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 138 - "Local CI: dependency audit exceptions"
Cohesion: 0.46
Nodes (6): valid, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs(), parseAuditExceptions(), runBunAuditWithExceptions()

### Community 139 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 140 - "Local CI: Bun version pin"
Cohesion: 0.52
Nodes (5): PKG, BunPinResult, checkBunPin(), enforceBunPinOrThrow(), readPinnedBunVersion()

### Community 141 - "Local CI: run lock"
Cohesion: 0.48
Nodes (5): acquireLock(), isProcessAlive(), Lock, readHolder(), tryCreate()

### Community 142 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 143 - "Storefront contract tool"
Cohesion: 0.29
Nodes (6): BUNDLE_PATH, findResolvedPending(), FIXTURE_PATH, serializeFixture(), args, bundle

### Community 144 - "Wishlist merge after sign-in"
Cohesion: 0.53
Nodes (3): gabungkanWishlist(), WISHLIST_SYNC_MAX_ITEMS, WishlistSinkronItem

### Community 145 - "Gate: Bun-only compose services"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 146 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 147 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 148 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 149 - "Gate script standards and report format"
Cohesion: 0.40
Nodes (3): formatReport(), SCRIPT_DIRS, scripts

### Community 150 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 152 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 153 - "Local CI: ad-hoc database suite list"
Cohesion: 0.60
Nodes (3): CMS, AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite()

### Community 155 - "Document cleanup of template:init"
Cohesion: 0.50
Nodes (4): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL

### Community 156 - "Push error texts"
Cohesion: 0.67
Nodes (4): PushErrorsCatalog, lamaTunggu(), petakanGalat(), ambilHasil()

### Community 160 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

### Community 161 - "Dependency freshness: image tag drift"
Cohesion: 0.67
Nodes (4): analyzeHubTags(), classifyTagDrift(), compareParts(), pickNewestTag()

### Community 162 - "Gate scope of template:init"
Cohesion: 0.83
Nodes (3): run(), runFollowUpGates(), testScopeArgs()

## Knowledge Gaps
- **1165 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1160 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Build id writer, graph update tool and booking build test` to `Storefront browser tests: server start and stop`, `Template init test: removed WhatsApp provider`, `L1 runner: ecosystem detection, linters and gate`, `Obsidian export test`, `Release tool, changesets and changelog`, `Local CI: dependency audit exceptions`, `Site build-profile config`, `Social meta build smoke test`, `Storefront build smoke tests and their stub server`, `Local CI: step execution and leg runners`, `Sidebar build smoke test`, `L1 Bandit and PHPStan pinned install`, `Local CI: orchestration, fork and commit statuses`, `Gates: Audit data pribadi`, `Dependency freshness report tooling`, `Release images and translation stamp tooling`, `Obsidian export tool tests`, `L1 tool installer and signature verification`, `Scanner Signature Verification Tests`, `Storefront: build locale and push stub`, `Local CI: process execution, L1 layer and baselines`, `Local CI: disposable worktrees and sweep`, `Release publishing and notes`, `Local CI: L1 tool installer and signature checks`, `Agent instruction gate`, `Deploy preflight`, `Storefront tests: commerce isolation of berita and landing`, `Repo: Package`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`, `Subtree-write guard tests`?**
  _High betweenness centrality (0.287) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Build id writer, graph update tool and booking build test`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Why does `ROUTES` connect `Storefront: route registry` to `Booking contract and account reservations`, `Storefront: news and profile navigation`, `Blog & ad-placement fetch helpers`, `Storefront: news posts, institutions and ad slots`, `Storefront: article view, dates and archive`, `Single-flight guard and account messages`, `Storefront: article view and Jakarta dates`, `Commerce catalog wire types`, `News and video detail pages`, `Catalog price and search filter`, `Stored customer session and its clients`, `Site build-profile config`, `E2E accessibility and responsive specs`, `Storefront: marketing catalogue and site profile`, `Build profiles and web manifest`, `Storefront: regions and partner institutions`, `Order page script and refusals`, `Storefront: sign-in, sign-up and idempotency keys`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1165 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Booking contract and account reservations` be split into smaller, more focused modules?**
  _Cohesion score 0.060240963855421686 - nodes in this community are weakly interconnected._
- **Should `CMS seed CLI` be split into smaller, more focused modules?**
  _Cohesion score 0.05540499849442939 - nodes in this community are weakly interconnected._
- **Should `Storefront dev stub server (awcms API)` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._