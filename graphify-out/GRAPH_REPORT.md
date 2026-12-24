# Graph Report - .  (2026-12-24)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4480 nodes · 10783 edges · 177 communities (160 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 78 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a0ba6872`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Storefront: article view, dates and archive
- Dependency freshness report tooling
- Commerce catalog wire types
- CMS seed CLI
- Formal-document generator: model, status and rendering
- Booking contract and account reservations
- Storefront dev stub server (awcms API)
- Gate: document audit
- L1 runner: ecosystem detection, linters and gate
- Storefront: route registry
- Storefront: Akun klien
- Storefront media resolution and page loading
- Storefront: shop client and region select
- Storefront: shopping cart contract and client
- Storefront: news and profile navigation
- Storefront: marketing catalogue and site profile
- Storefront theme and brand tokens
- Booking order form script
- Repo: Scripts
- Build profiles and web manifest
- Storefront build-id and stub lifecycle
- Single-flight guard and account messages
- Local CI: step execution and leg runners
- Local CI: orchestration, fork and commit statuses
- L1 tool installer and signature verification
- News and video detail pages
- Consumer contract: operations and schema slice
- Knowledge-graph gate (audit:graf)
- L1 Bandit and PHPStan pinned install
- Affiliate account page script
- Gates: Audit data pribadi
- Site build-profile config
- Push enrolment and sign-out flow
- Share-row (bagikan) tests
- Blog & ad-placement fetch helpers
- Storefront customer push
- Customer session & wishlist sync
- Local CI: leg definitions and derived product
- Storefront: notification settings page
- Local CI: SAST rules and lock
- Tooling: Lib storefront consumer contract
- Translation mirror checks and stamping
- Seed-profile validation tests
- Order page script and refusals
- Storefront: Masuk
- Release images and translation stamp tooling
- Checkout region & courier lookups
- Static page & portable text rendering
- Dev server routing & Daerah panel
- Storefront: text catalog
- Local CI: process execution, L1 layer and baselines
- Storefront: regions and partner institutions
- DNS manifest: CLI tests and fakes
- Storefront: build locale and push stub
- Template init: CLI and colour
- Storefront server: legacy redirect rules
- E2E accessibility and responsive specs
- Account address book
- Obsidian export tool tests
- Local CI: disposable worktrees and sweep
- Local CI: OpenGrep runner
- Storefront: accessibility preferences panel
- Legacy seputarborneo importer
- Release publishing and notes
- Gate: Bun-only scan and runtime entrypoints
- Root tests: Fixture skema
- CMS API fetch client
- template:init rewrite plan
- Customer session contract
- Stored customer session and its clients
- Single-flight form guard
- DNS manifest: records and parsing
- Tooling: Knowledge graph combine
- Compose jobs: secrets per job test
- L1 dated OSV database snapshot
- First-party analytics beacon
- Booking e2e helpers
- Local CI: L1 security layer
- DNS manifest: command line
- Sitemap XML rendering
- E2E global setup
- Obsidian export tool
- DNS manifest: plan diff
- Ad popup widget
- Scanner Signature Verification Tests
- Astro profile route injection
- Storefront: site config, feeds and sitemap sources
- Storefront: search listing client
- Storefront tsconfig compiler options
- E2E ports and global setup entry
- Read-aloud (dengar) player
- Storefront: affiliate contract and capture
- Changeset parsing and version numbers
- Release tool
- Legacy importer tests
- Gate: Bun-only text scanner
- L1 Scanner Exceptions
- DNS manifest: Cloudflare provider
- Storefront: product listing script
- Storefront: build canary
- Storefront: newsletter forms test
- Storefront tests: commerce isolation of berita and landing
- Production compose tests
- Release version mirrors
- Gate: Bun-only deployment manifests test
- Storefront: analytics loader and CMS origin
- Changelog sections and release notes
- Repo: Package
- MySQL dump reader
- Workspace dev dependencies (root and storefront)
- Profile build assertions and README screenshots
- Personal-data audit configuration
- BPS table row fixtures
- PWA web manifest
- Storefront: stored accessibility preferences
- Deploy scenario test harness
- Storefront package.json manifest
- Early accessibility script test
- Browser test build and server
- Lockfile consistency check
- Base tsconfig compiler options
- Deploy shell common library
- Document cleanup of template:init
- Customer push device and status contract
- OpenGrep report parsing
- Storefront package scripts
- Storefront: enrolling a device for push
- kontrak package manifest
- Secret redaction in logs
- Subtree-write guard tests
- CSP media origins
- Gate scope of template:init
- Push configuration and enrolment guard
- Graph update tool and read-aloud build test
- Single-flight contract test
- Contact fallback and institution logo build tests
- Production job-runner script
- Root dependency overrides
- Gate: changeset backlog
- Obsidian export: vault content tests
- Google Analytics settings and CSP
- Push-only service worker click handling
- No-prerender guard tests
- Push service worker test
- Contract import-direction test
- Gate: Bun-only Dockerfile stages
- Booking build smoke test
- Gate: Bun-only compose services
- Social meta build smoke test
- Stale-phrase prose check
- packages/config manifest
- packages/gerbang manifest
- Early accessibility script
- Google Analytics start
- Promo popup script
- Sidebar build smoke test
- Kontrak tsconfig compiler options
- Bun runtime smoke script test
- Env-example coverage test
- Storefront build id writer
- Reduced motion preference
- Footer contrast tests
- Lynx direction doc test
- Bun runtime image smoke
- E2E: double tap on sign-up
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
8. `authHeader()` - 37 edges
9. `denganPembersihanSesi()` - 37 edges
10. `TokoApiError` - 37 edges

## Surprising Connections (you probably didn't know these)
- `git()` --calls--> `gitRunOrThrow()`  [EXTRACTED]
  tools/rilis.mjs → packages/gerbang/lib/git.mjs
- `resolveBuildId()` --references--> `bun`  [EXTRACTED]
  apps/storefront/scripts/write-build-id.mjs → package.json
- `run()` --references--> `bun`  [EXTRACTED]
  tools/knowledge-graph-update.mjs → package.json
- `startStub()` --indirect_call--> `chunk()`  [INFERRED]
  tools/ci/runners/template.ts → apps/storefront/src/lib/awcms/media.ts
