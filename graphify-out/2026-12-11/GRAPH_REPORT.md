# Graph Report - vakolat  (2026-12-11)

## Corpus Check
- 219 files · ~238,049 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: .scss 18, (none) 6, .bin 3)

## Summary
- 2479 nodes · 3867 edges · 144 communities (121 shown, 23 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ee076daa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.js
- azo-bolganlar.vue
- tv.vue
- tashriflar.vue
- Enhanced Test Suite - What Was Added
- diss_edit.vue
- payment_balances.vue
- onlayn-royxatdan-otganlar.vue
- WebcamCapture.vue
- logo.test.js
- InputDoc.vue
- payment_service_provision.vue
- diss_add.vue
- payment_statistics.vue
- Test Suite Summary
- dependencies
- ticket_add.vue
- initManualCropWithFace
- ip-access.vue
- tickets.vue
- Crud.vue
- collect-data.vue
- huquqlar.vue
- auth.routes.js
- TableDoc.vue
- AuthService
- diss.vue
- OverlayDoc.vue
- ip-access-statistics.vue
- jadval.vue
- devDependencies
- vue
- diss_soha.vue
- vakil_edit.vue
- update-graph.js
- rate.vue
- members.routes.js
- diss_statistics.vue
- plausible-debug.vue
- vakil_logs.vue
- 3) Concrete implementation guidance
- PlausibleService
- add.vue
- diss_akademik_daraja.vue
- diss_languages.vue
- library-locations.vue
- MemberList.vue
- payment_history.vue
- vakillar.vue
- Test Coverage
- staff_positions.vue
- vakil_add.vue
- createTicketsRoutes
- Login.vue
- MenuDoc.vue
- staff_departments.vue
- AppConfigurator.vue
- payment_services.vue
- member_companies.vue
- mocks.js
- primevue
- AppMenu.vue
- MemberForm.vue
- auth.middleware.js
- member-categories.defaults.js
- migrate-pullik.js
- dotenv
- buildMemberPayload
- ChartDoc.vue
- payment_departments.vue
- qidiruv_statistika.vue
- member_categories.vue
- Changelog
- .prettierrc.json
- import-oquv-zallari-staff.js
- SessionTimer.vue
- AppTopbar.vue
- ListDoc.vue
- recoverFromSleep
- playNextVideo
- MessagesDoc.vue
- diss_categories.vue
- payment_hall_statistics.vue
- MemberIdCard.vue
- stopDrag
- AppMenuItem.vue
- MediaDoc.vue
- memberCategories.js
- scripts
- uznel.service.js
- Dashboard.vue
- allowBuilds
- main.js
- buildVideoUrl
- vite.config.mjs
- pico
- debug-pullik-user.js
- memberCategories.js
- detectFace
- startFaceDetection
- itemCost
- phoneNumber.js
- parseIdMrz.js
- loadProvisions
- debug-pullik-service-pricing-source.js
- jsconfig.json
- fetchMembers
- debug-pullik-keys.js
- uznelCompanies.js
- formatCountdown
- primevue
- VisitUserDialog.vue
- ApiService
- loadStatistics
- vercel.json
- readme.md
- addItem
- sampleLiveAdjustments
- AppLayout.vue
- calculateTickerDuration
- tailwindcss-primeui
- experts.routes.js
- addrRegion
- picoFaceDetect.js
- seed-permissions.js
- router/index.js
- toCategoryOptions
- mongoose
- TreeDoc.vue
- paymentLabels.js
- FileDoc.vue
- ButtonDoc.vue
- import-payment-services-2026.js
- MiscDoc.vue
- jsdom-global
- http-proxy-middleware
- mongo-sanitize@^1.1.0

