# Graph Report - vakolat  (2026-12-03)

## Corpus Check
- 209 files · ~236,827 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .scss 17, (none) 5, .css 4)

## Summary
- 2457 nodes · 3753 edges · 143 communities (126 shown, 17 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cb5f58a5`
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
- package.json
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
- models/index.js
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
- api.service.js
- ChartDoc.vue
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
- tickets.routes.js
- router/index.js
- auth.routes.js
- staff_departments.vue
- AppConfigurator.vue
- payment_services.vue
- member_companies.vue
- mocks.js
- primevue
- AppMenu.vue
- MemberForm.vue
- auth.middleware.js
- members.routes.js
- migrate-pullik.js
- mongoose
- rate.vue
- apiFetch
- payment_departments.vue
- qidiruv_statistika.vue
- member_categories.vue
- Changelog
- .prettierrc.json
- import-oquv-zallari-staff.js
- SessionTimer.vue
- AppLayout.vue
- ListDoc.vue
- recoverFromSleep
- playNextVideo
- MessagesDoc.vue
- diss_categories.vue
- main.js
- MemberIdCard.vue
- cleanup
- AppMenuItem.vue
- MediaDoc.vue
- memberCategories.js
- scripts
- uznel.service.js
- admin.routes.js
- PanelsDoc.vue
- buildMemberPayload
- buildVideoUrl
- vite.config.mjs
- audit.service.js
- seed-staff.js
- VisitUserDialog.vue
- detectFace
- startFaceDetection
- itemCost
- phoneNumber.js
- AppTopbar.vue
- loadProvisions
- jsonwebtoken
- jsconfig.json
- member-categories.defaults.js
- MenuDoc.vue
- uznelCompanies.js
- formatCountdown
- staff-departments.routes.js
- db-connections.js
- seed-permissions.js
- memberSearchFilter.js
- vercel.json
- readme.md
- addItem
- sampleLiveAdjustments
- createTicketsRoutes
- calculateTickerDuration
- picoFaceDetect.js
- loadStatistics
- tv.routes.js
- seed-member-companies.js
- schemas.test.js
- search-stats.routes.js
- paymentLabels.js
- fetchMembers
- seed-member-categories.js
- import-payment-services-2026.js
- FileDoc.vue
- ticket-functions.test.js
- toCategoryOptions

## God Nodes (most connected - your core abstractions)
1. `vue` - 73 edges
2. `primevue` - 53 edges
3. `router` - 41 edges
4. `mongoose` - 33 edges
5. `ApiService` - 33 edges
6. `apiFetch()` - 31 edges
7. `vue-router` - 28 edges
8. `express` - 27 edges
9. `verifyToken()` - 26 edges
10. `AuthService` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Project snapshot (technical memory)` --references--> `apiFetch()`  [INFERRED]
  snapshot.md → src/utils/api.js
- `Project snapshot (technical memory)` --references--> `verifyToken()`  [INFERRED]
  snapshot.md → src/middleware/auth.middleware.js
- `Project snapshot (technical memory)` --references--> `checkAnyPermissions()`  [INFERRED]
  snapshot.md → src/middleware/auth.middleware.js
- `backfillIdNum()` --calls--> `userNoSortKey()`  [EXTRACTED]
  routes/members.routes.js → src/utils/memberSearchFilter.js
- `createTicketsRoutes()` --calls--> `checkPermissions()`  [EXTRACTED]
  server.js → src/middleware/auth.middleware.js

## Import Cycles
- None detected.

## Communities (143 total, 17 thin omitted)

### Community 0 - "server.js"
Cohesion: 0.03
Nodes (55): ref_http, adminRoutes, app, APP_ENV_ALIASES, appEnvRaw, { attachApiAudit }, auditRoutes, authRoutes (+47 more)

### Community 1 - "azo-bolganlar.vue"
Cohesion: 0.05
Nodes (29): activeTab, canRecordNext, canRecordPrev, cardPreviewOpen, categories, currentPage, exporting, imageSource (+21 more)

### Community 2 - "tv.vue"
Cohesion: 0.04
Nodes (34): currentTickerIndex, currentTickerText, currentVideoIndex, currentVideoUrl, events, eventsLoading, hasMinimalEvents, isManuallyPaused (+26 more)

### Community 3 - "tashriflar.vue"
Cohesion: 0.06
Nodes (44): api, apiInterceptor, autoRefreshEnabled, autoRefreshInterval, clearFilters(), currentPage, dateRangeFilter, dateRangeStats (+36 more)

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

### Community 9 - "package.json"
Cohesion: 0.05
Nodes (38): author, description, keywords, license, main, name, version, autoprefixer (+30 more)

### Community 10 - "InputDoc.vue"
Cohesion: 0.06
Nodes (31): CountryService, NodeService, autoFilteredValue, autoValue, calendarValue, checkboxValue, colorValue, dropdownValue (+23 more)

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
Nodes (31): dependencies, axios, bcrypt, chart.js, cheerio, concurrently, cors, docx (+23 more)

### Community 16 - "ticket_add.vue"
Cohesion: 0.06
Nodes (46): applyParsedId(), consumeScanBuffer(), ensureNationalityOption(), onPinflInput(), onScanKeydown(), onScanPaste(), takeScanSnapshot(), getLibraryLogoSvg() (+38 more)

### Community 17 - "initManualCropWithFace"
Cohesion: 0.40
Nodes (5): detectFaceOnDataUrl(), initManualCrop(), initManualCropWithFace(), loadImageFromDataUrl(), placeCropFromNaturalBox()

### Community 18 - "ip-access.vue"
Cohesion: 0.09
Nodes (25): closeDialog(), currentIP, currentPage, dialogVisible, error, errors, fetchIPs(), first (+17 more)

### Community 19 - "tickets.vue"
Cohesion: 0.10
Nodes (24): applyFilters(), calendarDayKey(), canCreate, clearDateFilter(), clearSearch(), currentPage, filterDate, first (+16 more)

### Community 20 - "Crud.vue"
Cohesion: 0.09
Nodes (15): createId(), deleteProductDialog, deleteProductsDialog, dt, exportCSV(), filters, findIndexById(), product (+7 more)

### Community 21 - "collect-data.vue"
Cohesion: 0.09
Nodes (17): cacheData, collectAllData(), collectOptions, currentYear, fetchResults, forceRefresh, isFetching, isLoading (+9 more)

### Community 22 - "huquqlar.vue"
Cohesion: 0.11
Nodes (20): activePermissions, confirm, confirmDeleteGroup(), confirmDeletePermission(), currentGroup, currentPermission, loadingGroups, loadingPermissions (+12 more)

### Community 23 - "models/index.js"
Cohesion: 0.13
Nodes (12): auditLogSchema, mongoose, mongoose, plausibleCacheSchema, attachCoreModelsToAppLocals(), auditLogModel, mongoose, plausibleCacheModel (+4 more)

### Community 24 - "TableDoc.vue"
Cohesion: 0.09
Nodes (12): ref_primevue_core, CustomerService, balanceFrozen, customers1, customers2, customers3, expandedRows, filters1 (+4 more)

### Community 26 - "diss.vue"
Cohesion: 0.11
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
Cohesion: 0.10
Nodes (21): devDependencies, autoprefixer, chai, eslint, eslint-plugin-vue, jsdom, jsdom-global, mocha (+13 more)

### Community 31 - "vue"
Cohesion: 0.13
Nodes (8): vue, items, loading, dropdownItem, dropdownItems, value, events, horizontalEvents

### Community 32 - "diss_soha.vue"
Cohesion: 0.12
Nodes (16): closeDialog(), confirm, confirmDelete(), dialogVisible, editingId, error, fetchFields(), fields (+8 more)

### Community 33 - "vakil_edit.vue"
Cohesion: 0.10
Nodes (17): confirmPassword, firstname, isActive, lastname, legacyPositionHint, loading, nickname, password (+9 more)

### Community 34 - "update-graph.js"
Cohesion: 0.11
Nodes (18): ref_child_process, ref_fs, ref_os, ref_path, express, fs, path, router (+10 more)

### Community 35 - "api.service.js"
Cohesion: 0.13
Nodes (14): jwt-decode, ApiService, handleUnauthorized(), confirmPassword, currentPassword, loading, newPassword, toast (+6 more)

### Community 36 - "ChartDoc.vue"
Cohesion: 0.15
Nodes (11): barData, barOptions, { getPrimary, getSurface, isDarkTheme }, lineData, lineOptions, pieData, pieOptions, polarData (+3 more)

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
Cohesion: 0.22
Nodes (4): cheerio, ref_https, ref_url, PlausibleService

### Community 42 - "add.vue"
Cohesion: 0.11
Nodes (13): clock, contractDate, contractStart, dropdownValue, dropdownValues, dropdownValues2, dropdownValues3, passportExpireDate (+5 more)

### Community 43 - "diss_akademik_daraja.vue"
Cohesion: 0.14
Nodes (15): closeDialog(), confirm, confirmDelete(), dialogVisible, editingId, error, fetchLevels(), formData (+7 more)

### Community 44 - "diss_languages.vue"
Cohesion: 0.14
Nodes (15): closeDialog(), confirm, confirmDelete(), dialogVisible, editingId, error, fetchLanguages(), formData (+7 more)

### Community 45 - "library-locations.vue"
Cohesion: 0.14
Nodes (16): availableOrganizations, currentLocation, deleteLocation(), isEditing, isLoading, isSuperAdmin, loadAvailableOrganizations(), loadLocations() (+8 more)

### Community 46 - "MemberList.vue"
Cohesion: 0.06
Nodes (33): activeFilters, allColumns, applySearchNow(), canManageMembers, cellExportValue(), clearSearch(), columnFilterState, columnsPopover (+25 more)

### Community 47 - "payment_history.vue"
Cohesion: 0.18
Nodes (8): filters, loading, loadTransactions(), onPage(), page, toast, total, transactions

### Community 48 - "vakillar.vue"
Cohesion: 0.12
Nodes (16): departmentFilterOptions, error, fetchData(), filteredProducts, isLoading, isSuperAdmin, loginAsExpert(), matchesStaffSearch() (+8 more)

### Community 49 - "Test Coverage"
Cohesion: 0.12
Nodes (16): Best Practices Demonstrated, Helpers (Test Utilities), Integration, Middleware, Models, Notes, Running Tests, Security (+8 more)

### Community 50 - "staff_positions.vue"
Cohesion: 0.17
Nodes (15): sortablejs, activeCount, addNew(), deleteRow(), destroySortable(), initSortable(), listRef, loadCatalog() (+7 more)

### Community 51 - "vakil_add.vue"
Cohesion: 0.12
Nodes (14): confirmPassword, firstname, isActive, lastname, nickname, password, permissionGroupCatalog, router (+6 more)

### Community 52 - "tickets.routes.js"
Cohesion: 0.25
Nodes (4): qrcode, express, QRCode, router

### Community 53 - "router/index.js"
Cohesion: 0.11
Nodes (16): vue-router, { toggleDarkMode, isDarkTheme }, router, loading, stats, angle, animatedStyle, checked (+8 more)

### Community 54 - "auth.routes.js"
Cohesion: 0.10
Nodes (18): Auth, bcrypt, {
  collectPermissionNamesFromPopulatedUser,
  normalizePermissionGroupIds,
}, express, jwt, mongoose, router, { verifyToken, checkUserLevel } (+10 more)

### Community 55 - "staff_departments.vue"
Cohesion: 0.20
Nodes (14): activeCount, addNew(), confirm, deleteRow(), isDefaultUnassignedDept(), loadCatalog(), loading, newDeptName (+6 more)

### Community 56 - "AppConfigurator.vue"
Cohesion: 0.19
Nodes (12): applyTheme(), getPresetExt(), { layoutConfig, setPrimary, setSurface, setPreset, isDarkTheme, setMenuMode }, menuMode, menuModeOptions, onPresetChange(), preset, presetOptions (+4 more)

### Community 57 - "payment_services.vue"
Cohesion: 0.16
Nodes (9): form, loading, loadServices(), removeItem(), save(), services, showDialog, toast (+1 more)

### Community 58 - "member_companies.vue"
Cohesion: 0.19
Nodes (13): activeCount, addNew(), companies, deleteRow(), filteredCompanies, loadCatalog(), loading, newCode (+5 more)

### Community 60 - "primevue"
Cohesion: 0.22
Nodes (9): primevue, props, clampPageSize(), DEFAULT_PAGE_SIZE, loadPageSize(), pageSize, ROWS_PER_PAGE_OPTIONS, options (+1 more)

### Community 61 - "AppMenu.vue"
Cohesion: 0.19
Nodes (12): filteredModel, findActiveMenuItemKeyForPath(), hasAccess(), logout(), logoutSection, menuItems, model, route (+4 more)

### Community 62 - "MemberForm.vue"
Cohesion: 0.04
Nodes (49): activeDialCode, addrs, birthday, canManageMembers, canOpenCardPreview, canShowPrintButton, canStartNewMember, catalogCompanies (+41 more)

### Community 63 - "auth.middleware.js"
Cohesion: 0.07
Nodes (39): express, express, router, { verifyToken, checkUserLevel }, express, router, { verifyToken, checkUserLevel }, express (+31 more)

### Community 64 - "members.routes.js"
Cohesion: 0.17
Nodes (18): backfillIdNum(), backfillPositionNames(), memberCategories(), storedPosition(), applyCreateDefaults(), createOnlineRegistrant(), formatUserNo(), generateNextUserNo() (+10 more)

### Community 65 - "migrate-pullik.js"
Cohesion: 0.24
Nodes (11): BATCH_SIZE, classifyMovementDirection(), CURSOR_BATCH_SIZE, getFirst(), mongoose, normalizeReaderId(), RESET_MIGRATION, run() (+3 more)

### Community 66 - "mongoose"
Cohesion: 0.08
Nodes (15): mongoose, mongoose, mongoose, inspectCollection(), mongoose, run(), getFirst(), mongoose (+7 more)

### Community 67 - "rate.vue"
Cohesion: 0.20
Nodes (9): assigningWebsites, assignments, assignWebsites(), error, fetchAssignments(), isLoading, maxExpertsReached, router (+1 more)

### Community 68 - "apiFetch"
Cohesion: 0.18
Nodes (9): apiFetch(), loadAcademicDegrees(), loadCategories(), loadLanguages(), loadSohaFields(), saveData(), loadLanguages(), loadLevels() (+1 more)

### Community 69 - "payment_departments.vue"
Cohesion: 0.22
Nodes (8): departmentForm, departments, loadDepartments(), loadingDepartments, removeDepartment(), saveDepartment(), showDepartmentDialog, toast

### Community 70 - "qidiruv_statistika.vue"
Cohesion: 0.07
Nodes (33): activePeriodLabel, activePresetLabel, activeRows, activeStat, ageGroup, ageGroups, ageNote, applyCustomRange() (+25 more)

### Community 71 - "member_categories.vue"
Cohesion: 0.19
Nodes (13): KAFEDRA_OPTIONS, activeCount, addNew(), categories, deleteRow(), loadCatalog(), loading, newCode (+5 more)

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
Cohesion: 0.25
Nodes (8): calculateTimeLeft(), checkInterval, checkSession(), formatTimeLeft, isAuthenticated, router, timeLeft, toast

### Community 76 - "AppLayout.vue"
Cohesion: 0.25
Nodes (5): bindOutsideClickListener(), containerClass, isOutsideClicked(), { layoutConfig, layoutState, isSidebarActive, resetMenu }, outsideClickListener

### Community 77 - "ListDoc.vue"
Cohesion: 0.25
Nodes (6): ProductService, layout, options, orderlistProducts, picklistProducts, products

### Community 78 - "recoverFromSleep"
Cohesion: 0.28
Nodes (9): checkVideoHealth(), detectSystemSleep(), fetchStats(), fetchTickerTexts(), handleVisibilityChange(), handleWindowFocus(), recoverFromSleep(), showSystemStatusMessage() (+1 more)

### Community 79 - "playNextVideo"
Cohesion: 0.25
Nodes (9): nextVideo(), onMouseMove(), onVideoEnded(), onVideoError(), playNextVideo(), previousVideo(), showControlsTemporarily(), toggleMute() (+1 more)

### Community 80 - "MessagesDoc.vue"
Cohesion: 0.22
Nodes (4): email, message, toast, username

### Community 81 - "diss_categories.vue"
Cohesion: 0.10
Nodes (23): categories, categoryLabel(), closeDialog(), closeMoveDialog(), confirm, confirmDelete(), dialogVisible, editingId (+15 more)

### Community 82 - "main.js"
Cohesion: 0.25
Nodes (6): @primeuix/styled, @primevue/themes, src_assets_styles, src_assets_tailwind, app, AuraSoftDark

### Community 83 - "MemberIdCard.vue"
Cohesion: 0.16
Nodes (21): onPrintCard(), barcodeSrc, barcodeValue, expiryDisplay, kafedraDisplay, names, normalizedPhoto, positionDisplay (+13 more)

### Community 84 - "cleanup"
Cohesion: 0.32
Nodes (8): cleanup(), onDrag(), onResize(), startDrag(), startResize(), stopDrag(), stopFaceDetection(), stopResize()

### Community 85 - "AppMenuItem.vue"
Cohesion: 0.18
Nodes (8): isActiveMenu, itemKey, { layoutState, setActiveMenuItem, onMenuToggle }, props, route, layoutConfig, layoutState, useLayout()

### Community 86 - "MediaDoc.vue"
Cohesion: 0.29
Nodes (5): PhotoService, carouselResponsiveOptions, galleriaResponsiveOptions, images, products

### Community 87 - "memberCategories.js"
Cohesion: 0.13
Nodes (22): onToifaChange(), savedCard, classCodeToKafedra(), FALLBACK, LEGACY_NAME_TO_CODE, normalizeKafedra(), normalizeMemberCategoryValue(), resolveKafedraForCategory() (+14 more)

### Community 88 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, graph, migrate:pullik, start, test

### Community 89 - "uznel.service.js"
Cohesion: 0.09
Nodes (52): ref_crypto, crypto, express, router, buildPositionCodeMap(), addYearsYyyymmdd(), assertUznelOk(), axios (+44 more)

### Community 90 - "admin.routes.js"
Cohesion: 0.24
Nodes (9): calculateSorovnomaScore(), { checkUserLevel }, { collectPermissionNamesFromPopulatedUser }, domainsMatch(), express, extractDomain(), jwt, PlausibleService (+1 more)

### Community 91 - "PanelsDoc.vue"
Cohesion: 0.40
Nodes (4): cardMenu, items, menuRef, toggle()

### Community 92 - "buildMemberPayload"
Cohesion: 0.18
Nodes (14): buildMemberPayload(), closeCardPreview(), emit, formHasFilledData(), onCloseDialog(), onDeleteImage(), onSaveMember(), pad2() (+6 more)

### Community 93 - "buildVideoUrl"
Cohesion: 0.33
Nodes (7): buildVideoUrl(), encodeVideoFilename(), fetchVideoList(), getNextKlipVideo(), getNextVideo(), initializePlaylists(), shuffleArray()

### Community 94 - "vite.config.mjs"
Cohesion: 0.33
Nodes (5): ref_node_url, @primevue/auto-import-resolver, unplugin-vue-components, vite, @vitejs/plugin-vue

### Community 95 - "audit.service.js"
Cohesion: 0.48
Nodes (6): attachApiAudit(), getAuditModel(), jwt, logExplicitAction(), shouldSkipApiAudit(), shouldSkipUser()

### Community 96 - "seed-staff.js"
Cohesion: 0.33
Nodes (5): routes_staff_departments_constants_default_unassigned_staff_department_name, { DEFAULT_UNASSIGNED_STAFF_DEPARTMENT_NAME }, ensureDefaultStaffDepartment(), ensureStaffPositionsSeed(), migrateStaffPositionSortOrderToOneBased()

### Community 97 - "VisitUserDialog.vue"
Cohesion: 0.31
Nodes (5): emit, formatLocalDate(), getStatusSeverity(), getStatusText(), isStillInLibrary()

### Community 98 - "detectFace"
Cohesion: 0.24
Nodes (11): applyDetectedFace(), captureFrameForSelection(), capturePhoto(), capturePhotoWithBestFrame(), capturePhotoWithFace(), detectFace(), grabVideoFrame(), onAutoCaptureToggle() (+3 more)

### Community 99 - "startFaceDetection"
Cohesion: 0.22
Nodes (9): initCamera(), loadFaceDetectionModels(), onAutoDetectToggle(), retakePhoto(), startCamera(), startFaceDetection(), switchCamera(), loadPicoFaceFinder() (+1 more)

### Community 100 - "itemCost"
Cohesion: 0.33
Nodes (6): isCustomService(), itemCost(), serviceById(), serviceOptionLabel(), submitProvision(), totalCost

### Community 101 - "phoneNumber.js"
Cohesion: 0.13
Nodes (21): capPhoneLocal(), displayDialCode(), formSignature, isCustomDialCode, onCustomPhoneCodeInput(), onPhoneLocalInput(), phoneLocalDisplay, CODES_BY_LENGTH (+13 more)

### Community 102 - "AppTopbar.vue"
Cohesion: 0.17
Nodes (9): currentUser, displayFullName, displayPosition, isImpersonating, logout(), { onMenuToggle, toggleDarkMode, isDarkTheme }, originalUser, router (+1 more)

### Community 103 - "loadProvisions"
Cohesion: 0.50
Nodes (5): cancelProvision(), loadProvisions(), loadUser(), normalizeUserNoInput(), searchUser()

### Community 104 - "jsonwebtoken"
Cohesion: 0.10
Nodes (16): bcrypt, chai, jsonwebtoken, fixtures, jwt, { expect }, jwt, { expect } (+8 more)

### Community 105 - "jsconfig.json"
Cohesion: 0.50
Nodes (3): compilerOptions, paths, exclude

### Community 106 - "member-categories.defaults.js"
Cohesion: 0.22
Nodes (13): express, mongoose, {
  normalizeCategoryCode,
  normalizeKafedra,
}, { verifyToken, checkUserLevel }, asCategoryCode(), categoryRows(), expandPositionValues(), findCategory() (+5 more)

### Community 107 - "MenuDoc.vue"
Cohesion: 0.14
Nodes (11): breadcrumbHome, breadcrumbItems, contextMenu, contextMenuItems, megamenuItems, menu, menuitems, nestedMenuitems (+3 more)

### Community 108 - "uznelCompanies.js"
Cohesion: 0.33
Nodes (5): companyOptions, DEFAULT_UZNEL_CMPNY_CODE, ensureUznelCompanyOption(), ROWS, uznelCompanies

### Community 109 - "formatCountdown"
Cohesion: 0.50
Nodes (4): canCancelRow(), cancelButtonLabel(), formatCountdown(), getCancelDeadline()

### Community 110 - "staff-departments.routes.js"
Cohesion: 0.33
Nodes (4): { DEFAULT_UNASSIGNED_STAFF_DEPARTMENT_NAME }, express, mongoose, { verifyToken, checkUserLevel }

### Community 112 - "seed-permissions.js"
Cohesion: 0.50
Nodes (4): addMissingPermissionIds(), ALL_PERMISSIONS, REGISTRAR_PERMISSIONS, seedPermissionsAndGroups()

### Community 113 - "memberSearchFilter.js"
Cohesion: 0.29
Nodes (12): ALLOWED_FILTER_FIELDS, buildMemberSearchFilter(), compileFieldFilter(), dateRangeClause(), DEFAULT_SEARCH_FIELDS, escapeRegex(), { expandPositionValues }, matchAnyField() (+4 more)

### Community 118 - "sampleLiveAdjustments"
Cohesion: 0.36
Nodes (8): applyAutoAdjustmentsFromImage(), clamp(), computeAutoAdjustmentsFromStats(), onAutoColorToggle(), recomputeAutoAdjustments(), sampleCanvasStats(), sampleLiveAdjustments(), setAutoValues()

### Community 119 - "createTicketsRoutes"
Cohesion: 0.39
Nodes (8): createTicketsRoutes(), getNextDailyOrderNumber(), getNextGlobalTicketNumber(), getTodayNormalized(), hasTicketForToday(), normalizeToCalendarDay(), error(), escapeRegex()

### Community 130 - "picoFaceDetect.js"
Cohesion: 0.22
Nodes (13): analyzePhotoQuality(), clamp01(), detectLargestFace(), extractFaceGray(), eyeOpenness(), faceBrightness(), faceSharpness(), faceSymmetry() (+5 more)

### Community 131 - "loadStatistics"
Cohesion: 0.29
Nodes (8): applyCustomRange(), formatDateToYmd(), getPresetRange(), loadPresetStatistics(), loadStatistics(), normalizeMonthBuckets(), pad2(), resolveMonthKeysInRange()

### Community 132 - "tv.routes.js"
Cohesion: 0.13
Nodes (10): axios, agent, axios, express, https, router, axios, cheerio (+2 more)

### Community 133 - "seed-member-companies.js"
Cohesion: 0.50
Nodes (3): DEFAULT_MEMBER_COMPANIES, ensureMemberCompaniesSeed(), src_data_uznel_companies

### Community 134 - "schemas.test.js"
Cohesion: 0.21
Nodes (9): mongoose, ratingAssignmentSchema, websiteRatingSchema, mongoose, surveyVoteSchema, mongoose, userRatingSchema, { expect } (+1 more)

### Community 135 - "search-stats.routes.js"
Cohesion: 0.40
Nodes (5): express, PlausibleService, resolveSearchDateRange(), { verifyToken, checkPermissions }, ymd()

### Community 136 - "paymentLabels.js"
Cohesion: 0.40
Nodes (4): paymentTransactionDirectionLabel(), paymentTransactionTypeLabel(), TX_DIRECTION_LABELS, TX_TYPE_LABELS

### Community 137 - "fetchMembers"
Cohesion: 0.20
Nodes (10): applySearch(), buildSearchBody(), exportExcel(), fetchMembers(), fetchUserVisits(), memberIsUznelSynced(), onUpdateCurrentPage(), openMemberDialog() (+2 more)

### Community 138 - "seed-member-categories.js"
Cohesion: 0.50
Nodes (3): { DEFAULT_MEMBER_CATEGORIES }, ensureMemberCategoriesSeed(), DEFAULT_MEMBER_CATEGORIES

### Community 139 - "import-payment-services-2026.js"
Cohesion: 0.29
Nodes (5): mongoose, NEW_SERVICES, paymentServiceSchema, paymentTransactionSchema, WRITE_MODE

### Community 140 - "FileDoc.vue"
Cohesion: 0.40
Nodes (3): fileupload, toast, upload()

### Community 141 - "ticket-functions.test.js"
Cohesion: 0.50
Nodes (3): { expect }, getTodayNormalized(), normalizeToCalendarDay()

### Community 143 - "toCategoryOptions"
Cohesion: 0.67
Nodes (3): toCategoryOptions(), loadCategories(), loadCategories()

## Knowledge Gaps
- **1276 isolated node(s):** `useTabs`, `tabWidth`, `trailingComma`, `semi`, `singleQuote` (+1271 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1546 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vue` connect `vue` to `azo-bolganlar.vue`, `tv.vue`, `tashriflar.vue`, `diss_edit.vue`, `payment_balances.vue`, `onlayn-royxatdan-otganlar.vue`, `WebcamCapture.vue`, `package.json`, `InputDoc.vue`, `payment_service_provision.vue`, `diss_add.vue`, `payment_statistics.vue`, `FileDoc.vue`, `ticket_add.vue`, `ip-access.vue`, `tickets.vue`, `Crud.vue`, `collect-data.vue`, `huquqlar.vue`, `TableDoc.vue`, `diss.vue`, `OverlayDoc.vue`, `ip-access-statistics.vue`, `jadval.vue`, `diss_soha.vue`, `vakil_edit.vue`, `api.service.js`, `ChartDoc.vue`, `diss_statistics.vue`, `plausible-debug.vue`, `vakil_logs.vue`, `add.vue`, `diss_akademik_daraja.vue`, `diss_languages.vue`, `library-locations.vue`, `MemberList.vue`, `payment_history.vue`, `vakillar.vue`, `staff_positions.vue`, `vakil_add.vue`, `router/index.js`, `staff_departments.vue`, `AppConfigurator.vue`, `payment_services.vue`, `member_companies.vue`, `primevue`, `AppMenu.vue`, `MemberForm.vue`, `rate.vue`, `payment_departments.vue`, `qidiruv_statistika.vue`, `member_categories.vue`, `SessionTimer.vue`, `AppLayout.vue`, `ListDoc.vue`, `MessagesDoc.vue`, `diss_categories.vue`, `main.js`, `MemberIdCard.vue`, `AppMenuItem.vue`, `MediaDoc.vue`, `PanelsDoc.vue`, `AppTopbar.vue`, `MenuDoc.vue`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **Why does `primevue` connect `primevue` to `azo-bolganlar.vue`, `tashriflar.vue`, `diss_edit.vue`, `payment_balances.vue`, `onlayn-royxatdan-otganlar.vue`, `WebcamCapture.vue`, `package.json`, `payment_service_provision.vue`, `diss_add.vue`, `payment_statistics.vue`, `FileDoc.vue`, `ticket_add.vue`, `ip-access.vue`, `tickets.vue`, `Crud.vue`, `collect-data.vue`, `huquqlar.vue`, `diss.vue`, `OverlayDoc.vue`, `ip-access-statistics.vue`, `diss_soha.vue`, `vakil_edit.vue`, `api.service.js`, `diss_statistics.vue`, `plausible-debug.vue`, `vakil_logs.vue`, `diss_akademik_daraja.vue`, `diss_languages.vue`, `library-locations.vue`, `MemberList.vue`, `payment_history.vue`, `vakillar.vue`, `staff_positions.vue`, `vakil_add.vue`, `router/index.js`, `staff_departments.vue`, `payment_services.vue`, `member_companies.vue`, `MemberForm.vue`, `rate.vue`, `payment_departments.vue`, `qidiruv_statistika.vue`, `member_categories.vue`, `SessionTimer.vue`, `MessagesDoc.vue`, `diss_categories.vue`, `main.js`, `VisitUserDialog.vue`?**
  _High betweenness centrality (0.182) - this node is a cross-community bridge._
- **Why does `mongoose` connect `mongoose` to `members.routes.js`, `migrate-pullik.js`, `schemas.test.js`, `package.json`, `member-categories.defaults.js`, `import-oquv-zallari-staff.js`, `import-payment-services-2026.js`, `staff-departments.routes.js`, `db-connections.js`, `auth.routes.js`, `models/index.js`, `auth.middleware.js`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **What connects `useTabs`, `tabWidth`, `trailingComma` to the rest of the system?**
  _1276 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.js` be split into smaller, more focused modules?**
  _Cohesion score 0.03125 - nodes in this community are weakly interconnected._
- **Should `azo-bolganlar.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Should `tv.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._