- `launcherViolations()` --indirect_call--> `token()`  [INFERRED]
  tests/support/bun-only-scan.mjs → apps/storefront/tests/e2e/a11y-panel.e2e.ts

## Import Cycles
- 2-file cycle: `apps/storefront/src/lib/toko-klien.ts -> apps/storefront/src/lib/toko-permintaan.ts -> apps/storefront/src/lib/toko-klien.ts`

## Communities (177 total, 17 thin omitted)

### Community 0 - "Storefront: article view, dates and archive"
Cohesion: 0.03
Nodes (90): absoluteShareUrl, avatarInitials, bodyHtml, breadcrumbItems, heroCaption, heroCredit, readingMinutes, wasUpdated (+82 more)

### Community 1 - "Dependency freshness report tooling"
Cohesion: 0.06
Nodes (81): fixture(), FIXTURES, HOLD, json(), argValue(), collectAdvisories(), collectBun(), collectImageRefs() (+73 more)

### Community 2 - "Commerce catalog wire types"
Cohesion: 0.05
Nodes (58): assertNeverProductStatus(), buildCategoryTree(), buildPriceTiers(), buildProdukIndex(), CategoryNode, collectCategorySubtreeIds(), CommerceBundle, CommerceBundleComponent (+50 more)

### Community 3 - "CMS seed CLI"
Cohesion: 0.06
Nodes (78): AdPlacementSeed, apiCall(), ApiResult, applySiteProfile(), assertOk(), attemptCreateVerifiedMediaObject(), BASE_URL, CategorySeed (+70 more)

### Community 4 - "Formal-document generator: model, status and rendering"
Cohesion: 0.06
Nodes (63): cli(), loadSample(), SAMPLE_DIR, temps, CliDeps, parseArgs(), pdfName(), readManifest() (+55 more)

### Community 5 - "Booking contract and account reservations"
Cohesion: 0.06
Nodes (73): HasilBayar, labelTombolBayar(), mulaiPembayaranGateway(), alasanTidakBisaBatal(), bandingkanUang(), BarisUang, BOOKING_AKTIF_KEY, buatPathDetailReservasi() (+65 more)

### Community 6 - "Storefront dev stub server (awcms API)"
Cohesion: 0.05
Nodes (68): ACCOUNTS, ANALYTICS_RANGES, analyticsPages(), bookingStub, buildAffiliateLink(), buildCourierOptions(), buildPaymentInstructions(), computeQuote() (+60 more)

### Community 7 - "Gate: document audit"
Cohesion: 0.05
Nodes (65): actualCount(), adrStatus(), auditAdrCitations(), auditAdrIndex(), auditLinkedCounts(), auditLinks(), auditNamedPaths(), auditOneIndex() (+57 more)

### Community 8 - "L1 runner: ecosystem detection, linters and gate"
Cohesion: 0.06
Nodes (70): adalahDockerfile(), adalahPemblokir(), adalahWorkflow(), anak, bacaJson(), bandingkanBaseline(), barisPertama(), BASELINE_REL (+62 more)

### Community 9 - "Storefront: route registry"
Cohesion: 0.08
Nodes (28): socialIcons, tokoAktif, SEARCH_SURFACE, ROUTES, getStoreSettings(), ComposedSiteIdentity, EMPTY_PAYLOAD, fetchSiteIdentity() (+20 more)

### Community 10 - "Storefront: Akun klien"
Cohesion: 0.08
Nodes (62): Afiliasi, AfiliasiKomisi, ambilAfiliasi(), ambilAlamat(), ambilDetailReservasi(), ambilKomisiAfiliasi(), ambilKuotaPembatalan(), ambilPercakapan() (+54 more)

### Community 11 - "Storefront media resolution and page loading"
Cohesion: 0.06
Nodes (50): SITE_PROFILE_ENV, fetchTopPaths(), getTopPaths(), hitungTayangPerSlug(), isExpectedRefusal(), pilihTerpopuler(), resetAnalitikCacheForTests(), slugDariPath() (+42 more)

### Community 12 - "Storefront: shop client and region select"
Cohesion: 0.05
Nodes (51): KetersediaanMenginap, KuotaBooking, TawaranBooking, bacaPoinInput(), bolehPakaiPoin(), parsePoinAkun(), perkiraanDiskonPoin(), pesanKesalahanPoin() (+43 more)

### Community 13 - "Storefront: shopping cart contract and client"
Cohesion: 0.08
Nodes (49): CommerceProductVariant, findVariantForSelection(), addToCart(), clearCart(), loadCart(), newCartId(), removeCartLine(), saveCart() (+41 more)

### Community 14 - "Storefront: news and profile navigation"
Cohesion: 0.06
Nodes (47): rubrikColumn, year, daerahActive, STATIC_PAGE_SLUGS, RegionRecord, flattenRubrikTree(), getRubrikTree(), paginate() (+39 more)

### Community 15 - "Storefront: marketing catalogue and site profile"
Cohesion: 0.06
Nodes (45): CSP_NEEDS, getMediaPublicOrigin(), CustomerLevel, DEFAULT_CUSTOMER_LEVELS, EMPTY_STORE_SETTINGS, findFlashSaleForProduct(), FlashSale, FlashSaleProductEntry (+37 more)

### Community 16 - "Storefront theme and brand tokens"
Cohesion: 0.06
Nodes (41): DEFAULT_THEME_COLORS, apiOrigin(), extractThemeToken(), fetchSiteTheme(), getSiteTheme(), tenantCode(), ThemeColors, chunk() (+33 more)

### Community 17 - "Booking order form script"
Cohesion: 0.10
Nodes (54): bacaSesi(), buatHoldAktif(), formatTanggalPendek(), labelZonaWaktu(), nomorHari(), parseHoldAktif(), parseParamCari(), pengumumanAmbang() (+46 more)

### Community 18 - "Repo: Scripts"
Cohesion: 0.04
Nodes (55): scripts, audit:data-pribadi, audit:dokumen, audit:graf, audit:instruksi-agen, audit:rilis, audit:translation, build (+47 more)

### Community 19 - "Build profiles and web manifest"
Cohesion: 0.07
Nodes (40): activeRouteKeys(), CspNeeds, cspNeedsFor(), DEFAULT_SITE_PROFILE, describeProfile(), excludedRouteKeys(), FeedEntry, FEEDS (+32 more)