## God Nodes (most connected - your core abstractions)
1. `vue` - 75 edges
2. `primevue` - 54 edges
3. `router` - 41 edges
4. `mongoose` - 34 edges
5. `ApiService` - 34 edges
6. `apiFetch()` - 31 edges
7. `vue-router` - 29 edges
8. `express` - 28 edges
9. `verifyToken()` - 27 edges
10. `AuthService` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Project snapshot (technical memory)` --references--> `apiFetch()`  [INFERRED]
  snapshot.md → src/utils/api.js
- `Project snapshot (technical memory)` --references--> `checkAnyPermissions()`  [INFERRED]
  snapshot.md → src/middleware/auth.middleware.js
- `Project snapshot (technical memory)` --references--> `verifyToken()`  [INFERRED]
  snapshot.md → src/middleware/auth.middleware.js
- `backfillIdNum()` --calls--> `userNoSortKey()`  [EXTRACTED]
  routes/members.routes.js → src/utils/memberSearchFilter.js
- `backfillPositionNames()` --calls--> `positionName()`  [EXTRACTED]
  routes/members.routes.js → src/data/member-categories.defaults.js

## Import Cycles
- None detected.

## Communities (144 total, 23 thin omitted)

### Community 0 - "server.js"
Cohesion: 0.03
Nodes (56): express, mongoose, adminRoutes, app, APP_ENV_ALIASES, appEnvRaw, auditRoutes, authRoutes (+48 more)

### Community 1 - "azo-bolganlar.vue"
Cohesion: 0.05
Nodes (29): activeTab, canRecordNext, canRecordPrev, cardPreviewOpen, categories, currentPage, exporting, imageSource (+21 more)

### Community 2 - "tv.vue"
Cohesion: 0.04
Nodes (34): currentTickerIndex, currentTickerText, currentVideoIndex, currentVideoUrl, events, eventsLoading, hasMinimalEvents, isManuallyPaused (+26 more)

### Community 3 - "tashriflar.vue"
Cohesion: 0.05
Nodes (48): api, apiInterceptor, autoRefreshEnabled, autoRefreshInterval, clearFilters(), currentPage, dateRangeFilter, dateRangeStats (+40 more)

### Community 4 - "Enhanced Test Suite - What Was Added"
Cohesion: 0.05
Nodes (41): 1. Test Organization, 2. Test Quality, 3. Code Reusability, 4. Documentation, 5. Security, 6. Integration, After, After (Comprehensive Test) (+33 more)

### Community 5 - "diss_edit.vue"
Cohesion: 0.05
Nodes (36): additional, annotation, approved_date, ashyo, author, categories, category_id, code (+28 more)

### Community 6 - "payment_balances.vue"
Cohesion: 0.06
Nodes (33): amount, canProvideService, canQuickSearch, canSpend, canTopup, canViewOverview, canViewUserTransactions, comment (+25 more)

### Community 7 - "onlayn-royxatdan-otganlar.vue"
Cohesion: 0.07
Nodes (29): activeTab, applySearch(), buildSearchBody(), cardPreviewOpen, categories, currentPage, exportExcel(), exporting (+21 more)

### Community 8 - "WebcamCapture.vue"
Cohesion: 0.04
Nodes (50): autoCapture, autoColorCorrection, autoCountdownDisabled, autoDetectFace, brightnessAdj, cameraReady, cameras, canvasElement (+42 more)

### Community 10 - "InputDoc.vue"
Cohesion: 0.07
Nodes (26): CountryService, autoFilteredValue, autoValue, calendarValue, checkboxValue, colorValue, dropdownValue, dropdownValues (+18 more)

### Community 11 - "payment_service_provision.vue"
Cohesion: 0.06
Nodes (27): account, canCancel, cancellingId, currentBalance, customPricedServiceOption, departments, form, hasEnoughBalance (+19 more)

### Community 12 - "diss_add.vue"
Cohesion: 0.06
Nodes (31): additional, annotation, approved_date, ashyo, author, categories, category_id, code (+23 more)

### Community 13 - "payment_statistics.vue"
Cohesion: 0.06
Nodes (32): activePeriodLabel, activePresetLabel, activeSectionIndex, currentSpendingMonth, currentTopupMonth, customRange, dayDetailsLoading, detailSortField (+24 more)

### Community 14 - "Test Suite Summary"
Cohesion: 0.07
Nodes (29): Adding New Tests, API Operations, Authentication & Authorization, Business Logic, Business Logic Tests (42 tests), Configuration Files, Core Functionality Tests (95 tests), Data Models (+21 more)

### Community 15 - "dependencies"
Cohesion: 0.06
Nodes (35): dependencies, chart.js@3.3.2, cheerio@^1.1.0, concurrently@^9.0.1, cors@^2.8.5, docx@^8.5.0, exceljs@^4.4.0, express@^4.21.0 (+27 more)

### Community 16 - "ticket_add.vue"
Cohesion: 0.09
Nodes (23): applyParsedId(), checkExistingUser(), consumeScanBuffer(), createTicket(), errors, existingUser, form, formatDate() (+15 more)

### Community 17 - "initManualCropWithFace"
Cohesion: 0.40
Nodes (5): detectFaceOnDataUrl(), initManualCrop(), initManualCropWithFace(), loadImageFromDataUrl(), placeCropFromNaturalBox()

### Community 18 - "ip-access.vue"
Cohesion: 0.08
Nodes (25): closeDialog(), currentIP, currentPage, dialogVisible, error, errors, fetchIPs(), first (+17 more)

### Community 19 - "tickets.vue"
Cohesion: 0.10
Nodes (24): applyFilters(), calendarDayKey(), canCreate, clearDateFilter(), clearSearch(), currentPage, filterDate, first (+16 more)

### Community 20 - "Crud.vue"
Cohesion: 0.09
Nodes (14): createId(), deleteProductDialog, deleteProductsDialog, dt, filters, findIndexById(), product, productDialog (+6 more)

### Community 21 - "collect-data.vue"
Cohesion: 0.09
Nodes (17): cacheData, collectAllData(), collectOptions, currentYear, fetchResults, forceRefresh, isFetching, isLoading (+9 more)

### Community 22 - "huquqlar.vue"
Cohesion: 0.11
Nodes (20): activePermissions, confirm, confirmDeleteGroup(), confirmDeletePermission(), currentGroup, currentPermission, loadingGroups, loadingPermissions (+12 more)

### Community 23 - "auth.routes.js"
Cohesion: 0.09
Nodes (21): bcrypt@^6.0.0, bcrypt, jsonwebtoken, Auth, bcrypt, express, jwt, mongoose (+13 more)

### Community 24 - "TableDoc.vue"
Cohesion: 0.09
Nodes (11): CustomerService, balanceFrozen, customers1, customers2, customers3, expandedRows, filters1, loading1 (+3 more)

### Community 26 - "diss.vue"
Cohesion: 0.10
Nodes (19): authHeaders(), canAdd, canDelete, canDownload, canEdit, canView, currentPage, documents (+11 more)

### Community 27 - "OverlayDoc.vue"
Cohesion: 0.09
Nodes (14): confirmPopup, display, displayConfirmation, op, op2, popup, products, selectedProduct (+6 more)

### Community 28 - "ip-access-statistics.vue"
Cohesion: 0.08
Nodes (34): activePeriodLabel, applyCustomRange(), canExportExcel, clearCustomer(), currentRangeParams(), customRange, downloadBlobFile(), exportButtonLabel (+26 more)

### Community 29 - "jadval.vue"
Cohesion: 0.10
Nodes (13): currentYear, debugInfo, error, fetchResults(), isLoading, isSuperAdmin, months, results (+5 more)

### Community 30 - "devDependencies"
Cohesion: 0.08
Nodes (34): author, description, devDependencies, autoprefixer@^10.4.19, eslint@^8.57.0, eslint-plugin-vue@^9.23.0, jsdom@^24.1.3, mocha@^10.8.2 (+26 more)

### Community 31 - "vue"
Cohesion: 0.17
Nodes (8): vue, dropdownItem, dropdownItems, cardMenu, items, menuRef, events, horizontalEvents

### Community 32 - "diss_soha.vue"
Cohesion: 0.12
Nodes (16): closeDialog(), confirm, confirmDelete(), dialogVisible, editingId, error, fetchFields(), fields (+8 more)

### Community 33 - "vakil_edit.vue"
Cohesion: 0.10
Nodes (17): confirmPassword, firstname, isActive, lastname, legacyPositionHint, loading, nickname, password (+9 more)

### Community 34 - "update-graph.js"
Cohesion: 0.09
Nodes (21): drainStdin(), finish(), fs, main(), os, path, readJson(), express (+13 more)

### Community 35 - "rate.vue"
Cohesion: 0.17
Nodes (7): assigningWebsites, assignments, error, isLoading, maxExpertsReached, router, toast

### Community 36 - "members.routes.js"
Cohesion: 0.12
Nodes (28): backfillIdNum(), backfillPositionNames(), memberCategories(), storedPosition(), applyCreateDefaults(), createOnlineRegistrant(), formatUserNo(), generateNextUserNo() (+20 more)

### Community 37 - "diss_statistics.vue"
Cohesion: 0.15
Nodes (17): activePeriodLabel, applyCustomRange(), customRange, formatDateDisplay(), formatDateToYmd(), getPresetRange(), isPeriodOptionDisabled(), loading (+9 more)

### Community 38 - "plausible-debug.vue"
Cohesion: 0.11
Nodes (15): cacheData, currentYear, fetchPlausibleData(), fetchResults, forceRefresh, isFetching, isLoading, isSuperAdmin (+7 more)

### Community 39 - "vakil_logs.vue"
Cohesion: 0.12
Nodes (16): dissertationUsers, loadingLogs, loadingStats, loadLogs(), logs, onPage(), page, paymentUsers (+8 more)

### Community 40 - "3) Concrete implementation guidance"
Cohesion: 0.11
Nodes (17): 1) Existing system behavior you must preserve, 2) New feature requirements (Payme side), 3) Concrete implementation guidance, 4) Non-functional requirements, 5) Acceptance criteria checklist, 6) Notes for implementer, A. Backend endpoint for Payme top-up, B. Validation and normalization (+9 more)

### Community 41 - "PlausibleService"
Cohesion: 0.06
Nodes (23): axios@^1.7.7, chai@^4.5.0, axios, chai, cheerio, agent, axios, express (+15 more)

### Community 42 - "add.vue"
Cohesion: 0.11
Nodes (13): clock, contractDate, contractStart, dropdownValue, dropdownValues, dropdownValues2, dropdownValues3, passportExpireDate (+5 more)

### Community 43 - "diss_akademik_daraja.vue"
Cohesion: 0.13
Nodes (15): closeDialog(), confirm, confirmDelete(), dialogVisible, editingId, error, fetchLevels(), formData (+7 more)

### Community 44 - "diss_languages.vue"
Cohesion: 0.09
Nodes (24): apiFetch(), loadAcademicDegrees(), loadCategories(), loadLanguages(), loadSohaFields(), saveData(), loadLanguages(), loadLevels() (+16 more)

### Community 45 - "library-locations.vue"
Cohesion: 0.14
Nodes (16): availableOrganizations, currentLocation, deleteLocation(), isEditing, isLoading, isSuperAdmin, loadAvailableOrganizations(), loadLocations() (+8 more)

### Community 46 - "MemberList.vue"
Cohesion: 0.06
Nodes (35): activeFilters, allColumns, applySearchNow(), canManageMembers, cellExportValue(), clearSearch(), columnFilterState, columnsPopover (+27 more)

### Community 47 - "payment_history.vue"
Cohesion: 0.18
Nodes (8): filters, loading, loadTransactions(), onPage(), page, toast, total, transactions

### Community 48 - "vakillar.vue"
Cohesion: 0.11
Nodes (15): departmentFilterOptions, error, fetchData(), filteredProducts, isLoading, isSuperAdmin, matchesStaffSearch(), normalizeStaffSearch() (+7 more)

### Community 49 - "Test Coverage"
Cohesion: 0.12
Nodes (16): Best Practices Demonstrated, Helpers (Test Utilities), Integration, Middleware, Models, Notes, Running Tests, Security (+8 more)

### Community 50 - "staff_positions.vue"
Cohesion: 0.15
Nodes (16): sortablejs@^1.15.7, sortablejs, activeCount, addNew(), deleteRow(), destroySortable(), initSortable(), listRef (+8 more)

### Community 51 - "vakil_add.vue"
Cohesion: 0.12
Nodes (14): confirmPassword, firstname, isActive, lastname, nickname, password, permissionGroupCatalog, router (+6 more)

### Community 52 - "createTicketsRoutes"
Cohesion: 0.14
Nodes (11): qrcode@^1.5.4, qrcode, express, QRCode, router, createTicketsRoutes(), getNextDailyOrderNumber(), getTodayNormalized() (+3 more)

### Community 53 - "Login.vue"
Cohesion: 0.20
Nodes (8): checked, email, feedback, feedbackError, password, router, showPassword, submitting

### Community 54 - "MenuDoc.vue"
Cohesion: 0.14
Nodes (11): breadcrumbHome, breadcrumbItems, contextMenu, contextMenuItems, megamenuItems, menu, menuitems, nestedMenuitems (+3 more)

### Community 55 - "staff_departments.vue"
Cohesion: 0.20
Nodes (14): activeCount, addNew(), confirm, deleteRow(), isDefaultUnassignedDept(), loadCatalog(), loading, newDeptName (+6 more)

### Community 56 - "AppConfigurator.vue"
Cohesion: 0.18
Nodes (12): applyTheme(), getPresetExt(), { layoutConfig, setPrimary, setSurface, setPreset, isDarkTheme, setMenuMode }, menuMode, menuModeOptions, onPresetChange(), preset, presetOptions (+4 more)

### Community 57 - "payment_services.vue"
Cohesion: 0.16
Nodes (9): form, loading, loadServices(), removeItem(), save(), services, showDialog, toast (+1 more)

### Community 58 - "member_companies.vue"
Cohesion: 0.19
Nodes (13): activeCount, addNew(), companies, deleteRow(), filteredCompanies, loadCatalog(), loading, newCode (+5 more)

### Community 60 - "primevue"
Cohesion: 0.23
Nodes (8): props, clampPageSize(), DEFAULT_PAGE_SIZE, loadPageSize(), pageSize, ROWS_PER_PAGE_OPTIONS, options, toast

### Community 61 - "AppMenu.vue"
Cohesion: 0.19
Nodes (11): filteredModel, findActiveMenuItemKeyForPath(), hasAccess(), logoutSection, menuItems, model, route, routeMatchesMenuPath() (+3 more)

### Community 62 - "MemberForm.vue"
Cohesion: 0.04
Nodes (50): activeDialCode, addrs, birthday, canManageMembers, canOpenCardPreview, canShowPrintButton, canStartNewMember, catalogCompanies (+42 more)

### Community 63 - "auth.middleware.js"
Cohesion: 0.09
Nodes (30): express, express, router, express, router, express, router, express (+22 more)

### Community 64 - "member-categories.defaults.js"
Cohesion: 0.18
Nodes (15): express, mongoose, ensureMemberCategoriesSeed(), asCategoryCode(), buildPositionCodeMap(), categoryRows(), DEFAULT_MEMBER_CATEGORIES, expandPositionValues() (+7 more)

### Community 65 - "migrate-pullik.js"
Cohesion: 0.24
Nodes (11): BATCH_SIZE, classifyMovementDirection(), CURSOR_BATCH_SIZE, getFirst(), mongoose, normalizeReaderId(), RESET_MIGRATION, run() (+3 more)

### Community 66 - "dotenv"
Cohesion: 0.15
Nodes (6): dotenv@^16.4.7, dotenv, mongoose, mongoose, mongoose, mongoose

### Community 67 - "buildMemberPayload"
Cohesion: 0.18
Nodes (14): buildMemberPayload(), closeCardPreview(), emit, formHasFilledData(), onCloseDialog(), onDeleteImage(), onSaveMember(), pad2() (+6 more)

### Community 68 - "ChartDoc.vue"
Cohesion: 0.15
Nodes (11): barData, barOptions, { getPrimary, getSurface, isDarkTheme }, lineData, lineOptions, pieData, pieOptions, polarData (+3 more)

### Community 69 - "payment_departments.vue"
Cohesion: 0.22
Nodes (8): departmentForm, departments, loadDepartments(), loadingDepartments, removeDepartment(), saveDepartment(), showDepartmentDialog, toast

### Community 70 - "qidiruv_statistika.vue"
Cohesion: 0.07
Nodes (32): activePeriodLabel, activePresetLabel, activeRows, activeStat, ageGroup, ageGroups, ageNote, applyCustomRange() (+24 more)

### Community 71 - "member_categories.vue"
Cohesion: 0.21
Nodes (12): activeCount, addNew(), categories, deleteRow(), loadCatalog(), loading, newCode, newKafedra (+4 more)

### Community 72 - "Changelog"
Cohesion: 0.22
Nodes (8): 3.10.0 (2024-03-11), 3.6.0 (2023-04-12), 3.7.0 (2023-05-06), 3.8.0 (2023-07-24), 3.9.0 (2023-11-01), 4.0.0 (2024-07-29), 4.1.0 (2024-07-29), Changelog

### Community 73 - ".prettierrc.json"
Cohesion: 0.22
Nodes (8): bracketSameLine, printWidth, semi, singleQuote, tabWidth, trailingComma, useTabs, vueIndentScriptAndStyle

### Community 74 - "import-oquv-zallari-staff.js"
Cohesion: 0.33
Nodes (8): bcrypt, cleanName(), mongoose, normalizeForMatch(), run(), sanitizeLoginPart(), splitFullName(), staffRows

### Community 75 - "SessionTimer.vue"
Cohesion: 0.20
Nodes (10): vue-router@^4.4.0, vue-router, calculateTimeLeft(), checkInterval, checkSession(), formatTimeLeft, isAuthenticated, router (+2 more)

### Community 76 - "AppTopbar.vue"
Cohesion: 0.15
Nodes (9): currentUser, displayFullName, displayPosition, isImpersonating, { onMenuToggle, toggleDarkMode, isDarkTheme }, originalUser, router, userInitials (+1 more)

### Community 77 - "ListDoc.vue"
Cohesion: 0.25
Nodes (6): ProductService, layout, options, orderlistProducts, picklistProducts, products

### Community 78 - "recoverFromSleep"
Cohesion: 0.22
Nodes (13): checkVideoHealth(), detectSystemSleep(), fetchStats(), fetchTickerTexts(), fetchVideoList(), handleVisibilityChange(), handleWindowFocus(), onVideoEnded() (+5 more)

### Community 79 - "playNextVideo"
Cohesion: 0.33
Nodes (6): nextVideo(), onMouseMove(), previousVideo(), showControlsTemporarily(), toggleMute(), togglePlayPause()

### Community 80 - "MessagesDoc.vue"
Cohesion: 0.22
Nodes (4): email, message, toast, username

### Community 81 - "diss_categories.vue"
Cohesion: 0.10
Nodes (23): categories, categoryLabel(), closeDialog(), closeMoveDialog(), confirm, confirmDelete(), dialogVisible, editingId (+15 more)

### Community 82 - "payment_hall_statistics.vue"
Cohesion: 0.18
Nodes (14): customRange, formatDisplay(), formatYmd(), loading, loadReport(), onCustomRange(), pad2(), periodLabel (+6 more)

### Community 83 - "MemberIdCard.vue"
Cohesion: 0.17
Nodes (19): onPrintCard(), barcodeSrc, barcodeValue, expiryDisplay, kafedraDisplay, names, normalizedPhoto, positionDisplay (+11 more)

### Community 84 - "stopDrag"
Cohesion: 1.00
Nodes (3): onDrag(), startDrag(), stopDrag()

### Community 85 - "AppMenuItem.vue"
Cohesion: 0.17
Nodes (10): isActiveMenu, itemKey, { layoutState, setActiveMenuItem, onMenuToggle }, props, route, routeInItem(), sectionHasActiveChild, symbol (+2 more)

### Community 86 - "MediaDoc.vue"
Cohesion: 0.29
Nodes (5): PhotoService, carouselResponsiveOptions, galleriaResponsiveOptions, images, products

### Community 87 - "memberCategories.js"
Cohesion: 0.25
Nodes (13): buildArgs(), buildPhotoUrl(), buildUznelCardPayload(), DEFAULT_LAYOUT, deriveUznelFnBase(), encodeUznelCardDataset(), formatExpiry(), LAYOUT_ARG_KEYS (+5 more)

### Community 88 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, graph, migrate:pullik, start, test

### Community 89 - "uznel.service.js"
Cohesion: 0.10
Nodes (49): crypto, express, router, addYearsYyyymmdd(), assertUznelOk(), axios, buildCardIssueXml(), buildDupChkXml() (+41 more)

### Community 90 - "Dashboard.vue"
Cohesion: 0.18
Nodes (10): fetchTvStats(), liveClock, liveDate, loading, metrics, now, skeletonTones, stats (+2 more)

### Community 91 - "allowBuilds"
Cohesion: 0.33
Nodes (5): allowBuilds, bcrypt, esbuild, @parcel/watcher, packages

### Community 92 - "main.js"
Cohesion: 0.17
Nodes (8): @primeuix/styled@^0.7.4, @primevue/themes@^4.0.0, @primeuix/styled, @primevue/themes, vakolatPreset, vakolatPrimary, app, AuraSoftDark

### Community 93 - "buildVideoUrl"
Cohesion: 0.40
Nodes (6): buildVideoUrl(), encodeVideoFilename(), getNextKlipVideo(), getNextVideo(), initializePlaylists(), shuffleArray()

### Community 94 - "vite.config.mjs"
Cohesion: 0.18
Nodes (8): @primevue/auto-import-resolver@^4.0.1, unplugin-vue-components@^0.27.3, vite@^6.2.0, @vitejs/plugin-vue@^5.0.5, @primevue/auto-import-resolver, unplugin-vue-components, vite, @vitejs/plugin-vue

### Community 96 - "debug-pullik-user.js"
Cohesion: 0.60
Nodes (4): getFirst(), mongoose, normalizeReaderId(), run()

### Community 97 - "memberCategories.js"
Cohesion: 0.24
Nodes (10): onToifaChange(), savedCard, classCodeToKafedra(), FALLBACK, KAFEDRA_OPTIONS, LEGACY_NAME_TO_CODE, normalizeKafedra(), normalizeMemberCategoryValue() (+2 more)

### Community 98 - "detectFace"
Cohesion: 0.24
Nodes (11): applyDetectedFace(), captureFrameForSelection(), capturePhoto(), capturePhotoWithBestFrame(), capturePhotoWithFace(), detectFace(), grabVideoFrame(), onAutoCaptureToggle() (+3 more)

### Community 99 - "startFaceDetection"
Cohesion: 0.22
Nodes (11): cleanup(), loadFaceDetectionModels(), onAutoDetectToggle(), onResize(), retakePhoto(), startFaceDetection(), startResize(), stopFaceDetection() (+3 more)

### Community 100 - "itemCost"
Cohesion: 0.33
Nodes (6): isCustomService(), itemCost(), serviceById(), serviceOptionLabel(), submitProvision(), totalCost

### Community 101 - "phoneNumber.js"
Cohesion: 0.13
Nodes (21): capPhoneLocal(), displayDialCode(), formSignature, isCustomDialCode, onCustomPhoneCodeInput(), onPhoneLocalInput(), phoneLocalDisplay, CODES_BY_LENGTH (+13 more)

### Community 102 - "parseIdMrz.js"
Cohesion: 0.19
Nodes (20): applyParsedId(), consumeScanBuffer(), ensureNationalityOption(), onPinflInput(), onScanKeydown(), onScanPaste(), takeScanSnapshot(), compactMrz() (+12 more)

### Community 103 - "loadProvisions"
Cohesion: 0.50
Nodes (5): cancelProvision(), loadProvisions(), loadUser(), normalizeUserNoInput(), searchUser()

### Community 104 - "debug-pullik-service-pricing-source.js"
Cohesion: 0.67
Nodes (3): inspectCollection(), mongoose, run()

### Community 105 - "jsconfig.json"
Cohesion: 0.50
Nodes (3): compilerOptions, paths, exclude

### Community 106 - "fetchMembers"
Cohesion: 0.20
Nodes (10): applySearch(), buildSearchBody(), exportExcel(), fetchMembers(), fetchUserVisits(), memberIsUznelSynced(), onUpdateCurrentPage(), openMemberDialog() (+2 more)

### Community 108 - "uznelCompanies.js"
Cohesion: 0.33
Nodes (5): companyOptions, DEFAULT_UZNEL_CMPNY_CODE, ensureUznelCompanyOption(), ROWS, uznelCompanies

### Community 109 - "formatCountdown"
Cohesion: 0.50
Nodes (4): canCancelRow(), cancelButtonLabel(), formatCountdown(), getCancelDeadline()

### Community 110 - "primevue"
Cohesion: 0.17
Nodes (9): primevue, activeIndex, route, router, confirmPassword, currentPassword, loading, newPassword (+1 more)

### Community 111 - "VisitUserDialog.vue"
Cohesion: 0.19
Nodes (10): categoryPillClass(), emit, formatLocalDate(), getStatusSeverity(), getStatusText(), isStillInLibrary(), positionLabel(), resolveMemberCategoryLabel() (+2 more)

### Community 112 - "ApiService"
Cohesion: 0.29
Nodes (7): ApiService, load(), loading, requireZal, save(), saving, toast

### Community 113 - "loadStatistics"
Cohesion: 0.29
Nodes (8): applyCustomRange(), formatDateToYmd(), getPresetRange(), loadPresetStatistics(), loadStatistics(), normalizeMonthBuckets(), pad2(), resolveMonthKeysInRange()

### Community 118 - "sampleLiveAdjustments"
Cohesion: 0.24
Nodes (11): applyAutoAdjustmentsFromImage(), clamp(), computeAutoAdjustmentsFromStats(), initCamera(), onAutoColorToggle(), recomputeAutoAdjustments(), sampleCanvasStats(), sampleLiveAdjustments() (+3 more)

### Community 119 - "AppLayout.vue"
Cohesion: 0.18
Nodes (8): bindOutsideClickListener(), containerClass, isOutsideClicked(), { layoutConfig, layoutState, isSidebarActive, resetMenu }, outsideClickListener, layoutConfig, layoutState, useLayout()

### Community 120 - "calculateTickerDuration"
Cohesion: 0.67
Nodes (3): calculateTickerDuration(), startTickerRotation(), rotateTickerText()

### Community 123 - "experts.routes.js"
Cohesion: 0.15
Nodes (14): calculateSorovnomaScore(), domainsMatch(), express, extractDomain(), jwt, router, bcrypt, express (+6 more)

### Community 127 - "addrRegion"
Cohesion: 0.67
Nodes (4): addrRegion, addrRest, composeAddress(), splitAddress()

### Community 130 - "picoFaceDetect.js"
Cohesion: 0.36
Nodes (12): analyzePhotoQuality(), clamp01(), detectLargestFace(), extractFaceGray(), eyeOpenness(), faceBrightness(), faceSharpness(), faceSymmetry() (+4 more)

### Community 131 - "seed-permissions.js"
Cohesion: 0.50
Nodes (4): addMissingPermissionIds(), ALL_PERMISSIONS, REGISTRAR_PERMISSIONS, seedPermissionsAndGroups()

### Community 133 - "toCategoryOptions"
Cohesion: 0.67
Nodes (3): toCategoryOptions(), loadCategories(), loadCategories()

### Community 134 - "mongoose"
Cohesion: 0.11
Nodes (19): mongoose, auditLogSchema, mongoose, libraryLocationSchema, mongoose, mongoose, plausibleCacheSchema, mongoose (+11 more)

### Community 135 - "TreeDoc.vue"
Cohesion: 0.33
Nodes (5): NodeService, selectedTreeTableValue, selectedTreeValue, treeTableValue, treeValue

### Community 136 - "paymentLabels.js"
Cohesion: 0.40
Nodes (4): paymentTransactionDirectionLabel(), paymentTransactionTypeLabel(), TX_DIRECTION_LABELS, TX_TYPE_LABELS

### Community 139 - "import-payment-services-2026.js"
Cohesion: 0.29
Nodes (5): mongoose, NEW_SERVICES, paymentServiceSchema, paymentTransactionSchema, WRITE_MODE

## Knowledge Gaps
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vue` connect `vue` to `azo-bolganlar.vue`, `tv.vue`, `tashriflar.vue`, `diss_edit.vue`, `payment_balances.vue`, `onlayn-royxatdan-otganlar.vue`, `WebcamCapture.vue`, `FileDoc.vue`, `ButtonDoc.vue`, `payment_service_provision.vue`, `diss_add.vue`, `payment_statistics.vue`, `InputDoc.vue`, `dependencies`, `ticket_add.vue`, `MiscDoc.vue`, `ip-access.vue`, `tickets.vue`, `Crud.vue`, `collect-data.vue`, `huquqlar.vue`, `TableDoc.vue`, `diss.vue`, `OverlayDoc.vue`, `ip-access-statistics.vue`, `jadval.vue`, `devDependencies`, `diss_soha.vue`, `vakil_edit.vue`, `rate.vue`, `diss_statistics.vue`, `plausible-debug.vue`, `vakil_logs.vue`, `TreeDoc.vue`, `add.vue`, `diss_akademik_daraja.vue`, `diss_languages.vue`, `library-locations.vue`, `MemberList.vue`, `payment_history.vue`, `vakillar.vue`, `staff_positions.vue`, `vakil_add.vue`, `Login.vue`, `MenuDoc.vue`, `staff_departments.vue`, `AppConfigurator.vue`, `payment_services.vue`, `member_companies.vue`, `primevue`, `AppMenu.vue`, `MemberForm.vue`, `ChartDoc.vue`, `payment_departments.vue`, `qidiruv_statistika.vue`, `member_categories.vue`, `SessionTimer.vue`, `AppTopbar.vue`, `ListDoc.vue`, `MessagesDoc.vue`, `diss_categories.vue`, `payment_hall_statistics.vue`, `MemberIdCard.vue`, `AppMenuItem.vue`, `MediaDoc.vue`, `Dashboard.vue`, `main.js`, `primevue`, `ApiService`, `AppLayout.vue`?**
  _High betweenness centrality (0.339) - this node is a cross-community bridge._