### Community 20 - "Storefront build-id and stub lifecycle"
Cohesion: 0.07
Nodes (26): canSpawnBun(), canSpawnBun(), canSpawnBun(), canSpawnBun(), runBuild(), ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE (+18 more)

### Community 21 - "Single-flight guard and account messages"
Cohesion: 0.08
Nodes (31): cartOrderedText(), orderRefusalText(), TEXTS, bacaPenolakan(), bacaRingkasanPenghapusan(), isKodePenolakan(), KODE_PENOLAKAN, KodePenolakan (+23 more)

### Community 22 - "Local CI: step execution and leg runners"
Cohesion: 0.13
Nodes (35): CMS, HARNESS_PORTS, alive(), startOrchestrator(), waitGone(), AD_HOC_SUITE_SOURCE, parseAdHocDatabaseSuite(), DEFAULT_KILL_GRACE_MS (+27 more)

### Community 23 - "Local CI: orchestration, fork and commit statuses"
Cohesion: 0.11
Nodes (35): FORMS, main(), parseArgs(), main(), parseArgs(), hasRecordedResult(), listOpenPrs(), main() (+27 more)

### Community 24 - "L1 tool installer and signature verification"
Cohesion: 0.09
Nodes (44): Biner, cariBiner(), argValue(), bacaCatatanVerifikasi(), bacaPin(), cacheDir(), cetakVerifikasi(), ekstrakAnggota() (+36 more)

### Community 25 - "News and video detail pages"
Cohesion: 0.08
Nodes (35): ResolvedMedia, PostDetail, ADR-0109, BreadcrumbItem, breadcrumbListSchema(), combineSchemas(), newsArticleSchema(), NewsArticleSchemaInput (+27 more)

### Community 26 - "Consumer contract: operations and schema slice"
Cohesion: 0.08
Nodes (43): ADR-0024, ALL, asSet(), bop(), BROWSER_DIRS, browserKeysOf(), collectRefs(), componentRoles() (+35 more)

### Community 27 - "Knowledge-graph gate (audit:graf)"
Cohesion: 0.09
Nodes (39): graphPath, ignoreExists, ignorePath, manifestPath, outputDir, reporter, reportPath, status (+31 more)

### Community 28 - "L1 Bandit and PHPStan pinned install"
Cohesion: 0.10
Nodes (42): EkosistemSiap, Konteks, BerkasPin, Pengunduh, PIN_BAWAAN, PinPaketPython, PinPhar, sha256Bytes() (+34 more)

### Community 29 - "Affiliate account page script"
Cohesion: 0.08
Nodes (41): AfiliasiKomisiHalaman, Percakapan, PercakapanHalaman, UlasanAkun, buildWhatsappAccountMessage(), buildWhatsappUrl(), appendKomisiRows(), hideSubmitError() (+33 more)

### Community 30 - "Gates: Audit data pribadi"
Cohesion: 0.07
Nodes (38): entries, HERE, historyMode, hits, inScope, listing, problems, reporter (+30 more)

### Community 31 - "Site build-profile config"
Cohesion: 0.11
Nodes (30): isSiteProfile(), routePathPrefix(), SiteProfile, assertCleanBuildOutput(), buildWithPush(), INDONESIAN_MARKERS, scripts(), SHARED_REGIONS (+22 more)

### Community 32 - "Push enrolment and sign-out flow"
Cohesion: 0.10
Nodes (28): adalah401(), adalah404(), base64Url(), bersihkanLokalBilaPerlu(), cabutPerangkatLain(), HasilMatikan, HasilSesiBaru, infoDari() (+20 more)

### Community 33 - "Share-row (bagikan) tests"
Cohesion: 0.09
Nodes (32): followLinks, shareLinks, buildShareLinks(), FOLLOW_LABEL, FOLLOW_ORDER, FollowLink, FollowPlatform, resolveFollowLinks() (+24 more)

### Community 34 - "Blog & ad-placement fetch helpers"
Cohesion: 0.08
Nodes (30): AD_PLACEMENT_KEYS, AdPlacementKey, fetchActiveAdPlacements(), fetchAllInstitutions(), fetchAllTerms(), fetchLegacyRedirectRows(), getActiveAdPlacements(), getAllPosts() (+22 more)

### Community 35 - "Storefront customer push"
Cohesion: 0.10
Nodes (37): isCustomerPushEnabled(), DeskripsiTujuan, deteksiPlatform(), HasilMuat, iosMendukungPush(), isPushPurpose(), isRecord(), kunciSama() (+29 more)

### Community 36 - "Customer session & wishlist sync"
Cohesion: 0.13
Nodes (29): laporkanKegagalan(), pasangSinkronisasiWishlist(), sinkronkanWishlistSaatMasuk(), statusElement(), tulisKeAkunJikaMasuk(), loadWishlist(), removeFromWishlist(), saveWishlist() (+21 more)

### Community 37 - "Local CI: leg definitions and derived product"
Cohesion: 0.08
Nodes (30): ADR-0021, PKG, CONTEXT_DOCUMENTS, DOCUMENTS_NAMING_CONTEXTS, TEMPLATE_CONTEXTS, EXPECTED_CONTEXTS, orchestrate, pkg (+22 more)

### Community 38 - "Storefront: notification settings page"
Cohesion: 0.12
Nodes (37): tags, ambilPemberitahuan(), buatPortPemberitahuan(), buatPortPenanda(), buatPortPeramban(), DepsPush, pushDidukungPeramban(), buatDepsNyata() (+29 more)

### Community 39 - "Local CI: SAST rules and lock"
Cohesion: 0.11
Nodes (36): COMMIT, dirs, fixture(), put(), temp(), writeRules(), main(), parseArgs() (+28 more)

### Community 40 - "Tooling: Lib storefront consumer contract"
Cohesion: 0.08
Nodes (37): breaksFor(), bundle, clone(), currentSlice(), find(), frozen, ADR-0058, mutated() (+29 more)

### Community 41 - "Translation mirror checks and stamping"
Cohesion: 0.13
Nodes (29): DOCS_AWAITING_MIRROR, gitList(), listMirrors(), listSources(), ROOT, runChecks(), checkMirrorCoverage(), checkTranslationPair() (+21 more)

### Community 42 - "Seed-profile validation tests"
Cohesion: 0.10
Nodes (29): ALL_PROFILES, HAS_CONTOH_SEED, HAS_DEPRECATION_SHIM, NEUTRAL_PROFILES, SEED_ASSETS_ROOT, SEED_DATA_ROOT, canSpawn(), configFiles() (+21 more)

### Community 43 - "Order page script and refusals"
Cohesion: 0.11
Nodes (30): AkunPesananHalaman, ambilPesananAkunByKode(), loadFailureText(), WORDED, createPesananRenderer(), PesananRenderer, PesananRenderRefs, STATUS_LABELS (+22 more)

### Community 44 - "Storefront: Masuk"
Cohesion: 0.11
Nodes (32): mintaKode(), OtpChannel, buatKunciBaru(), buatPengelolaKunci(), galatKonflikKunci(), jawabanFinal(), KODE_KONFLIK_KUNCI, kunciValid() (+24 more)

### Community 45 - "Release images and translation stamp tooling"
Cohesion: 0.14
Nodes (31): ADR-0020, cosignSign(), cosignVerify(), ensureBuilder(), fail(), headIsExactlyTag(), log(), main() (+23 more)

### Community 46 - "Checkout region & courier lookups"
Cohesion: 0.10
Nodes (27): ConcurrencyLimiter, configuredProvinceCodes(), createConcurrencyLimiter(), DEFAULT_PROVINCE_CODES, districtsCache, getAllCheckoutRegencies(), getCheckoutDistricts(), getCheckoutProvinces() (+19 more)

### Community 47 - "Static page & portable text rendering"
Cohesion: 0.11
Nodes (33): toPostSummary(), ALLOWED_LINK_SCHEMES, annotationMap(), BLOCK_STYLES, blockText(), documentHasPlayableVideo(), escapeHtml(), extractPlayableVideoInfo() (+25 more)

### Community 48 - "Dev server routing & Daerah panel"
Cohesion: 0.13
Nodes (30): applyHeaders(), CACHE_ASSET, CACHE_PAGE, cacheControlFor(), createServer(), discoverCssPreloadPaths(), discoverShadowedHtmlPaths(), EMPTY_SET (+22 more)

### Community 49 - "Storefront: text catalog"
Cohesion: 0.11
Nodes (23): ADR-0064, locale, shellLang, tags, pushErrors, push, locale, shellLang (+15 more)

### Community 50 - "Local CI: process execution, L1 layer and baselines"
Cohesion: 0.14
Nodes (27): ADR-0060, valid, main(), today(), ADR-0060, AuditException, auditIgnoreArgs(), loadAuditIgnoreArgs() (+19 more)

### Community 51 - "Storefront: regions and partner institutions"
Cohesion: 0.11
Nodes (24): getAllInstitutions(), RawInstitution, buildMitraList(), getMitraBySlug(), getMitraList(), MitraSummary, toMitraSummary(), buildRegionIndex() (+16 more)

### Community 52 - "DNS manifest: CLI tests and fakes"
Cohesion: 0.10
Nodes (26): byHand(), cloudflareZone(), DESIRED, managed(), manifestText(), run(), runCloudflare(), seededZone() (+18 more)

### Community 53 - "Storefront: build locale and push stub"
Cohesion: 0.11
Nodes (22): SITE, CATALOG_ALIAS, localeAliases(), localeIntegration(), APPLICATION_SERVER_KEY, CONSENT_TEXT_VERSION, CONSENT_TEXT_VERSIONS, createPushStub() (+14 more)

### Community 54 - "Template init: CLI and colour"
Cohesion: 0.15
Nodes (23): ADR-0053, NOTE: this test file is NOT excluded from the copy any more. It used to, runTemplateInitTests(), applyPlan(), describeChecklist(), POST_INIT_CHECKLIST, applyColorDefaults(), BOOLEAN_FLAGS (+15 more)

### Community 55 - "Storefront server: legacy redirect rules"
Cohesion: 0.14
Nodes (25): canonicalRubrikSlug(), DAERAH_ENTRIES, DAERAH_NAMES, DAERAH_SLUG_BY_ALIAS, decodeSegment(), findNewsRowTargetById(), findVideoRowTargetById(), lastPathSegment() (+17 more)

### Community 56 - "E2E accessibility and responsive specs"
Cohesion: 0.09
Nodes (19): axePanel(), axeSerious(), describeViolations(), fab(), FAILING_IMPACT, openPanel(), panel(), PANEL_TAGS (+11 more)

### Community 57 - "Account address book"
Cohesion: 0.17
Nodes (25): Alamat, AlamatInput, applyRegionSelection(), fetchRegionJson(), fillRegionOptions(), loadKabupaten(), loadKecamatan(), loadProvinces() (+17 more)

### Community 58 - "Obsidian export tool tests"
Cohesion: 0.09
Nodes (15): ADR-0042, cleanup, run(), SCRIPT, cleanup, fixture(), run(), SCRIPT (+7 more)

### Community 59 - "Local CI: disposable worktrees and sweep"
Cohesion: 0.13
Nodes (23): gitRunOrThrow(), addWorktree(), fixtureRepo(), later(), registered(), sweep(), uid, DEFAULT_MAX_AGE_MS (+15 more)

### Community 60 - "Local CI: OpenGrep runner"
Cohesion: 0.14
Nodes (24): cachedState(), enc(), FAKE_COSIGN, fakeSignatureSpec(), ADR-0060, serveSignatureFile(), sha256Text(), ADR-0062 (+16 more)

### Community 61 - "Storefront: accessibility preferences panel"
Cohesion: 0.15
Nodes (21): A11Y_CHANGE_EVENT, A11Y_STORAGE_VERSION, applyPreferences(), AttributeTarget, clearAppliedPreferences(), OsPreferences, readStoredPreferences(), resolveEffectivePreferences() (+13 more)

### Community 62 - "Legacy seputarborneo importer"
Cohesion: 0.09
Nodes (25): ADR-0114, RFC-3986, BASE_URL, BuildResult, DAERAH_LEAF_LABELS, ExportOptions, LegacyImportRecordJson, Manifest (+17 more)

### Community 63 - "Release publishing and notes"
Cohesion: 0.21
Nodes (18): gitRunInherit(), buildEvidence(), validateEvidence(), computeLatestFlag(), deriveImageTags(), highestTag(), imageRepository(), isValidTag() (+10 more)