- **Should `server.js` be split into smaller, more focused modules?**
  _Cohesion score 0.029988893002591634 - nodes in this community are weakly interconnected._
- **Why does `primevue` connect `primevue` to `azo-bolganlar.vue`, `tashriflar.vue`, `diss_edit.vue`, `payment_balances.vue`, `onlayn-royxatdan-otganlar.vue`, `WebcamCapture.vue`, `FileDoc.vue`, `payment_service_provision.vue`, `diss_add.vue`, `payment_statistics.vue`, `dependencies`, `ticket_add.vue`, `ip-access.vue`, `tickets.vue`, `Crud.vue`, `collect-data.vue`, `huquqlar.vue`, `diss.vue`, `OverlayDoc.vue`, `ip-access-statistics.vue`, `devDependencies`, `diss_soha.vue`, `vakil_edit.vue`, `rate.vue`, `diss_statistics.vue`, `plausible-debug.vue`, `vakil_logs.vue`, `diss_akademik_daraja.vue`, `diss_languages.vue`, `library-locations.vue`, `MemberList.vue`, `payment_history.vue`, `vakillar.vue`, `staff_positions.vue`, `vakil_add.vue`, `staff_departments.vue`, `payment_services.vue`, `member_companies.vue`, `primevue`, `MemberForm.vue`, `payment_departments.vue`, `qidiruv_statistika.vue`, `member_categories.vue`, `SessionTimer.vue`, `MessagesDoc.vue`, `diss_categories.vue`, `payment_hall_statistics.vue`, `main.js`, `VisitUserDialog.vue`, `ApiService`?**
  _High betweenness centrality (0.188) - this node is a cross-community bridge._
- **Should `azo-bolganlar.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Why does `vue-router` connect `SessionTimer.vue` to `azo-bolganlar.vue`, `tashriflar.vue`, `router/index.js`, `diss_edit.vue`, `payment_balances.vue`, `payment_service_provision.vue`, `diss_add.vue`, `payment_statistics.vue`, `ticket_add.vue`, `ip-access.vue`, `collect-data.vue`, `diss.vue`, `ip-access-statistics.vue`, `jadval.vue`, `devDependencies`, `vakil_edit.vue`, `rate.vue`, `plausible-debug.vue`, `vakil_logs.vue`, `library-locations.vue`, `vakillar.vue`, `vakil_add.vue`, `Login.vue`, `AppMenu.vue`, `AppTopbar.vue`, `AppMenuItem.vue`, `primevue`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `tv.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `tashriflar.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.05450733752620545 - nodes in this community are weakly interconnected._