### Community 64 - "Gate: Bun-only scan and runtime entrypoints"
Cohesion: 0.10
Nodes (20): CMS_DOCKERFILE, CRON_TARGETS, CRONTAB, exists(), ADR-0002, PROFILES, read(), readJson() (+12 more)

### Community 65 - "Root tests: Fixture skema"
Cohesion: 0.13
Nodes (20): bundle, ADR-0058, today, validator, BUNDLE_PATH, COMPOSITION, createValidator(), errorProperty() (+12 more)

### Community 66 - "CMS API fetch client"
Cohesion: 0.12
Nodes (21): apiCall(), ApiResult, AwcmsApiError, Session, ChunkOutcome, chunkRedirects(), createRedirectImportPoster(), FileWideDuplicate (+13 more)

### Community 67 - "template:init rewrite plan"
Cohesion: 0.19
Nodes (20): requiredRewriteTargets(), extractHeroBlock(), IDENTITY_DESCRIPTION_BY_PROFILE, rewriteBunLock(), rewriteComposeYaml(), rewriteReadme(), rewriteRootEnvExample(), rewriteSecurity() (+12 more)

### Community 68 - "Customer session contract"
Cohesion: 0.16
Nodes (17): Akun, AKUN_EVENT_NAME, AKUN_STORAGE_KEY, isIsoDateString(), isSesiKedaluwarsa(), parseSesi(), SesiAkun, ADR-0007 (+9 more)

### Community 69 - "Stored customer session and its clients"
Cohesion: 0.19
Nodes (21): hapusSesi(), HasilKeluar, adaPenandaPush(), bersihkanSebelumSesiBaru(), keluarDenganPush(), keluarLokalDenganPush(), muatAlur(), hideSubmitError() (+13 more)

### Community 70 - "Single-flight form guard"
Cohesion: 0.12
Nodes (17): buatPenjagaDom(), buatPenjagaTunggal(), HasilJalan, KaitPenjaga, KeadaanPenjaga, OpsiJalan, OpsiPenjagaDom, OpsiPenjagaUntuk (+9 more)

### Community 71 - "DNS manifest: records and parsing"
Cohesion: 0.16
Nodes (17): RFC-3849, RFC-5737, zoneHasDrift(), isPlainObject(), MANIFEST_VERSION, ManifestResult, parseManifest(), qualifyName() (+9 more)

### Community 72 - "Tooling: Knowledge graph combine"
Cohesion: 0.13
Nodes (17): checkMergedResult(), checkMergeInputsCompatible(), validateGraphFile(), assertNotUnderSubtree(), isAbsoluteLike(), isUnderSubtree(), CMS_GRAPH, cmsResult (+9 more)

### Community 73 - "Compose jobs: secrets per job test"
Cohesion: 0.11
Nodes (22): blankedFrom(), DOCUMENTED, envFileWith(), everyName, expectedBlanks(), FULL_ENV_FILE, GLOBAL, grants (+14 more)

### Community 74 - "L1 dated OSV database snapshot"
Cohesion: 0.15
Nodes (16): periksaBasisDataOsv(), sementara, adalahZip(), ambilBasisData(), argValue(), bacaSnapshot(), ekosistemDariBerkas(), ekosistemDariDaftar() (+8 more)

### Community 75 - "First-party analytics beacon"
Cohesion: 0.16
Nodes (15): BuletinApiError, buletinErrorMessage(), BuletinFormRoot, confirmNewsletterSubscription(), Envelope, request(), showStatus(), subscribeToNewsletter() (+7 more)

### Community 76 - "Booking e2e helpers"
Cohesion: 0.13
Nodes (14): api(), browserPage(), confirmed(), day(), hold(), login(), open(), payDeposit() (+6 more)

### Community 77 - "Local CI: L1 security layer"
Cohesion: 0.20
Nodes (19): ADR-0062, adalahLockfile(), RunResult, describeL1Failure(), describeL1Success(), firstLine(), L1_DIR, L1Summary (+11 more)

### Community 78 - "DNS manifest: command line"
Cohesion: 0.16
Nodes (20): CliDeps, describeError(), parseArgs(), ParsedArgs, PlannedZone, ProviderContext, ProviderFactory, renderZonePlan() (+12 more)

### Community 79 - "Sitemap XML rendering"
Cohesion: 0.20
Nodes (17): chunkSitemapEntries(), collectSitemapEntries(), escapeXml(), getAllSitemapEntries(), registerSitemapSource(), renderSitemapIndexXml(), renderUrlsetXml(), resetSitemapEntriesCacheForTests() (+9 more)

### Community 80 - "E2E global setup"
Cohesion: 0.16
Nodes (16): api(), chooseAndEnable(), CORS(), enrolled(), enrolledOnAccount(), failRegistration(), installPushMock(), login() (+8 more)

### Community 81 - "Obsidian export tool"
Cohesion: 0.14
Nodes (16): ALLOWED_EXTENSIONS, basenameOf(), checkCuratedCollision(), classifyEntry(), extensionOf(), isAbsoluteLike(), KNOWN_HOUSEKEEPING_BASENAMES, resolveWithin() (+8 more)

### Community 82 - "DNS manifest: plan diff"
Cohesion: 0.21
Nodes (20): byRecord(), ConflictAction, CreateAction, DeleteAction, diffZone(), FieldChange, fieldChanges(), findConflict() (+12 more)

### Community 83 - "Ad popup widget"
Cohesion: 0.15
Nodes (14): BODY_OPEN_CLASS, CLOSE_LABEL, CTA_LABEL, DEFAULT_LABEL, DIALOG_ID, IklanPopupData, initIklanPopup(), isModifiedClick() (+6 more)

### Community 84 - "Scanner Signature Verification Tests"
Cohesion: 0.16
Nodes (16): HasilAnak, SpekCosignBundleChecksums, SpekSlsaProvenance, blob(), bundleSpek(), cosign, enc(), H() (+8 more)

### Community 85 - "Astro profile route injection"
Cohesion: 0.20
Nodes (16): BERANDA_ALIAS, berandaVariantPath(), collectInjectedRoutes(), ENDPOINT_EXTENSIONS, listPageFiles(), PAGE_EXTENSIONS, profil(), PROFIL_ROOT (+8 more)

### Community 86 - "Storefront: site config, feeds and sitemap sources"
Cohesion: 0.15
Nodes (14): SITEMAP_SOURCES, DEFAULT_IDENTITY, DefaultIdentity, siteConfig, siteUrl, mergeSiteIdentity(), parseSocialLinks(), KATALOG_SITEMAP_SOURCE_NAMES (+6 more)

### Community 87 - "Storefront: search listing client"
Cohesion: 0.19
Nodes (15): preferredScrollBehavior(), ScrollWindow, paginateProdukIndex(), ProdukIndexEntry, emptyState, grid, heading, paginationEl (+7 more)

### Community 88 - "Storefront tsconfig compiler options"
Cohesion: 0.11
Nodes (16): compilerOptions, baseUrl, paths, types, extends, @i18n/catalog, @profil/beranda, @profil/shop-account-script (+8 more)

### Community 89 - "E2E ports and global setup entry"
Cohesion: 0.16
Nodes (9): ADR-0021, api(), register(), Sesi, LOOKUPS, openOrderCancelledElsewhere(), reviewOrder(), PREVIEW_PORT (+1 more)

### Community 90 - "Read-aloud (dengar) player"
Cohesion: 0.20
Nodes (11): bacaSimpanan(), DILEWATI, initDengar(), KELAS_DIBACA, kumpulkanUnit(), pasangPemutar(), pecahKalimat(), suaraIndonesia() (+3 more)

### Community 91 - "Storefront: affiliate contract and capture"
Cohesion: 0.23
Nodes (14): AFILIASI_STORAGE_KEY, AFILIASI_TTL_MS, AfiliasiTertangkap, bacaKodeAfiliasi(), bacaStorage(), isAfiliasiKedaluwarsa(), isIsoDateString(), parseAfiliasi() (+6 more)

### Community 92 - "Changeset parsing and version numbers"
Cohesion: 0.27
Nodes (15): CHANGESET_IMPACTS, CHANGESET_TYPES, isChangesetFile(), parseChangeset(), validateChangeset(), atLeastAsSignificant(), BUMP_LEVELS, bumpVersion() (+7 more)

### Community 93 - "Release tool"
Cohesion: 0.11
Nodes (17): changesetBody(), apply, args, auditExit, body, changesetContent, commit, derivedLevel (+9 more)

### Community 94 - "Legacy importer tests"
Cohesion: 0.22
Nodes (15): buildPostRecord(), buildVideoRecord(), legacyNewsUrlCurrent(), legacyNewsUrlPre2000(), legacyVideoIdSlug(), legacyVideoUrl(), newPostSlug(), normalizeYoutubeVideoId() (+7 more)

### Community 95 - "Gate: Bun-only text scanner"
Cohesion: 0.22
Nodes (17): BUN_SUBCOMMANDS, BUN_VALUE_FLAGS, commandWords(), countOf(), fileExists(), IMAGE_TAG_LOOKS_LIKE_VERSION, JS_LITERAL, launcherIn() (+9 more)

### Community 96 - "L1 Scanner Exceptions"
Cohesion: 0.16
Nodes (17): argValue(), bacaPengecualian(), hariDariTanggal(), HasilGerbang, HasilValidasi, main(), nilaiGerbangOsv(), OsvJson (+9 more)

### Community 97 - "DNS manifest: Cloudflare provider"
Cohesion: 0.16
Nodes (9): planAll(), CLOUDFLARE_API_BASE, CloudflareEnvelope, CloudflareOptions, PROXIABLE_TYPES, recordBody(), DnsProvider, ProviderError (+1 more)

### Community 98 - "Storefront: product listing script"
Cohesion: 0.17
Nodes (16): ProductSort, ProdukIndexFilter, applyAndRender(), countEl, emptyState, form, grid, isProductSort() (+8 more)

### Community 99 - "Storefront: build canary"
Cohesion: 0.18
Nodes (14): allowListedPublicValues(), BUILD_INPUT_PREFIXES, CanaryFinding, listAllFiles(), phoneKey(), privateFixtureValues(), PublicValues, scanBuildOutput() (+6 more)

### Community 100 - "Storefront: newsletter forms test"
Cohesion: 0.12
Nodes (7): FakeButton, FakeForm, FakeInput, FakeStatus, Listener, pending, requests

### Community 101 - "Storefront tests: commerce isolation of berita and landing"
Cohesion: 0.18
Nodes (16): ALL_PINNED_EDGES, BUILD_TIME_GATED_EDGES, Closure, closureFor(), importSpecifiers(), injectedRoutes(), isShopOnly(), KNOWN_SHARED_CHROME_EDGES (+8 more)

### Community 102 - "Production compose tests"
Cohesion: 0.15
Nodes (12): ADR-0019, ADR-0067, ADR-0160, appTargets(), COMPOSE_PATH, dedicatedTargets(), doc, expectedService() (+4 more)

### Community 103 - "Release version mirrors"
Cohesion: 0.19
Nodes (14): applyMirrorPlan(), findMirrorMismatches(), loadMirrors(), locate(), MIRRORS_CONFIG_PATH, parseMirrorConfig(), planMirrors(), dirs (+6 more)

### Community 104 - "Gate: Bun-only deployment manifests test"
Cohesion: 0.12
Nodes (13): COMPOSE_FILES, DOCKERFILES, EXEMPT_DOCKERFILES, EXEMPT_IMAGE_SERVICES, isTestFixture(), MANIFESTS, ADR-0002, pkg (+5 more)

### Community 105 - "Storefront: analytics loader and CMS origin"
Cohesion: 0.21
Nodes (10): AwcmsOriginConfigError, requireAwcmsOrigin(), ADR-0007, AnalyticsBeaconPayload, buildAnalyticsPayload(), isTrackingOptedOut(), reportPageView(), sendAnalyticsBeacon() (+2 more)

### Community 106 - "Changelog sections and release notes"
Cohesion: 0.19
Nodes (10): ADR-0023, changelogSection(), findChangelogHeadings(), normalizeLineEndings(), normalizeRequestedVersion(), run(), SCRIPT, WORKFLOWS_DIR (+2 more)

### Community 107 - "Repo: Package"
Cohesion: 0.12
Nodes (15): description, engines, homepage, license, name, packageManager, private, repository (+7 more)

### Community 108 - "MySQL dump reader"
Cohesion: 0.18
Nodes (11): DumpRow, extractCreateTableColumns(), findMatchingParen(), findNextStatementStart(), Mode, readMysqlDumpRows(), SqlInsertTokenizer, tryParseValueTuple() (+3 more)

### Community 109 - "Workspace dev dependencies (root and storefront)"
Cohesion: 0.13
Nodes (15): ajv, devDependencies, @astrojs/check, @axe-core/playwright, @playwright/test, @types/bun, typescript, @astrojs/check (+7 more)

### Community 110 - "Profile build assertions and README screenshots"
Cohesion: 0.13
Nodes (11): dead, excludedHits, failures, profile, sitemapDead, sitemapLeaks, sitemapPaths, run (+3 more)

### Community 111 - "Personal-data audit configuration"
Cohesion: 0.13
Nodes (14): RFC-2606, RFC-6762, CATEGORIES, DATA_DIRECTORY_SEGMENTS, DATA_FILE_EXTENSIONS, FILE_SHARE_LINKS, MAX_SCAN_BYTES, NATIONAL_ID_PATTERN (+6 more)

### Community 112 - "BPS table row fixtures"
Cohesion: 0.20
Nodes (15): row(), buildRedirectEntry(), buildSiteProfileUpdateFromConfig(), collectPendingAssignments(), flag(), main(), runAssignInstitutions(), runExport() (+7 more)

### Community 113 - "PWA web manifest"
Cohesion: 0.23
Nodes (11): SITE_PROFILE, buildManifest(), ICON_PATHS, MANIFEST_ID, MANIFEST_SCOPE, MANIFEST_START_URL, ManifestInput, PROFILE_CATEGORIES (+3 more)

### Community 114 - "Storefront: stored accessibility preferences"
Cohesion: 0.18
Nodes (8): ATTRIBUTES, clearStoredPreferences(), DEFAULT_PREFERENCES, serializePreferences(), StorageLike, writeStoredPreferences(), ALL_ON, throwingStorage

### Community 115 - "Deploy scenario test harness"
Cohesion: 0.18
Nodes (13): baseEnv(), callIndexOf(), calls(), DEPLOY_DIR, DEPLOY_PRODUCTION, DEPLOY_REMOTE, GOOD_SHA, HEALTHCHECK (+5 more)

### Community 116 - "Storefront package.json manifest"
Cohesion: 0.15
Nodes (12): dependencies, astro, @astrojs/node, @awcms-one/kontrak, description, name, private, type (+4 more)

### Community 117 - "Early accessibility script test"
Cohesion: 0.19
Nodes (10): A11Y_STORAGE_KEY, A11yPreferences, isTextSize(), parsePreferences(), Attributes, fakeRoot(), runEarly(), SOURCE (+2 more)

### Community 118 - "Browser test build and server"
Cohesion: 0.24
Nodes (9): buildAndServe(), BuildAndServeOptions, BuiltSite, ADR-0007, globalSetup(), startServer(), STUB_READY_LINE, StubHandle (+1 more)

### Community 119 - "Lockfile consistency check"
Cohesion: 0.19
Nodes (11): stripTrailingCommas(), ALL_PACKAGES, DEPENDENCY_BLOCKS, findWorkspaces(), foundPaths, foundWorkspaces, lock, problems (+3 more)

### Community 120 - "Base tsconfig compiler options"
Cohesion: 0.15
Nodes (12): compilerOptions, isolatedModules, lib, module, noEmit, strict, target, extends (+4 more)

### Community 121 - "Deploy shell common library"
Cohesion: 0.22
Nodes (7): deploy_acquire_lock(), deploy_audit_append(), deploy_ensure_state_dir(), deploy_fail(), deploy_log(), deploy_write_current_release(), common.sh script

### Community 122 - "Document cleanup of template:init"
Cohesion: 0.26
Nodes (10): listMarkdownFiles(), planDocCitationCleanup(), SKIP_DIR_NAMES, SKIP_TOP_LEVEL, buildPlan(), isDir(), ALWAYS_REMOVE_DIRS, ALWAYS_REMOVE_FILES (+2 more)

### Community 123 - "Customer push device and status contract"
Cohesion: 0.18
Nodes (9): ADR-0049, dockerfile, DOCKERFILE_PATH, REPO_ROOT, code(), files, filesMatching(), ROOTS (+1 more)

### Community 124 - "OpenGrep report parsing"
Cohesion: 0.26
Nodes (11): Severity, SAST_RULE_ID_PREFIX, EngineError, fatalReason(), isInRulesDir(), normalizeRuleId(), OpengrepReport, OpengrepSummary (+3 more)

### Community 125 - "Storefront package scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:build-id, build:penyaji, check, dev, preview, screenshots:readme (+3 more)

### Community 126 - "Storefront: enrolling a device for push"
Cohesion: 0.27
Nodes (3): SiteLocale, aktifkanPerangkat(), PortPeramban

### Community 127 - "kontrak package manifest"
Cohesion: 0.18
Nodes (10): awcms, dependencies, awcms, description, exports, name, private, type (+2 more)

### Community 128 - "Secret redaction in logs"
Cohesion: 0.33
Nodes (6): redactLine(), redactText(), fakeBearerValue, fakeDsnPassword, fakeGithubToken, main()

### Community 129 - "Subtree-write guard tests"
Cohesion: 0.24
Nodes (9): buildFixture(), cleanup, COMBINE_SCRIPT, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runTool() (+1 more)

### Community 130 - "CSP media origins"
Cohesion: 0.33
Nodes (8): readCspOrigins(), buildCspOriginsArtifact(), collectOrigins(), CspOriginsArtifact, originOf(), ADR-0002, FIXTURE_DIRS, fixtureDir()

### Community 131 - "Gate scope of template:init"
Cohesion: 0.27
Nodes (5): ADR-0018, canSpawnBun(), run(), runFollowUpGates(), testScopeArgs()

### Community 132 - "Push configuration and enrolment guard"
Cohesion: 0.33
Nodes (6): adaPenanda(), jagaPenandaPush(), PUSH_WORKER_PATH, PUSH_WORKER_SCOPE, PUSH_MARKER_KEY, PUSH_NOTICE_KEY

### Community 133 - "Graph update tool and read-aloud build test"
Cohesion: 0.19
Nodes (7): ARTICLE_PAGE, canSpawnBun(), VIDEO_PAGE, COST_PATH, GRAPHIFY_ENV, ROOT, run()

### Community 134 - "Single-flight contract test"
Cohesion: 0.28
Nodes (7): BACA_SAJA, DIKECUALIKAN, LIBS, mutasiDalam(), mutatingExports(), SCRIPTS, stripKomentar()

### Community 135 - "Contact fallback and institution logo build tests"
Cohesion: 0.19
Nodes (6): canSpawnBun(), FIXTURE_PATH, SITE_TS_PATH, ARTICLE_WITH_LOGO, canSpawnBun(), MITRA_WITH_LOGO

### Community 136 - "Production job-runner script"
Cohesion: 0.36
Nodes (4): load_job_secret_file(), log(), refuse(), run-job-compose.sh script

### Community 137 - "Root dependency overrides"
Cohesion: 0.22
Nodes (9): overrides, @astrojs/compiler-rs, css-what, domutils, semver, sharp, shell-quote, smol-toml (+1 more)

### Community 138 - "Gate: changeset backlog"
Cohesion: 0.22
Nodes (5): dated, oldest, pending, reporter, todayIso

### Community 139 - "Obsidian export: vault content tests"
Cohesion: 0.31
Nodes (8): buildFixture(), cleanup, EXPORT_SCRIPT, fakeGraph(), fakeGraphifyBin(), REPO_ROOT, runExport(), write()

### Community 140 - "Google Analytics settings and CSP"
Cohesion: 0.39
Nodes (5): buildCsp(), CSP, sanitizeOrigins(), isValidGaMeasurementId(), readGaMeasurementId()

### Community 141 - "Push-only service worker click handling"
Cohesion: 0.39
Nodes (5): isRecord(), normalizePayload(), resolveTarget(), tagOf(), text()

### Community 142 - "No-prerender guard tests"
Cohesion: 0.29
Nodes (7): listAllPageFiles(), listSourceFiles(), PAGES_ROOT, PROFIL_ROOT, SRC_ROOT, TOKO_PAGES_ROOT, ADR-0007

### Community 143 - "Push service worker test"
Cohesion: 0.25
Nodes (5): FakeClient, Harness, Listener, Shown, SOURCE

### Community 144 - "Contract import-direction test"
Cohesion: 0.38
Nodes (4): join(), SCANNED_EXTENSIONS, SKIP, sourceFiles()

### Community 145 - "Gate: Bun-only Dockerfile stages"
Cohesion: 0.52
Nodes (7): activeLines(), argDefaults(), dockerfileStageViolations(), dockerInstructions(), dockerStageChain(), expand(), pinViolations()

### Community 146 - "Booking build smoke test"
Cohesion: 0.33
Nodes (3): canSpawnBun(), PAGE_SOURCES, PAGES

### Community 147 - "Gate: Bun-only compose services"
Cohesion: 0.40
Nodes (6): token(), composeViolations(), isPinnedTag(), JS_FILE, jsLaunchViolations(), launchWords()

### Community 148 - "Social meta build smoke test"
Cohesion: 0.47
Nodes (4): canSpawnBun(), headOf(), relLinks(), socialMeta()

### Community 149 - "Stale-phrase prose check"
Cohesion: 0.33
Nodes (5): ADR-0016, EN, ID, STALE_EN_PHRASES, STALE_ID_PHRASES

### Community 150 - "packages/config manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 151 - "packages/gerbang manifest"
Cohesion: 0.33
Nodes (5): description, name, private, type, version

### Community 154 - "Promo popup script"
Cohesion: 0.60
Nodes (4): dialog, markShown(), shouldShow(), storageKey()

### Community 156 - "Kontrak tsconfig compiler options"
Cohesion: 0.40
Nodes (4): compilerOptions, jsx, jsxImportSource, moduleResolution

### Community 157 - "Bun runtime smoke script test"
Cohesion: 0.40
Nodes (4): GOOD, REPO_ROOT, SCRIPT, smoke()

### Community 159 - "Storefront build id writer"
Cohesion: 0.50
Nodes (3): buildId, OUT_PATH, resolveBuildId()

### Community 163 - "Bun runtime image smoke"
Cohesion: 0.83
Nodes (3): fail(), smoke-bun-runtime.sh script, usage()

## Knowledge Gaps
- **1151 isolated node(s):** `Envelope`, `EnvSource`, `name`, `type`, `version` (+1146 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `bun` connect `Storefront build-id and stub lifecycle` to `Subtree-write guard tests`, `Dependency freshness report tooling`, `Gate scope of template:init`, `Graph update tool and read-aloud build test`, `Contact fallback and institution logo build tests`, `Gate: document audit`, `L1 runner: ecosystem detection, linters and gate`, `Obsidian export: vault content tests`, `Booking build smoke test`, `Social meta build smoke test`, `Local CI: step execution and leg runners`, `Local CI: orchestration, fork and commit statuses`, `L1 tool installer and signature verification`, `Sidebar build smoke test`, `L1 Bandit and PHPStan pinned install`, `Bun runtime smoke script test`, `Gates: Audit data pribadi`, `Site build-profile config`, `Storefront build id writer`, `Translation mirror checks and stamping`, `Seed-profile validation tests`, `Release images and translation stamp tooling`, `Local CI: process execution, L1 layer and baselines`, `Storefront: build locale and push stub`, `Obsidian export tool tests`, `Local CI: disposable worktrees and sweep`, `Local CI: OpenGrep runner`, `Release publishing and notes`, `Storefront tests: commerce isolation of berita and landing`, `Release version mirrors`, `Changelog sections and release notes`, `Repo: Package`, `MySQL dump reader`, `BPS table row fixtures`, `Deploy scenario test harness`, `Browser test build and server`?**
  _High betweenness centrality (0.303) - this node is a cross-community bridge._
- **Why does `enrollmentOf()` connect `Storefront: build locale and push stub` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Why does `engines` connect `Repo: Package` to `Storefront build-id and stub lifecycle`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **What connects `Envelope`, `EnvSource`, `name` to the rest of the system?**
  _1151 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Storefront: article view, dates and archive` be split into smaller, more focused modules?**
  _Cohesion score 0.03461045435123202 - nodes in this community are weakly interconnected._
- **Should `Dependency freshness report tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.060784313725490195 - nodes in this community are weakly interconnected._
- **Should `Commerce catalog wire types` be split into smaller, more focused modules?**
  _Cohesion score 0.04760505436379665 - nodes in this community are weakly interconnected._