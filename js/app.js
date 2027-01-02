// ==========================================
// BIBLIOTECZKA HUFCA ZHP OLEŚNICA
// GŁÓWNY PLIK APLIKACJI + SUPABASE
// ==========================================

const BOOKS_PAGE_SIZE = 24;
const FAVORITES_STORAGE_KEY = "biblioteczka_zhp_favorites_v1";
const A11Y_STORAGE_KEY = "biblioteczka_zhp_a11y_v1";

let visibleLimit = BOOKS_PAGE_SIZE;
let favoritesOnly = false;
let myLoansOnly = false;
let availableOnly = false;
let favoriteKeys = loadFavorites();
let deferredInstallPrompt = null;

let currentUser = null;
let currentUserName = "";
let isAdminUser = false;
let userDefaultMethodologies = [];
let hasAppliedDefaultMethodologies = false;
let activeLoansByBookId = new Map();
let myActiveLoans = [];
let adminLoans = [];
let adminHistory = [];
let adminReports = [];
let adminUsers = [];
let borrowersByBookId = new Map();
let catalogBooksCache = [];
let isRegisterMode = false;
let busyBookId = null;
let bulkReturning = false;

let coordinatorSearchQuery = "";
let coordinatorMinDays = 0;
let coordinatorSelectedBorrowerKey = "";
let historySearchQuery = "";
let historyStatusFilter = "all";
let reportsStatusFilter = "open";
let coordUsersSearchQuery = "";

let pendingConfirmResolver = null;

const defaultA11y = {
    fontScale: 1,
    darkMode: false,
    highContrast: false,
    focusRings: false
};
let a11ySettings = loadA11ySettings();

// Elementy DOM
const searchInput = document.getElementById("search-input");
const clearSearchButton = document.getElementById("clear-search");
const methodologyFilter = document.getElementById("methodology-filter");
const methodologyOptions = document.getElementById("methodology-options");
const categoryFilter = document.getElementById("category-filter");
const categoryOptions = document.getElementById("category-options");
const sortFilter = document.getElementById("sort-filter");
const availableOnlyCheckbox = document.getElementById("available-only-checkbox");
const filterMoreMenu = document.getElementById("filter-more-menu");
const resetFiltersButton = document.getElementById("reset-filters");
const activeFiltersCount = document.getElementById("active-filters-count");
const favoritesOnlyButton = document.getElementById("favorites-only-button");
const clearFavoritesButton = document.getElementById("clear-favorites-button");
const myLoansButton = document.getElementById("my-loans-button");
const returnAllMyLoansButton = document.getElementById("return-all-my-loans-button");
const openReportButton = document.getElementById("open-report-button");
const openCoordinatorButton = document.getElementById("open-coordinator-button");
const copyLinkButton = document.getElementById("copy-link-button");

// Auth
const authStatus = document.getElementById("auth-status");
const openAuthButton = document.getElementById("open-auth-button");
const logoutButton = document.getElementById("logout-button");
const authDialog = document.getElementById("auth-dialog");
const authForm = document.getElementById("auth-form");
const authDialogTitle = document.getElementById("auth-dialog-title");
const authDialogHint = document.getElementById("auth-dialog-hint");
const authFullnameField = document.getElementById("auth-fullname-field");
const authFullnameInput = document.getElementById("auth-fullname");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const toggleAuthModeButton = document.getElementById("toggle-auth-mode");
const closeAuthDialogButton = document.getElementById("close-auth-dialog");

// Reset hasła (recovery)
const recoveryDialog = document.getElementById("recovery-dialog");
const recoveryForm = document.getElementById("recovery-form");
const recoveryPasswordInput = document.getElementById("recovery-password");
const recoveryPasswordConfirmInput = document.getElementById("recovery-password-confirm");
const recoveryError = document.getElementById("recovery-error");
const recoverySubmit = document.getElementById("recovery-submit");
const closeRecoveryDialogButton = document.getElementById("close-recovery-dialog");

// Zgłoszenia
const reportDialog = document.getElementById("report-dialog");
const reportForm = document.getElementById("report-form");
const reportBookSearch = document.getElementById("report-book-search");
const reportBookSelect = document.getElementById("report-book-select");
const reportTypeSelect = document.getElementById("report-type-select");
const reportDescription = document.getElementById("report-description");
const reportFeedback = document.getElementById("report-feedback");
const closeReportDialogButton = document.getElementById("close-report-dialog");

// Koordynator
const coordinatorDialog = document.getElementById("coordinator-dialog");
const closeCoordinatorDialogButton = document.getElementById("close-coordinator-dialog");
const exportLoansCsvButton = document.getElementById("export-loans-csv");
const exportCatalogCsvButton = document.getElementById("export-catalog-csv");
const coordinatorStatsElement = document.getElementById("coordinator-stats");
const coordActivityFeed = document.getElementById("coord-activity-feed");
const coordinatorSearchInput = document.getElementById("coordinator-search");
const coordinatorDurationFilter = document.getElementById("coordinator-duration-filter");
const coordinatorCopyOverdueListButton = document.getElementById("coordinator-copy-overdue-list");
const coordinatorCopyReminderButton = document.getElementById("coordinator-copy-reminder");
const coordinatorReturnPersonButton = document.getElementById("coordinator-return-person");
const coordinatorClearPersonButton = document.getElementById("coordinator-clear-person");
const coordinatorReturnAllButton = document.getElementById("coordinator-return-all");
const coordinatorBorrowersSummary = document.getElementById("coordinator-borrowers-summary");
const coordinatorContent = document.getElementById("coordinator-content");

const manualLoanForm = document.getElementById("manual-loan-form");
const manualLoanBookSearch = document.getElementById("manual-loan-book-search");
const manualLoanBookIdInput = document.getElementById("manual-loan-book-id");
const manualLoanSelectedInfo = document.getElementById("manual-loan-selected-info");
const manualLoanBookResults = document.getElementById("manual-loan-book-results");
const manualLoanBorrowerInput = document.getElementById("manual-loan-borrower");
const manualLoanNoteInput = document.getElementById("manual-loan-note");
const manualLoanFeedback = document.getElementById("manual-loan-feedback");

const coordBookFilterInput = document.getElementById("coord-book-filter");
const coordBookSelect = document.getElementById("coord-book-select");
const coordBookLoansPreview = document.getElementById("coord-book-loans-preview");
const coordBookForm = document.getElementById("coord-book-form");
const coordBookTitleInput = document.getElementById("coord-book-title");
const coordBookAuthorInput = document.getElementById("coord-book-author");
const coordBookQuantityInput = document.getElementById("coord-book-quantity");
const coordBookMethodologiesList = document.getElementById("coord-book-methodologies-list");
const coordBookCategoriesList = document.getElementById("coord-book-categories-list");
const coordBookCategoriesCustomInput = document.getElementById("coord-book-categories-custom");
const coordBookFeedback = document.getElementById("coord-book-feedback");
const coordBookSubmit = document.getElementById("coord-book-submit");
const coordBookReset = document.getElementById("coord-book-reset");

const historySearchInput = document.getElementById("history-search");
const historyStatusFilterSelect = document.getElementById("history-status-filter");
const historyRefreshButton = document.getElementById("history-refresh-button");
const coordHistoryList = document.getElementById("coord-history-list");
const reportsStatusFilterSelect = document.getElementById("reports-status-filter");
const reportsRefreshButton = document.getElementById("reports-refresh-button");
const coordReportsList = document.getElementById("coord-reports-list");

const coordUsersSearchInput = document.getElementById("coord-users-search");
const coordUsersRefreshButton = document.getElementById("coord-users-refresh");
const coordUsersList = document.getElementById("coord-users-list");

const confirmDialog = document.getElementById("confirm-dialog");
const confirmDialogTitle = document.getElementById("confirm-dialog-title");
const confirmDialogMessage = document.getElementById("confirm-dialog-message");
const confirmDialogOk = document.getElementById("confirm-dialog-ok");
const confirmDialogCancel = document.getElementById("confirm-dialog-cancel");
const toastContainer = document.getElementById("toast-container");

const a11yToggle = document.getElementById("a11y-toggle");
const a11yPanel = document.getElementById("a11y-panel");
const a11yClose = document.getElementById("a11y-close");
const a11yFontDec = document.getElementById("a11y-font-dec");
const a11yFontInc = document.getElementById("a11y-font-inc");
const a11yFontValue = document.getElementById("a11y-font-value");
const a11yDarkToggle = document.getElementById("a11y-dark-toggle");
const a11yContrastToggle = document.getElementById("a11y-contrast-toggle");
const a11yFocusToggle = document.getElementById("a11y-focus-toggle");
const a11yReset = document.getElementById("a11y-reset");

const resultsCount = document.getElementById("results-count");
const booksContainer = document.getElementById("books-container");
const noResults = document.getElementById("no-results");
const paginationControls = document.getElementById("pagination-controls");
const paginationInfo = document.getElementById("pagination-info");
const loadMoreButton = document.getElementById("load-more-books");
const showAllButton = document.getElementById("show-all-books");
const catalogDateElement = document.getElementById("catalog-date");
const scrollTopButton = document.getElementById("scroll-top-button");
const installPwaButton = document.getElementById("install-pwa-button");

const methodologyColors = {
    "kadra-zuchowa": ["#f8c409", "#f6a11a"],
    "kadra-harcerska": ["#afca0b", "#87a428"],
    "kadra-starszoharcerska": ["#194093", "#26b4e6"],
    "harcerze-starsi": ["#26b4e6", "#194093"],
    "kadra-wedrownicza": ["#e30613", "#9b1006"],
    "wedrownicy": ["#9b1006", "#e30613", "#717d85"],
    "inne-harcerskie": ["#80539b", "#5d2f88"],
    "nieharcerskie": ["#c7833f", "#a3521f"]
};

// ==========================================
// UŁATWIENIA DOSTĘPU
// ==========================================

function loadA11ySettings() {
    try {
        const raw = localStorage.getItem(A11Y_STORAGE_KEY);
        return { ...defaultA11y, ...(raw ? JSON.parse(raw) : {}) };
    } catch {
        return { ...defaultA11y };
    }
}

function saveA11ySettings() {
    try {
        localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(a11ySettings));
    } catch {}
}

function applyA11ySettings() {
    const scale = Math.min(1.3, Math.max(0.85, Number(a11ySettings.fontScale) || 1));
    a11ySettings.fontScale = scale;
    document.documentElement.style.setProperty("--a11y-scale", String(scale));

    document.body.classList.toggle("theme-dark", Boolean(a11ySettings.darkMode));
    document.body.classList.toggle("high-contrast", Boolean(a11ySettings.highContrast));
    document.body.classList.toggle("focus-rings", Boolean(a11ySettings.focusRings));

    if (a11yFontValue) a11yFontValue.textContent = `${Math.round(scale * 100)}%`;
    if (a11yDarkToggle) a11yDarkToggle.setAttribute("aria-pressed", String(Boolean(a11ySettings.darkMode)));
    if (a11yContrastToggle) a11yContrastToggle.setAttribute("aria-pressed", String(Boolean(a11ySettings.highContrast)));
    if (a11yFocusToggle) a11yFocusToggle.setAttribute("aria-pressed", String(Boolean(a11ySettings.focusRings)));
}

function setA11yDrawerOpen(open) {
    if (!a11yPanel || !a11yToggle) return;
    a11yPanel.hidden = !open;
    a11yToggle.setAttribute("aria-expanded", String(open));
    const arrow = a11yToggle.querySelector(".a11y-arrow");
    if (arrow) arrow.textContent = open ? "▼" : "▲";
}

// ==========================================
// TOASTY I POTWIERDZENIA
// ==========================================

function showToast(message, type = "info") {
    if (!toastContainer) return;
    while (toastContainer.children.length >= 4) {
        toastContainer.firstElementChild.remove();
    }
    const toast = document.createElement("div");
    toast.className = `toast-item${type === "success" ? " is-success" : type === "error" ? " is-error" : ""}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

function askConfirm(title, message) {
    if (!confirmDialog || typeof confirmDialog.showModal !== "function") {
        return Promise.resolve(window.confirm(message));
    }
    confirmDialogTitle.textContent = title;
    confirmDialogMessage.textContent = message;
    return new Promise(resolve => {
        pendingConfirmResolver = resolve;
        confirmDialog.showModal();
    });
}

confirmDialogOk?.addEventListener("click", () => {
    confirmDialog.close();
    pendingConfirmResolver?.(true);
    pendingConfirmResolver = null;
});
confirmDialogCancel?.addEventListener("click", () => {
    confirmDialog.close();
    pendingConfirmResolver?.(false);
    pendingConfirmResolver = null;
});
confirmDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    confirmDialog.close();
    pendingConfirmResolver?.(false);
    pendingConfirmResolver = null;
});

// ==========================================
// POMOCNICZE
// ==========================================

function hasSupabaseConfig() {
    return Boolean(
        window.supabase &&
        typeof SUPABASE_CONFIG === "object" &&
        SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.anonKey &&
        !SUPABASE_CONFIG.url.includes("TWOJ-PROJEKT") &&
        !SUPABASE_CONFIG.anonKey.includes("WKLEJ_TUTAJ") &&
        SUPABASE_CONFIG.anonKey !== "publishable"
    );
}

function setCatalogDate() {
    if (!catalogDateElement) return;
    const formattedDate = new Intl.DateTimeFormat("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(new Date());
    catalogDateElement.textContent = `Katalog aktualny na dzień: ${formattedDate}`;
}

function loadFavorites() {
    try {
        const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
        return new Set();
    }
}

function saveFavorites() {
    try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...favoriteKeys]));
    } catch {}
}

function updateFavoritesButton() {
    const count = favoriteKeys.size;
    favoritesOnlyButton.textContent = `Wybrane (${count})`;
    favoritesOnlyButton.setAttribute("aria-pressed", String(favoritesOnly));
    clearFavoritesButton.hidden = count === 0;
}

function updateAuthUI() {
    if (currentUser) {
        const label = currentUserName || currentUser.email;
        authStatus.textContent = isAdminUser ? `Admin: ${label}` : `Zalogowano: ${label}`;
        openAuthButton.hidden = true;
        logoutButton.hidden = false;
        myLoansButton.hidden = false;
        myLoansButton.textContent = `Moje wypożyczenia (${activeLoansByBookId.size})`;
        myLoansButton.setAttribute("aria-pressed", String(myLoansOnly));

        if (returnAllMyLoansButton) {
            returnAllMyLoansButton.hidden = !(myLoansOnly && activeLoansByBookId.size > 0);
            returnAllMyLoansButton.disabled = bulkReturning;
            returnAllMyLoansButton.textContent = bulkReturning
                ? "Zwracanie..."
                : `Zwróć wszystkie na raz (${activeLoansByBookId.size})`;
        }

        if (openCoordinatorButton) {
            openCoordinatorButton.hidden = !isAdminUser;
            openCoordinatorButton.textContent = `Panel koordynatora (${adminLoans.length})`;
        }
    } else {
        authStatus.textContent = "Gość (tylko przeglądanie)";
        openAuthButton.hidden = false;
        logoutButton.hidden = true;
        myLoansButton.hidden = true;
        if (returnAllMyLoansButton) returnAllMyLoansButton.hidden = true;
        if (openCoordinatorButton) openCoordinatorButton.hidden = true;
        myLoansOnly = false;
        isAdminUser = false;
        currentUserName = "";
        userDefaultMethodologies = [];
        hasAppliedDefaultMethodologies = false;
        myActiveLoans = [];
        adminLoans = [];
        adminHistory = [];
        adminReports = [];
        adminUsers = [];
        borrowersByBookId.clear();
        coordinatorSelectedBorrowerKey = "";
        closeCoordinatorModal();
    }
}

function applyDefaultMethodologiesIfNeeded() {
    const urlParams = new URLSearchParams(window.location.search);
    if (
        !urlParams.has("met") &&
        currentUser &&
        userDefaultMethodologies.length > 0 &&
        !hasAppliedDefaultMethodologies
    ) {
        setSelectedValues(".methodology-checkbox", userDefaultMethodologies);
        hasAppliedDefaultMethodologies = true;
    }
}

// ==========================================
// AUTH MODAL + RECOVERY
// ==========================================

function setAuthMode(register) {
    isRegisterMode = register;
    authError.hidden = true;
    authError.textContent = "";

    if (register) {
        authDialogTitle.textContent = "Rejestracja";
        authDialogHint.textContent = "Podaj imię i nazwisko, aby w biblioteczce było wiadomo, kto wypożyczył książkę.";
        if (authFullnameField) authFullnameField.hidden = false;
        authSubmit.textContent = "Utwórz konto";
        toggleAuthModeButton.textContent = "Mam już konto — zaloguj";
        authPasswordInput.setAttribute("autocomplete", "new-password");
    } else {
        authDialogTitle.textContent = "Logowanie";
        authDialogHint.textContent = "Zaloguj się, aby wypożyczać i oddawać książki.";
        if (authFullnameField) authFullnameField.hidden = true;
        authSubmit.textContent = "Zaloguj się";
        toggleAuthModeButton.textContent = "Nie mam konta — zarejestruj";
        authPasswordInput.setAttribute("autocomplete", "current-password");
    }
}

function openAuthModal(register = false) {
    setAuthMode(register);
    if (!hasSupabaseConfig()) {
        authError.textContent = "Brak konfiguracji Supabase w js/supabase-config.js.";
        authError.hidden = false;
    }
    typeof authDialog.showModal === "function" ? authDialog.showModal() : authDialog.setAttribute("open", "");
}

function closeAuthModal() {
    authDialog.open && typeof authDialog.close === "function" ? authDialog.close() : authDialog.removeAttribute("open");
}

function openRecoveryModal() {
    if (!recoveryDialog) return;
    recoveryError.hidden = true;
    recoveryError.textContent = "";
    recoveryPasswordInput.value = "";
    recoveryPasswordConfirmInput.value = "";
    typeof recoveryDialog.showModal === "function" ? recoveryDialog.showModal() : recoveryDialog.setAttribute("open", "");
}

function closeRecoveryModal() {
    if (!recoveryDialog) return;
    recoveryDialog.open && typeof recoveryDialog.close === "function" ? recoveryDialog.close() : recoveryDialog.removeAttribute("open");
}

// ==========================================
// MODAL ZGŁOSZEŃ
// ==========================================

function populateReportBookSelect(preselectedBookId = null) {
    if (!reportBookSelect) return;
    const query = normalizeText(reportBookSearch?.value || "");

    const filtered = catalogBooksCache
        .filter(b => b.id !== undefined && b.id !== null)
        .filter(b => !query || normalizeText(`${b.title || ""} ${b.author || ""}`).includes(query))
        .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "pl"));

    reportBookSelect.innerHTML = "";
    filtered.slice(0, 120).forEach(book => {
        const opt = document.createElement("option");
        opt.value = String(book.id);
        opt.textContent = book.author ? `${book.title} — ${book.author}` : book.title;
        reportBookSelect.appendChild(opt);
    });

    if (preselectedBookId && [...reportBookSelect.options].some(o => o.value === String(preselectedBookId))) {
        reportBookSelect.value = String(preselectedBookId);
    }
}

function openReportModal(preselectedBookId = null) {
    if (!reportDialog) return;
    if (!currentUser) {
        showToast("Zaloguj się, aby wysłać zgłoszenie.", "error");
        openAuthModal(false);
        return;
    }
    if (reportBookSearch) reportBookSearch.value = "";
    if (reportDescription) reportDescription.value = "";
    if (reportFeedback) reportFeedback.textContent = "";
    populateReportBookSelect(preselectedBookId);
    typeof reportDialog.showModal === "function" ? reportDialog.showModal() : reportDialog.setAttribute("open", "");
}

function closeReportModal() {
    if (!reportDialog) return;
    reportDialog.open && typeof reportDialog.close === "function" ? reportDialog.close() : reportDialog.removeAttribute("open");
}

// ==========================================
// PANEL KOORDYNATORA
// ==========================================

function setCoordinatorSubtab(subtabName) {
    document.querySelectorAll("[data-coord-subtab]").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.coordSubtab === subtabName);
    });
    const booksBox = document.getElementById("coord-subtab-books");
    const reportsBox = document.getElementById("coord-subtab-reports");
    if (booksBox) booksBox.hidden = subtabName !== "books";
    if (reportsBox) reportsBox.hidden = subtabName !== "reports";
    if (subtabName === "reports") loadAdminReports();
}

function setCoordinatorTab(tabName) {
    document.querySelectorAll(".coord-tab").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.coordTab === tabName);
    });
    document.querySelectorAll(".coord-tabpanel").forEach(panel => {
        panel.hidden = panel.id !== `coord-tab-${tabName}`;
    });
    if (tabName === "loans") renderManualLoanBookResults();
    if (tabName === "catalog") {
        populateCoordinatorBookSelect();
        renderBookFormCheckboxes();
        updateCoordBookLoansPreview(coordBookSelect?.value || "");
        setCoordinatorSubtab("books");
    }
    if (tabName === "history") loadAdminHistory();
    if (tabName === "users") loadAdminUsers();
}

function openCoordinatorModal() {
    if (!coordinatorDialog || !currentUser || !isAdminUser) return;
    renderCoordinatorStats();
    renderActivityFeed();
    renderManualLoanBookResults();
    populateCoordinatorBookSelect();
    renderBookFormCheckboxes();
    updateCoordBookLoansPreview(coordBookSelect?.value || "");
    renderCoordinatorModal();
    typeof coordinatorDialog.showModal === "function" ? coordinatorDialog.showModal() : coordinatorDialog.setAttribute("open", "");
}

function closeCoordinatorModal() {
    if (!coordinatorDialog || !coordinatorDialog.open) return;
    typeof coordinatorDialog.close === "function" ? coordinatorDialog.close() : coordinatorDialog.removeAttribute("open");
}

function formatDaysLabel(days) {
    if (days <= 0) return "dzisiaj";
    if (days === 1) return "1 dzień";
    if (days >= 180) return `${days} dni (6+ mies.)`;
    if (days >= 90) return `${days} dni (3+ mies.)`;
    return `${days} dni`;
}

function getLoanBorrowerLabel(loan) {
    return (loan.borrower_name || loan.borrower_email || loan.user_id || "").trim();
}

function getBorrowerKey(loan) {
    return loan.user_id || `manual:${getLoanBorrowerLabel(loan)}`;
}

function rebuildBorrowersMap() {
    borrowersByBookId.clear();
    adminLoans.forEach(loan => {
        const list = borrowersByBookId.get(loan.book_id) || [];
        list.push({
            name: getLoanBorrowerLabel(loan),
            isManual: Boolean(loan.is_manual),
            days: Number(loan.days_borrowed ?? 0)
        });
        borrowersByBookId.set(loan.book_id, list);
    });
}

function renderCoordinatorStats() {
    if (!coordinatorStatsElement) return;
    const totalActive = adminLoans.length;
    const manualCount = adminLoans.filter(l => l.is_manual).length;
    const thirtyPlusCount = adminLoans.filter(l => Number(l.days_borrowed ?? 0) >= 30).length;
    const openReportsCount = adminReports.filter(r => r.status !== "resolved").length;

    coordinatorStatsElement.innerHTML = "";
    const cards = [
        { label: "Aktywne wypożyczenia", value: totalActive, alert: false },
        { label: "Wpisy „na kartkę”", value: manualCount, alert: false },
        { label: "30+ dni", value: thirtyPlusCount, alert: thirtyPlusCount > 0 },
        { label: "Otwarte zgłoszenia", value: openReportsCount, alert: openReportsCount > 0 }
    ];

    cards.forEach(c => {
        const card = document.createElement("div");
        card.className = `coord-stat-card${c.alert ? " is-alert" : ""}`;
        const label = document.createElement("div");
        label.className = "coord-stat-label";
        label.textContent = c.label;
        const val = document.createElement("div");
        val.className = "coord-stat-value";
        val.textContent = String(c.value);
        card.append(label, val);
        coordinatorStatsElement.appendChild(card);
    });
}

function renderActivityFeed() {
    if (!coordActivityFeed) return;
    coordActivityFeed.innerHTML = "";

    const recent = [...adminLoans]
        .sort((a, b) => new Date(b.borrowed_at || 0) - new Date(a.borrowed_at || 0))
        .slice(0, 4);

    recent.forEach(item => {
        const pill = document.createElement("span");
        pill.className = "coord-activity-pill";
        const dateStr = item.borrowed_at ? new Date(item.borrowed_at).toLocaleDateString("pl-PL") : "";
        pill.textContent = `Ostatnio: ${getLoanBorrowerLabel(item)} → ${item.book_title || `#${item.book_id}`} (${dateStr})`;
        coordActivityFeed.appendChild(pill);
    });
}

function matchesCoordinatorFilters(loan) {
    const days = Number(loan.days_borrowed ?? 0);
    if (coordinatorMinDays > 0 && days < coordinatorMinDays) return false;
    if (coordinatorSelectedBorrowerKey && getBorrowerKey(loan) !== coordinatorSelectedBorrowerKey) return false;

    const q = normalizeText(coordinatorSearchQuery);
    if (!q) return true;

    const haystack = normalizeText(
        `${loan.book_title || ""} ${loan.borrower_name || ""} ${loan.borrower_email || ""} ${loan.manual_note || ""}`
    );
    return haystack.includes(q);
}

function createLoanRow(loan, isOwn) {
    const days = Number(loan.days_borrowed ?? 0);
    const isLong = days >= 30;

    const row = document.createElement("div");
    row.className = `coord-loan-row${isLong ? " is-overdue" : ""}`;

    const info = document.createElement("span");
    const dateStr = loan.borrowed_at ? new Date(loan.borrowed_at).toLocaleDateString("pl-PL") : "";
    const who = isOwn ? `Ty (${getLoanBorrowerLabel(loan)})` : getLoanBorrowerLabel(loan);
    const emailHint = !loan.is_manual && !isOwn && loan.borrower_email && loan.borrower_name
        ? ` <${loan.borrower_email}>`
        : "";
    const noteHint = loan.manual_note ? ` [${loan.manual_note}]` : "";

    info.textContent = `${loan.book_title || `Książka #${loan.book_id}`} — ${who}${emailHint}${noteHint} · od ${dateStr} (${formatDaysLabel(days)})`;

    if (loan.is_manual) {
        const badge = document.createElement("span");
        badge.className = "coord-badge";
        badge.textContent = "na kartkę";
        info.appendChild(badge);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "loan-button loan-button-return";
    btn.textContent = "Oznacz zwrot";
    btn.addEventListener("click", () => returnLoanById(loan.loan_id, loan.book_id));

    row.append(info, btn);
    return row;
}

function renderCoordinatorModal() {
    if (!coordinatorContent || !coordinatorBorrowersSummary || !currentUser || !isAdminUser) return;

    renderCoordinatorStats();
    renderActivityFeed();

    const filtered = adminLoans.filter(matchesCoordinatorFilters);
    const ownLoans = filtered.filter(l => l.user_id && l.user_id === currentUser.id);
    const othersLoans = filtered.filter(l => !l.user_id || l.user_id !== currentUser.id);

    const countsByBorrower = new Map();
    adminLoans.forEach(loan => {
        const key = getBorrowerKey(loan);
        const current = countsByBorrower.get(key) || {
            key,
            label: loan.user_id === currentUser.id
                ? `Ty (${getLoanBorrowerLabel(loan)})`
                : `${getLoanBorrowerLabel(loan)}${loan.is_manual ? " [kartka]" : ""}`,
            count: 0,
            maxDays: 0
        };
        current.count += 1;
        current.maxDays = Math.max(current.maxDays, Number(loan.days_borrowed ?? 0));
        countsByBorrower.set(key, current);
    });

    coordinatorBorrowersSummary.innerHTML = "";
    [...countsByBorrower.values()]
        .sort((a, b) => b.count - a.count)
        .forEach(person => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "pill-button";
            const active = coordinatorSelectedBorrowerKey === person.key;
            chip.setAttribute("aria-pressed", String(active));
            chip.textContent = `${person.label}: ${person.count}${person.maxDays >= 30 ? " (30+)" : ""}`;
            chip.addEventListener("click", () => {
                coordinatorSelectedBorrowerKey = active ? "" : person.key;
                renderCoordinatorModal();
            });
            coordinatorBorrowersSummary.appendChild(chip);
        });

    if (coordinatorClearPersonButton) coordinatorClearPersonButton.hidden = !coordinatorSelectedBorrowerKey;
    if (coordinatorCopyReminderButton) coordinatorCopyReminderButton.hidden = !coordinatorSelectedBorrowerKey;
    if (coordinatorReturnPersonButton) coordinatorReturnPersonButton.hidden = !coordinatorSelectedBorrowerKey;
    if (coordinatorReturnAllButton) coordinatorReturnAllButton.disabled = adminLoans.length === 0;

    coordinatorContent.innerHTML = "";

    const ownSection = document.createElement("div");
    const ownTitle = document.createElement("h3");
    ownTitle.textContent = `Moje wypożyczenia (${ownLoans.length})`;
    ownSection.appendChild(ownTitle);

    const ownList = document.createElement("div");
    ownList.style.display = "grid";
    ownList.style.gap = "8px";
    if (ownLoans.length === 0) {
        const emptyOwn = document.createElement("p");
        emptyOwn.className = "auth-hint";
        emptyOwn.textContent = "Brak własnych wypożyczeń pasujących do filtrów.";
        ownList.appendChild(emptyOwn);
    } else {
        ownLoans.forEach(loan => ownList.appendChild(createLoanRow(loan, true)));
    }
    ownSection.appendChild(ownList);

    const othersSection = document.createElement("div");
    const othersTitle = document.createElement("h3");
    othersTitle.textContent = `Pozostałe wypożyczenia (${othersLoans.length})`;
    othersSection.appendChild(othersTitle);

    const othersList = document.createElement("div");
    othersList.style.display = "grid";
    othersList.style.gap = "8px";
    if (othersLoans.length === 0) {
        const emptyOthers = document.createElement("p");
        emptyOthers.className = "auth-hint";
        emptyOthers.textContent = "Brak wypożyczeń innych osób pasujących do filtrów.";
        othersList.appendChild(emptyOthers);
    } else {
        othersLoans.forEach(loan => othersList.appendChild(createLoanRow(loan, false)));
    }
    othersSection.appendChild(othersList);

    coordinatorContent.append(ownSection, othersSection);
}

async function adminReturnSelectedPerson() {
    if (!coordinatorSelectedBorrowerKey || !isAdminUser) return;
    const sb = getSupabase();
    if (!sb) return;

    const targetLoans = adminLoans.filter(l => getBorrowerKey(l) === coordinatorSelectedBorrowerKey);
    if (targetLoans.length === 0) return;

    const personName = getLoanBorrowerLabel(targetLoans[0]);
    const ok = await askConfirm(
        "Zbiorczy zwrot osoby",
        `Oznaczyć zwrot wszystkich aktywnych wypożyczeń (${targetLoans.length}) dla: ${personName}?`
    );
    if (!ok) return;

    const ids = targetLoans.map(l => l.loan_id);
    const { error } = await sb.from("loans").update({ returned_at: new Date().toISOString() }).in("id", ids);

    if (error) {
        showToast("Nie udało się zwrócić książek tej osoby.", "error");
        return;
    }

    coordinatorSelectedBorrowerKey = "";
    showToast(`Zwrócono ${ids.length} wypożyczeń (${personName}).`, "success");
    await refreshAllData();
}

async function adminReturnAllLoans() {
    if (!isAdminUser || adminLoans.length === 0) return;
    const sb = getSupabase();
    if (!sb) return;

    const ok = await askConfirm(
        "Zwrot WSZYSTKICH wypożyczeń",
        `Czy na pewno chcesz oznaczyć zwrot wszystkich ${adminLoans.length} aktywnych wypożyczeń u wszystkich osób?`
    );
    if (!ok) return;

    const ids = adminLoans.map(l => l.loan_id);
    const { error } = await sb.from("loans").update({ returned_at: new Date().toISOString() }).in("id", ids);

    if (error) {
        showToast("Nie udało się zwrócić wszystkich wypożyczeń.", "error");
        return;
    }

    coordinatorSelectedBorrowerKey = "";
    showToast(`Zwrócono ${ids.length} wypożyczeń.`, "success");
    await refreshAllData();
}

async function loadAdminHistory() {
    if (!coordHistoryList || !isAdminUser) return;
    const sb = getSupabase();
    if (!sb) return;

    coordHistoryList.innerHTML = `<p class="auth-hint">Ładowanie historii...</p>`;
    const { data, error } = await sb.rpc("get_admin_loan_history", { p_limit: 300 });
    if (error) {
        coordHistoryList.innerHTML = `<p class="auth-hint">Nie udało się pobrać historii wypożyczeń.</p>`;
        return;
    }

    adminHistory = Array.isArray(data) ? data : [];
    renderAdminHistory();
}

function renderAdminHistory() {
    if (!coordHistoryList) return;
    const q = normalizeText(historySearchQuery);
    const mode = historyStatusFilter;

    const filtered = adminHistory.filter(item => {
        const isReturned = Boolean(item.returned_at);
        if (mode === "active" && isReturned) return false;
        if (mode === "returned" && !isReturned) return false;
        if (mode === "manual" && !item.is_manual) return false;
        if (!q) return true;
        return normalizeText(
            `${item.book_title || ""} ${item.borrower_name || ""} ${item.borrower_email || ""} ${item.manual_note || ""}`
        ).includes(q);
    });

    coordHistoryList.innerHTML = "";
    if (filtered.length === 0) {
        const p = document.createElement("p");
        p.className = "auth-hint";
        p.textContent = "Brak wpisów w historii pasujących do filtrów.";
        coordHistoryList.appendChild(p);
        return;
    }

    filtered.forEach(item => {
        const row = document.createElement("div");
        row.className = "coord-history-row";

        const left = document.createElement("span");
        const borrowedDate = item.borrowed_at ? new Date(item.borrowed_at).toLocaleDateString("pl-PL") : "—";
        const returnedDate = item.returned_at ? new Date(item.returned_at).toLocaleDateString("pl-PL") : null;
        const note = item.manual_note ? ` [${item.manual_note}]` : "";
        left.textContent = `${item.book_title} — ${item.borrower_name}${note} · wyp.: ${borrowedDate}${returnedDate ? ` · zwr.: ${returnedDate}` : ""} (${formatDaysLabel(Number(item.days_total ?? 0))})`;

        const right = document.createElement("div");
        const statusBadge = document.createElement("span");
        statusBadge.className = `coord-badge${item.returned_at ? " coord-badge-returned" : ""}`;
        statusBadge.textContent = item.returned_at ? "zwrócone" : "aktywne";
        right.appendChild(statusBadge);

        if (item.is_manual) {
            const manualBadge = document.createElement("span");
            manualBadge.className = "coord-badge";
            manualBadge.textContent = "na kartkę";
            right.appendChild(manualBadge);
        }

        row.append(left, right);
        coordHistoryList.appendChild(row);
    });
}

async function loadAdminReports() {
    if (!coordReportsList || !isAdminUser) return;
    const sb = getSupabase();
    if (!sb) return;

    coordReportsList.innerHTML = `<p class="auth-hint">Ładowanie zgłoszeń...</p>`;
    const { data, error } = await sb
        .from("book_reports")
        .select("id, book_id, report_type, description, status, created_at, books(title, author)")
        .order("created_at", { ascending: false })
        .limit(200);

    if (error) {
        coordReportsList.innerHTML = `<p class="auth-hint">Brak tabeli zgłoszeń lub brak uprawnień (${error.message}).</p>`;
        return;
    }

    adminReports = Array.isArray(data) ? data : [];
    renderCoordinatorStats();
    renderAdminReports();
}

function renderAdminReports() {
    if (!coordReportsList) return;
    coordReportsList.innerHTML = "";

    const visibleReports = adminReports.filter(rep => {
        if (reportsStatusFilter === "open") return rep.status !== "resolved";
        if (reportsStatusFilter === "resolved") return rep.status === "resolved";
        return true;
    });

    if (visibleReports.length === 0) {
        const p = document.createElement("p");
        p.className = "auth-hint";
        p.textContent = "Brak zgłoszeń dla wybranego filtra.";
        coordReportsList.appendChild(p);
        return;
    }

    const typeLabels = {
        damage: "Uszkodzenie",
        missing: "Brak na półce",
        lost: "Zgubienie",
        other: "Uwaga"
    };

    visibleReports.forEach(rep => {
        const row = document.createElement("div");
        row.className = "coord-history-row";

        const info = document.createElement("div");
        const title = rep.books?.title || `Książka #${rep.book_id}`;
        const author = rep.books?.author ? ` (${rep.books.author})` : "";
        const dateStr = rep.created_at ? new Date(rep.created_at).toLocaleDateString("pl-PL") : "";
        info.textContent = `[${typeLabels[rep.report_type] || rep.report_type}] ${title}${author} — ${rep.description} (${dateStr})`;

        const actions = document.createElement("div");
        const statusBadge = document.createElement("span");
        statusBadge.className = `coord-badge${rep.status === "resolved" ? " coord-badge-returned" : ""}`;
        statusBadge.textContent = rep.status === "resolved" ? "rozwiązane" : "otwarte";
        actions.appendChild(statusBadge);

        if (rep.status !== "resolved") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "loan-button loan-button-return";
            btn.style.marginLeft = "8px";
            btn.textContent = "Oznacz jako rozwiązane";
            btn.addEventListener("click", async () => {
                const sb = getSupabase();
                if (!sb) return;
                const { error } = await sb.from("book_reports").update({ status: "resolved" }).eq("id", rep.id);
                if (error) {
                    showToast("Nie udało się zaktualizować zgłoszenia.", "error");
                    return;
                }
                showToast("Zgłoszenie oznaczone jako rozwiązane.", "success");
                await loadAdminReports();
            });
            actions.appendChild(btn);
        }

        row.append(info, actions);
        coordReportsList.appendChild(row);
    });
}

// ==========================================
// ZAKŁADKA: UŻYTKOWNICY (IMIĘ/NAZWISKO + METODYKI)
// ==========================================

async function loadAdminUsers() {
    if (!coordUsersList || !isAdminUser) return;
    const sb = getSupabase();
    if (!sb) return;

    coordUsersList.innerHTML = `<p class="auth-hint">Ładowanie użytkowników...</p>`;
    const { data, error } = await sb.rpc("get_admin_profiles");

    if (error) {
        coordUsersList.innerHTML = `<p class="auth-hint">Nie udało się pobrać listy użytkowników (${error.message}).</p>`;
        return;
    }

    adminUsers = Array.isArray(data) ? data : [];
    renderAdminUsers();
}

function renderAdminUsers() {
    if (!coordUsersList) return;
    const q = normalizeText(coordUsersSearchQuery);

    const filtered = adminUsers.filter(u => {
        if (!q) return true;
        return normalizeText(`${u.full_name || ""} ${u.email || ""} ${u.role || ""}`).includes(q);
    });

    coordUsersList.innerHTML = "";
    if (filtered.length === 0) {
        const p = document.createElement("p");
        p.className = "auth-hint";
        p.textContent = "Brak użytkowników pasujących do wyszukiwania.";
        coordUsersList.appendChild(p);
        return;
    }

    const allMets = getMethodologies();

    filtered.forEach(user => {
        const card = document.createElement("div");
        card.className = "coord-history-row";
        card.style.flexDirection = "column";
        card.style.alignItems = "stretch";
        card.style.gap = "10px";

        const header = document.createElement("div");
        header.style.display = "flex";
        header.style.justifyContent = "space-between";
        header.style.alignItems = "center";
        header.style.gap = "8px";
        header.style.flexWrap = "wrap";

        const title = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = user.full_name || user.email || user.user_id;
        title.appendChild(strong);
        if (user.email) {
            const mail = document.createElement("span");
            mail.className = "auth-hint";
            mail.textContent = ` (${user.email})`;
            title.appendChild(mail);
        }

        const roleBadge = document.createElement("span");
        roleBadge.className = "coord-badge";
        roleBadge.textContent = user.role === "admin" ? "admin" : "member";

        header.append(title, roleBadge);

        const nameField = document.createElement("label");
        nameField.className = "auth-field";
        const nameLabel = document.createElement("span");
        nameLabel.textContent = "Imię i nazwisko";
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.value = user.full_name || "";
        nameInput.placeholder = "np. Jan Kowalski";
        nameField.append(nameLabel, nameInput);

        const grid = document.createElement("div");
        grid.className = "coord-checkbox-grid";

        const activeSet = new Set((user.default_methodologies || []).map(normalizeMethodology));
        const checkboxes = [];

        allMets.forEach(m => {
            const label = document.createElement("label");
            label.className = "coord-checkbox-item";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = m;
            cb.checked = activeSet.has(m);
            checkboxes.push(cb);
            const span = document.createElement("span");
            span.textContent = getMethodologyName(m);
            label.append(cb, span);
            grid.appendChild(label);
        });

        const footer = document.createElement("div");
        footer.style.display = "flex";
        footer.style.alignItems = "center";
        footer.style.gap = "10px";

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "load-more-button";
        saveBtn.textContent = "Zapisz zmiany";

        const feedback = document.createElement("span");
        feedback.className = "auth-hint";

        saveBtn.addEventListener("click", async () => {
            const sb = getSupabase();
            if (!sb || !isAdminUser) return;

            const nextName = nameInput.value.trim();
            const selected = checkboxes.filter(cb => cb.checked).map(cb => cb.value);
            saveBtn.disabled = true;
            feedback.textContent = "Zapisywanie...";

            const { data, error } = await sb.rpc("admin_update_user_profile", {
                p_user_id: user.user_id,
                p_full_name: nextName,
                p_methodologies: selected
            });

            saveBtn.disabled = false;
            if (error) {
                feedback.textContent = error.message || "Błąd zapisu.";
                showToast("Nie udało się zapisać danych użytkownika.", "error");
                return;
            }

            const updated = Array.isArray(data) ? data[0] : data;
            user.full_name = updated?.full_name ?? nextName;
            user.default_methodologies = Array.isArray(updated?.default_methodologies)
                ? updated.default_methodologies
                : selected;
            strong.textContent = user.full_name || user.email || user.user_id;
            feedback.textContent = "Zapisano.";
            showToast(`Zapisano profil: ${strong.textContent}`, "success");

            if (currentUser && user.user_id === currentUser.id) {
                currentUserName = user.full_name;
                userDefaultMethodologies = user.default_methodologies.map(normalizeMethodology);
                hasAppliedDefaultMethodologies = true;
                setSelectedValues(".methodology-checkbox", userDefaultMethodologies);
                visibleLimit = BOOKS_PAGE_SIZE;
                updateAuthUI();
                updateFilterSummary();
                updateCatalog();
            }
        });

        footer.append(saveBtn, feedback);
        card.append(header, nameField, grid, footer);
        coordUsersList.appendChild(card);
    });
}

function renderManualLoanBookResults() {
    if (!manualLoanBookResults) return;
    const query = normalizeText(manualLoanBookSearch?.value || "");
    const selectedId = manualLoanBookIdInput?.value || "";

    const availableBooks = catalogBooksCache
        .filter(b => getBookAvailableQuantity(b) > 0)
        .filter(b => !query || normalizeText(`${b.title || ""} ${b.author || ""}`).includes(query))
        .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "pl"));

    const toShow = availableBooks.slice(0, 25);
    manualLoanBookResults.innerHTML = "";

    if (toShow.length === 0) {
        const p = document.createElement("p");
        p.className = "auth-hint";
        p.textContent = "Brak dostępnych książek pasujących do wyszukiwania.";
        manualLoanBookResults.appendChild(p);
        return;
    }

    toShow.forEach(book => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `coord-search-item${String(book.id) === selectedId ? " is-selected" : ""}`;
        const avail = getBookAvailableQuantity(book);
        const author = book.author ? ` — ${book.author}` : "";

        const left = document.createElement("span");
        left.textContent = `${book.title}${author}`;

        const right = document.createElement("span");
        right.className = "coord-badge";
        right.textContent = `wolne: ${avail}/${book.quantity}`;

        btn.append(left, right);
        btn.addEventListener("click", () => {
            manualLoanBookIdInput.value = String(book.id);
            manualLoanSelectedInfo.textContent = `Wybrano: ${book.title}${author} (wolne: ${avail}/${book.quantity})`;
            renderManualLoanBookResults();
        });
        manualLoanBookResults.appendChild(btn);
    });
}

function renderBookFormCheckboxes(selectedMethodologies = [], selectedCategories = []) {
    if (coordBookMethodologiesList) {
        const metSet = new Set(selectedMethodologies.map(normalizeMethodology));
        coordBookMethodologiesList.innerHTML = "";
        getMethodologies().forEach(m => {
            const label = document.createElement("label");
            label.className = "coord-checkbox-item";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = m;
            cb.className = "coord-book-met-checkbox";
            cb.checked = metSet.has(m);
            const span = document.createElement("span");
            span.textContent = getMethodologyName(m);
            label.append(cb, span);
            coordBookMethodologiesList.appendChild(label);
        });
    }

    if (coordBookCategoriesList) {
        const catSet = new Set(selectedCategories);
        coordBookCategoriesList.innerHTML = "";
        getCategories().forEach(c => {
            const label = document.createElement("label");
            label.className = "coord-checkbox-item";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = c;
            cb.className = "coord-book-cat-checkbox";
            cb.checked = catSet.has(c);
            const span = document.createElement("span");
            span.textContent = c;
            label.append(cb, span);
            coordBookCategoriesList.appendChild(label);
        });
    }
}

function populateCoordinatorBookSelect() {
    if (!coordBookSelect) return;
    const prev = coordBookSelect.value;
    const filter = normalizeText(coordBookFilterInput?.value || "");

    coordBookSelect.innerHTML = `<option value="">+ Nowa pozycja książkowa</option>`;
    [...catalogBooksCache]
        .filter(book => book.id && (!filter || normalizeText(`${book.title || ""} ${book.author || ""}`).includes(filter)))
        .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "pl"))
        .forEach(book => {
            const opt = document.createElement("option");
            opt.value = String(book.id);
            opt.textContent = `${book.title}${book.author ? ` — ${book.author}` : " — [brak autora]"}`;
            coordBookSelect.appendChild(opt);
        });

    if (prev && [...coordBookSelect.options].some(o => o.value === prev)) {
        coordBookSelect.value = prev;
    }
}

function updateCoordBookLoansPreview(bookId) {
    if (!coordBookLoansPreview) return;
    if (!bookId) {
        coordBookLoansPreview.textContent = "Tryb dodawania nowej pozycji do katalogu.";
        return;
    }
    const book = catalogBooksCache.find(b => String(b.id) === String(bookId));
    const loans = adminLoans.filter(l => String(l.book_id) === String(bookId));
    if (!book) {
        coordBookLoansPreview.textContent = "";
        return;
    }
    const avail = getBookAvailableQuantity(book);
    if (loans.length === 0) {
        coordBookLoansPreview.textContent = `Dostępne: ${avail}/${book.quantity} · Brak aktywnych wypożyczeń.`;
    } else {
        const names = loans.map(l => `${getLoanBorrowerLabel(l)} (${formatDaysLabel(Number(l.days_borrowed ?? 0))})`).join(", ");
        coordBookLoansPreview.textContent = `Dostępne: ${avail}/${book.quantity} · Wypożyczone przez: ${names}`;
    }
}

function fillBookFormFromId(bookId) {
    if (!bookId) {
        coordBookTitleInput.value = "";
        coordBookAuthorInput.value = "";
        coordBookQuantityInput.value = "1";
        coordBookCategoriesCustomInput.value = "";
        renderBookFormCheckboxes([], []);
        coordBookSubmit.textContent = "Dodaj książkę";
        updateCoordBookLoansPreview("");
        return;
    }
    const book = catalogBooksCache.find(b => String(b.id) === String(bookId));
    if (!book) return;

    coordBookTitleInput.value = book.title || "";
    coordBookAuthorInput.value = book.author || "";
    coordBookQuantityInput.value = String(book.quantity || 1);
    coordBookCategoriesCustomInput.value = "";
    renderBookFormCheckboxes(getBookMethodologies(book), getBookCategories(book));
    coordBookSubmit.textContent = "Zapisz zmiany w książce";
    updateCoordBookLoansPreview(bookId);
}

function downloadCsv(filename, header, rows) {
    const escapeCsv = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;
    const lines = [header.map(escapeCsv).join(";"), ...rows.map(r => r.map(escapeCsv).join(";"))];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function exportLoansCsv() {
    const rows = adminLoans.filter(matchesCoordinatorFilters);
    downloadCsv(
        `wypozyczenia-zhp-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Książka", "Typ", "Osoba", "E-mail", "Notatka", "Data wypożyczenia", "Dni"],
        rows.map(loan => [
            loan.book_title || `Książka #${loan.book_id}`,
            loan.is_manual ? "na kartkę" : "konto",
            loan.borrower_name || "",
            loan.borrower_email || "",
            loan.manual_note || "",
            loan.borrowed_at ? new Date(loan.borrowed_at).toLocaleDateString("pl-PL") : "",
            Number(loan.days_borrowed ?? 0)
        ])
    );
    showToast("Wyeksportowano aktywne wypożyczenia do CSV.", "success");
}

function exportCatalogCsv() {
    downloadCsv(
        `katalog-zhp-${new Date().toISOString().slice(0, 10)}.csv`,
        ["ID", "Tytuł", "Autor", "Razem", "Dostępne", "Metodyki", "Kategorie"],
        catalogBooksCache.map(book => [
            book.id ?? "",
            book.title || "",
            book.author || "",
            Number(book.quantity) || 0,
            getBookAvailableQuantity(book),
            getBookMethodologies(book).map(getMethodologyName).join(" | "),
            getBookCategories(book).join(" | ")
        ])
    );
    showToast("Wyeksportowano katalog do CSV.", "success");
}

async function copyBorrowerReminder() {
    if (!coordinatorSelectedBorrowerKey) return;
    const loans = adminLoans.filter(l => getBorrowerKey(l) === coordinatorSelectedBorrowerKey);
    if (loans.length === 0) return;

    const person = getLoanBorrowerLabel(loans[0]);
    const listText = loans
        .map(l => `- ${l.book_title || `Książka #${l.book_id}`} (${formatDaysLabel(Number(l.days_borrowed ?? 0))})`)
        .join("\n");
    const msg = `Czuwaj ${person}! Przypominam o zwrocie książek z biblioteczki Hufca:\n${listText}\nDaj znać, kiedy będziesz mógł/mogła je oddać.`;

    try {
        await navigator.clipboard.writeText(msg);
        showToast("Skopiowano treść przypomnienia.", "success");
    } catch {
        showToast("Nie udało się skopiować do schowka.", "error");
    }
}

// ==========================================
// DANE I OPERACJE SUPABASE
// ==========================================

async function loadActiveLoans() {
    activeLoansByBookId.clear();
    myActiveLoans = [];
    isAdminUser = false;
    currentUserName = "";
    userDefaultMethodologies = [];
    adminLoans = [];
    borrowersByBookId.clear();

    if (!currentUser) {
        updateAuthUI();
        return;
    }

    const sb = getSupabase();
    if (!sb) {
        updateAuthUI();
        return;
    }

    const { data: profile } = await sb
        .from("profiles")
        .select("role, full_name, default_methodologies")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    isAdminUser = profile?.role === "admin";
    currentUserName = (profile?.full_name || currentUser.user_metadata?.full_name || "").trim();
    userDefaultMethodologies = Array.isArray(profile?.default_methodologies)
        ? profile.default_methodologies.map(normalizeMethodology)
        : [];

    const { data, error } = await sb
        .from("loans")
        .select("id, book_id, borrowed_at")
        .eq("user_id", currentUser.id)
        .is("returned_at", null);

    if (!error && Array.isArray(data)) {
        myActiveLoans = data;
        data.forEach(loan => activeLoansByBookId.set(loan.book_id, loan.id));
    }

    if (isAdminUser) {
        const { data: allLoans, error: rpcError } = await sb.rpc("get_admin_loans");
        if (!rpcError && Array.isArray(allLoans)) {
            adminLoans = allLoans;
            rebuildBorrowersMap();
        }
    }

    updateAuthUI();
    if (coordinatorDialog?.open) {
        renderManualLoanBookResults();
        updateCoordBookLoansPreview(coordBookSelect?.value || "");
        renderCoordinatorModal();
    }
}

async function refreshAllData() {
    const books = await loadBooks();
    catalogBooksCache = Array.isArray(books) ? books : [];
    populateCategories();
    await loadActiveLoans();
    renderManualLoanBookResults();
    populateCoordinatorBookSelect();
    updateCoordBookLoansPreview(coordBookSelect?.value || "");
    updateFilterSummary();
    updateCatalog();
}

async function borrowBook(bookId) {
    const sb = getSupabase();
    if (!sb || !currentUser || busyBookId !== null) return;

    busyBookId = bookId;
    updateCatalog();
    const { error } = await sb.from("loans").insert({ book_id: bookId, user_id: currentUser.id });
    busyBookId = null;

    if (error) {
        showToast("Nie udało się wypożyczyć książki.", "error");
        return;
    }
    showToast("Wypożyczono książkę.", "success");
    await refreshAllData();
}

async function returnLoanById(loanId, bookId) {
    const sb = getSupabase();
    if (!sb || !currentUser || !loanId || busyBookId !== null) return;

    busyBookId = bookId;
    updateCatalog();
    const { error } = await sb.from("loans").update({ returned_at: new Date().toISOString() }).eq("id", loanId);
    busyBookId = null;

    if (error) {
        showToast("Nie udało się oznaczyć zwrotu.", "error");
        return;
    }
    showToast("Oznaczono zwrot książki.", "success");
    await refreshAllData();
    if (coordinatorDialog?.open && !document.getElementById("coord-tab-history")?.hidden) {
        await loadAdminHistory();
    }
}

async function returnBook(bookId) {
    const loanId = activeLoansByBookId.get(bookId);
    if (loanId) await returnLoanById(loanId, bookId);
}

async function returnAllMyLoans() {
    const sb = getSupabase();
    if (!sb || !currentUser || activeLoansByBookId.size === 0 || bulkReturning) return;

    const count = activeLoansByBookId.size;
    const confirmed = await askConfirm(
        "Zwrot wszystkich wypożyczeń",
        `Czy na pewno chcesz zwrócić wszystkie swoje aktywne wypożyczenia (${count}) naraz?`
    );
    if (!confirmed) return;

    bulkReturning = true;
    updateAuthUI();
    const { error } = await sb.rpc("return_all_my_loans");
    bulkReturning = false;

    if (error) {
        showToast("Nie udało się zwrócić wszystkich książek naraz.", "error");
        updateAuthUI();
        return;
    }
    showToast(`Zwrócono ${count} wypożyczeń.`, "success");
    await refreshAllData();
}

// ==========================================
// FILTRY I RENDEROWANIE KATALOGU
// ==========================================

function createFilterCheckbox(value, label, container, prefix) {
    const wrapper = document.createElement("label");
    wrapper.className = "filter-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = value;
    checkbox.className = `${prefix}-checkbox`;
    const text = document.createElement("span");
    text.textContent = label;
    wrapper.append(checkbox, text);
    container.appendChild(wrapper);
    checkbox.addEventListener("change", () => {
        visibleLimit = BOOKS_PAGE_SIZE;
        updateFilterSummary();
        updateCatalog();
    });
}

function populateMethodologies() {
    methodologyOptions.innerHTML = "";
    getMethodologies().forEach(m => createFilterCheckbox(m, getMethodologyName(m), methodologyOptions, "methodology"));
}

function populateCategories() {
    const selected = new Set(getSelectedValues(".category-checkbox"));
    categoryOptions.innerHTML = "";
    getCategories().forEach(c => createFilterCheckbox(c, c, categoryOptions, "category"));
    if (selected.size > 0) setSelectedValues(".category-checkbox", [...selected]);
}

function getSelectedValues(selector) {
    return [...document.querySelectorAll(`${selector}:checked`)].map(cb => cb.value);
}

function setSelectedValues(selector, values) {
    const set = new Set(values);
    document.querySelectorAll(selector).forEach(cb => { cb.checked = set.has(cb.value); });
}

function updateFilterSummary() {
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");
    const total = methodologies.length + categories.length + (favoritesOnly ? 1 : 0) + (myLoansOnly ? 1 : 0) + (availableOnly ? 1 : 0);

    activeFiltersCount.textContent = total === 0 ? "Brak aktywnych filtrów" : `Aktywne filtry: ${total}`;
    methodologyFilter.querySelector("summary").textContent = methodologies.length === 0 ? "Wszystkie metodyki" : `Wybrano metodyki: ${methodologies.length}`;
    categoryFilter.querySelector("summary").textContent = categories.length === 0 ? "Wszystkie kategorie" : `Wybrano kategorie: ${categories.length}`;
}

function syncUrlQuery() {
    const params = new URLSearchParams();
    const q = searchInput.value.trim();
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");

    if (q) params.set("q", q);
    if (methodologies.length) params.set("met", methodologies.join(","));
    if (categories.length) params.set("cat", categories.join(","));
    if (sortFilter.value !== "title-asc") params.set("sort", sortFilter.value);
    if (favoritesOnly) params.set("fav", "1");
    if (myLoansOnly) params.set("loans", "1");
    if (availableOnly) params.set("avail", "1");

    const query = params.toString();
    window.history.replaceState({}, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
}

function applyUrlQuery() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("q")) searchInput.value = params.get("q");
    if (params.get("met")) setSelectedValues(".methodology-checkbox", params.get("met").split(",").filter(Boolean));
    if (params.get("cat")) setSelectedValues(".category-checkbox", params.get("cat").split(",").filter(Boolean));
    const sort = params.get("sort");
    if (sort && [...sortFilter.options].some(opt => opt.value === sort)) sortFilter.value = sort;

    favoritesOnly = params.get("fav") === "1" && favoriteKeys.size > 0;
    myLoansOnly = params.get("loans") === "1" && Boolean(currentUser);
    availableOnly = params.get("avail") === "1";
    if (availableOnlyCheckbox) availableOnlyCheckbox.checked = availableOnly;

    updateFavoritesButton();
    updateAuthUI();
}

function getPolishWord(number, singular, plural2to4, pluralOther) {
    if (number === 1) return singular;
    const lastDigit = number % 10;
    const lastTwoDigits = number % 100;
    if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwoDigits >= 12 && lastTwoDigits <= 14)) return plural2to4;
    return pluralOther;
}

function appendHighlightedText(container, text, query) {
    const source = String(text || "");
    const cleanQuery = normalizeText(query);
    if (!cleanQuery) {
        container.textContent = source;
        return;
    }

    const normalizedChars = [];
    const indexMap = [];
    for (let i = 0; i < source.length; i++) {
        const norm = normalizeText(source[i]);
        for (let j = 0; j < norm.length; j++) {
            normalizedChars.push(norm[j]);
            indexMap.push(i);
        }
    }

    const normalizedHaystack = normalizedChars.join("");
    let searchFrom = 0, cursor = 0, hasMatch = false;

    while (searchFrom <= normalizedHaystack.length - cleanQuery.length) {
        const matchIdx = normalizedHaystack.indexOf(cleanQuery, searchFrom);
        if (matchIdx === -1) break;
        const start = indexMap[matchIdx];
        const end = indexMap[matchIdx + cleanQuery.length - 1] + 1;
        if (start > cursor) container.appendChild(document.createTextNode(source.slice(cursor, start)));
        const mark = document.createElement("mark");
        mark.className = "search-highlight";
        mark.textContent = source.slice(start, end);
        container.appendChild(mark);
        cursor = end;
        searchFrom = matchIdx + cleanQuery.length;
        hasMatch = true;
    }

    if (!hasMatch) { container.textContent = source; return; }
    if (cursor < source.length) container.appendChild(document.createTextNode(source.slice(cursor)));
}

function createMethodologyTag(methodology) {
    const tag = document.createElement("span");
    tag.className = "book-tag methodology-tag";
    tag.textContent = getMethodologyName(methodology);
    const colors = methodologyColors[methodology];
    if (colors) {
        tag.style.setProperty("--tag-color", colors[0]);
        tag.style.setProperty("--tag-color-dark", colors[1]);
        if (colors[2]) tag.style.setProperty("--tag-border-color", colors[2]);
    }
    return tag;
}

function renderBooks(bookList) {
    booksContainer.innerHTML = "";
    if (bookList.length === 0) {
        noResults.hidden = false;
        paginationControls.hidden = true;
        resultsCount.textContent = myLoansOnly ? "Brak aktywnych wypożyczeń" : favoritesOnly ? "Brak wybranych książek" : "Nie znaleziono książek";
        return;
    }

    noResults.hidden = true;
    const totalCopies = getTotalCopies(bookList);
    const availableCopies = typeof getTotalAvailableCopies === "function" ? getTotalAvailableCopies(bookList) : totalCopies;
    const booksToShow = bookList.slice(0, visibleLimit);
    const remaining = bookList.length - booksToShow.length;
    const query = searchInput.value;

    resultsCount.textContent = `Znaleziono ${bookList.length} ${getPolishWord(bookList.length, "tytuł", "tytuły", "tytułów")} (${totalCopies} ${getPolishWord(totalCopies, "egzemplarz", "egzemplarze", "egzemplarzy")}, ${availableCopies} dostępnych)`;

    booksToShow.forEach(book => {
        const key = getBookKey(book);
        const isFav = favoriteKeys.has(key);
        const totalQty = Number(book.quantity) || 0;
        const hasAvailability = book.available_quantity !== undefined && book.available_quantity !== null;
        const availableQty = getBookAvailableQuantity(book);
        const isUnavailable = hasAvailability && availableQty <= 0;

        const card = document.createElement("article");
        card.className = `book-card${isUnavailable ? " is-unavailable" : ""}`;

        const top = document.createElement("div");
        top.className = "book-top";
        const title = document.createElement("h3");
        title.className = "book-title";
        appendHighlightedText(title, book.title, query);

        const favButton = document.createElement("button");
        favButton.type = "button";
        favButton.className = `favorite-button${isFav ? " is-favorite" : ""}`;
        favButton.textContent = isFav ? "★" : "☆";
        favButton.setAttribute("aria-pressed", String(isFav));
        favButton.addEventListener("click", () => {
            favoriteKeys.has(key) ? favoriteKeys.delete(key) : favoriteKeys.add(key);
            if (favoritesOnly && favoriteKeys.size === 0) favoritesOnly = false;
            saveFavorites();
            updateFavoritesButton();
            updateFilterSummary();
            updateCatalog();
        });

        top.append(title);
        if (isUnavailable) {
            const badge = document.createElement("span");
            badge.className = "book-badge-unavailable";
            badge.textContent = "Brak egzemplarzy";
            top.appendChild(badge);
        }
        top.appendChild(favButton);
        card.appendChild(top);

        if (book.author && book.author.trim() !== "") {
            const author = document.createElement("p");
            author.className = "book-author";
            appendHighlightedText(author, book.author.trim(), query);
            card.appendChild(author);
        }

        const meta = document.createElement("div");
        meta.className = "book-meta";
        getBookMethodologies(book).forEach(m => meta.appendChild(createMethodologyTag(m)));
        getBookCategories(book).forEach(c => {
            const span = document.createElement("span");
            span.className = "book-tag category-tag";
            span.textContent = c;
            meta.appendChild(span);
        });
        card.appendChild(meta);

        if (isAdminUser && isUnavailable && book.id) {
            const borrowers = borrowersByBookId.get(book.id) || [];
            if (borrowers.length > 0) {
                const info = document.createElement("p");
                info.className = "book-borrowers-admin";
                info.textContent = "Wypożyczone przez: " + borrowers.map(b => `${b.name}${b.isManual ? " [kartka]" : ""} (${formatDaysLabel(b.days)})`).join(", ");
                card.appendChild(info);
            }
        }

        const footerRow = document.createElement("div");
        footerRow.className = "book-footer-row";
        const location = document.createElement("p");
        location.className = "book-location";
        location.textContent = hasAvailability ? `Dostępne: ${availableQty} / ${totalQty}` : `Liczba egzemplarzy: ${totalQty}`;
        footerRow.appendChild(location);

        if (book.id !== undefined && book.id !== null && hasSupabaseConfig()) {
            const hasActiveLoan = activeLoansByBookId.has(book.id);
            const isBusy = busyBookId === book.id;

            if (hasActiveLoan) {
                const returnBtn = document.createElement("button");
                returnBtn.type = "button";
                returnBtn.className = "loan-button loan-button-return";
                returnBtn.disabled = isBusy;
                returnBtn.textContent = isBusy ? "Oddawanie..." : "Oddaj";
                returnBtn.addEventListener("click", () => returnBook(book.id));
                footerRow.appendChild(returnBtn);
            } else if (currentUser && availableQty > 0) {
                const borrowBtn = document.createElement("button");
                borrowBtn.type = "button";
                borrowBtn.className = "loan-button loan-button-borrow";
                borrowBtn.disabled = isBusy;
                borrowBtn.textContent = isBusy ? "Wypożyczanie..." : "Wypożycz";
                borrowBtn.addEventListener("click", () => borrowBook(book.id));
                footerRow.appendChild(borrowBtn);
            } else if (!currentUser && availableQty > 0) {
                const loginHintBtn = document.createElement("button");
                loginHintBtn.type = "button";
                loginHintBtn.className = "loan-button loan-button-ghost";
                loginHintBtn.textContent = "Zaloguj, by wypożyczyć";
                loginHintBtn.addEventListener("click", () => openAuthModal(false));
                footerRow.appendChild(loginHintBtn);
            }
        }

        card.appendChild(footerRow);
        booksContainer.appendChild(card);
    });

    if (remaining > 0) {
        paginationControls.hidden = false;
        paginationInfo.textContent = `Wyświetlono ${booksToShow.length} z ${bookList.length} tytułów`;
        loadMoreButton.textContent = `Rozwiń więcej (+${Math.min(BOOKS_PAGE_SIZE, remaining)})`;
        showAllButton.hidden = false;
    } else {
        paginationControls.hidden = true;
    }
}

function updateCatalog() {
    let filteredBooks = filterBooks(
        searchInput.value,
        getSelectedValues(".methodology-checkbox"),
        getSelectedValues(".category-checkbox"),
        { favoritesOnly, favoriteKeys, myLoansOnly, availableOnly, loanedBookIds: new Set(activeLoansByBookId.keys()) }
    );
    filteredBooks = sortBooks(filteredBooks, sortFilter.value);
    renderBooks(filteredBooks);
    syncUrlQuery();
}

function resetFilters() {
    searchInput.value = "";
    favoritesOnly = false;
    myLoansOnly = false;
    availableOnly = false;
    if (availableOnlyCheckbox) availableOnlyCheckbox.checked = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    document.querySelectorAll(".methodology-checkbox, .category-checkbox").forEach(cb => { cb.checked = false; });
    sortFilter.value = "title-asc";
    methodologyFilter.open = false;
    categoryFilter.open = false;
    if (filterMoreMenu) filterMoreMenu.open = false;
    updateFavoritesButton();
    updateAuthUI();
    updateFilterSummary();
    updateCatalog();
}

// ==========================================
// LISTENERY ZDARZEŃ
// ==========================================

a11yToggle?.addEventListener("click", () => setA11yDrawerOpen(a11yPanel.hidden));
a11yClose?.addEventListener("click", () => setA11yDrawerOpen(false));
a11yFontDec?.addEventListener("click", () => { a11ySettings.fontScale = Number((a11ySettings.fontScale - 0.05).toFixed(2)); saveA11ySettings(); applyA11ySettings(); });
a11yFontInc?.addEventListener("click", () => { a11ySettings.fontScale = Number((a11ySettings.fontScale + 0.05).toFixed(2)); saveA11ySettings(); applyA11ySettings(); });
a11yDarkToggle?.addEventListener("click", () => { a11ySettings.darkMode = !a11ySettings.darkMode; saveA11ySettings(); applyA11ySettings(); });
a11yContrastToggle?.addEventListener("click", () => { a11ySettings.highContrast = !a11ySettings.highContrast; saveA11ySettings(); applyA11ySettings(); });
a11yFocusToggle?.addEventListener("click", () => { a11ySettings.focusRings = !a11ySettings.focusRings; saveA11ySettings(); applyA11ySettings(); });
a11yReset?.addEventListener("click", () => { a11ySettings = { ...defaultA11y }; saveA11ySettings(); applyA11ySettings(); });

openReportButton?.addEventListener("click", () => { if (filterMoreMenu) filterMoreMenu.open = false; openReportModal(null); });
closeReportDialogButton?.addEventListener("click", closeReportModal);
reportBookSearch?.addEventListener("input", () => populateReportBookSelect(reportBookSelect.value));

reportForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sb = getSupabase();
    if (!sb || !currentUser) return;

    const bookId = Number(reportBookSelect.value);
    const reportType = reportTypeSelect.value;
    const description = (reportDescription.value || "").trim();
    if (!bookId || !description) return;

    reportFeedback.textContent = "Wysyłanie...";
    const { error } = await sb.from("book_reports").insert({
        book_id: bookId,
        user_id: currentUser.id,
        report_type: reportType,
        description
    });

    if (error) {
        reportFeedback.textContent = `Błąd: ${error.message || "brak uprawnień do tabeli book_reports"}`;
        showToast("Nie udało się wysłać zgłoszenia.", "error");
        return;
    }

    reportFeedback.textContent = "Zgłoszenie zostało wysłane.";
    showToast("Dziękujemy za zgłoszenie.", "success");
    reportDescription.value = "";
    setTimeout(() => closeReportModal(), 700);
});

openAuthButton.addEventListener("click", () => openAuthModal(false));
closeAuthDialogButton.addEventListener("click", closeAuthModal);
toggleAuthModeButton.addEventListener("click", () => setAuthMode(!isRegisterMode));
closeRecoveryDialogButton?.addEventListener("click", closeRecoveryModal);

recoveryForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const pwd = recoveryPasswordInput.value;
    const confirmPwd = recoveryPasswordConfirmInput.value;
    if (pwd.length < 6) {
        recoveryError.textContent = "Hasło musi mieć co najmniej 6 znaków.";
        recoveryError.hidden = false;
        return;
    }
    if (pwd !== confirmPwd) {
        recoveryError.textContent = "Hasła nie są takie same.";
        recoveryError.hidden = false;
        return;
    }
    const sb = getSupabase();
    if (!sb) return;

    recoverySubmit.disabled = true;
    recoveryError.hidden = true;
    const { error } = await sb.auth.updateUser({ password: pwd });
    recoverySubmit.disabled = false;

    if (error) {
        recoveryError.textContent = error.message || "Nie udało się zmienić hasła.";
        recoveryError.hidden = false;
        return;
    }

    closeRecoveryModal();
    showToast("Hasło zostało zmienione.", "success");
});

[authDialog, recoveryDialog, reportDialog, coordinatorDialog].forEach(dlg => {
    dlg?.addEventListener("click", (event) => {
        if (event.target !== dlg) return;
        if (dlg === authDialog) closeAuthModal();
        if (dlg === recoveryDialog) closeRecoveryModal();
        if (dlg === reportDialog) closeReportModal();
        if (dlg === coordinatorDialog) closeCoordinatorModal();
    });
});

openCoordinatorButton?.addEventListener("click", openCoordinatorModal);
closeCoordinatorDialogButton?.addEventListener("click", closeCoordinatorModal);
exportLoansCsvButton?.addEventListener("click", exportLoansCsv);
exportCatalogCsvButton?.addEventListener("click", exportCatalogCsv);
coordinatorCopyReminderButton?.addEventListener("click", copyBorrowerReminder);
coordinatorReturnPersonButton?.addEventListener("click", adminReturnSelectedPerson);
coordinatorReturnAllButton?.addEventListener("click", adminReturnAllLoans);
returnAllMyLoansButton?.addEventListener("click", returnAllMyLoans);

coordinatorCopyOverdueListButton?.addEventListener("click", async () => {
    const thirtyPlus = adminLoans.filter(l => Number(l.days_borrowed ?? 0) >= 30);
    if (thirtyPlus.length === 0) {
        showToast("Brak wypożyczeń 30+ dni.");
        return;
    }
    const text = thirtyPlus.map(l => `- ${getLoanBorrowerLabel(l)}: ${l.book_title || `#${l.book_id}`} (${formatDaysLabel(Number(l.days_borrowed ?? 0))})`).join("\n");
    try {
        await navigator.clipboard.writeText(`Wypożyczenia 30+ dni:\n${text}`);
        showToast(`Skopiowano ${thirtyPlus.length} pozycji 30+ dni.`, "success");
    } catch {
        showToast("Nie udało się skopiować listy.", "error");
    }
});

document.querySelectorAll(".coord-tab").forEach(tab => tab.addEventListener("click", () => setCoordinatorTab(tab.dataset.coordTab)));
document.querySelectorAll("[data-coord-subtab]").forEach(btn => btn.addEventListener("click", () => setCoordinatorSubtab(btn.dataset.coordSubtab)));
coordinatorSearchInput?.addEventListener("input", () => { coordinatorSearchQuery = coordinatorSearchInput.value; renderCoordinatorModal(); });
coordinatorDurationFilter?.addEventListener("change", () => { coordinatorMinDays = Number(coordinatorDurationFilter.value) || 0; renderCoordinatorModal(); });
coordinatorClearPersonButton?.addEventListener("click", () => { coordinatorSelectedBorrowerKey = ""; renderCoordinatorModal(); });

historySearchInput?.addEventListener("input", () => { historySearchQuery = historySearchInput.value; renderAdminHistory(); });
historyStatusFilterSelect?.addEventListener("change", () => { historyStatusFilter = historyStatusFilterSelect.value; renderAdminHistory(); });
historyRefreshButton?.addEventListener("click", loadAdminHistory);

reportsStatusFilterSelect?.addEventListener("change", () => { reportsStatusFilter = reportsStatusFilterSelect.value; renderAdminReports(); });
reportsRefreshButton?.addEventListener("click", loadAdminReports);

coordUsersSearchInput?.addEventListener("input", () => { coordUsersSearchQuery = coordUsersSearchInput.value; renderAdminUsers(); });
coordUsersRefreshButton?.addEventListener("click", loadAdminUsers);

manualLoanBookSearch?.addEventListener("input", renderManualLoanBookResults);

manualLoanForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sb = getSupabase();
    if (!sb || !isAdminUser) return;

    const bookId = Number(manualLoanBookIdInput?.value);
    const borrowerName = (manualLoanBorrowerInput?.value || "").trim();
    const note = (manualLoanNoteInput?.value || "").trim();
    if (!bookId) { manualLoanFeedback.textContent = "Najpierw wyszukaj i kliknij książkę z listy."; return; }
    if (!borrowerName) return;

    manualLoanFeedback.textContent = "Zapisywanie...";
    const { error } = await sb.rpc("add_manual_loan", { p_book_id: bookId, p_borrower_name: borrowerName, p_note: note || null });
    if (error) { manualLoanFeedback.textContent = error.message || "Nie udało się zapisać wpisu."; showToast("Błąd zapisu wpisu na kartkę.", "error"); return; }

    manualLoanBookIdInput.value = "";
    manualLoanBookSearch.value = "";
    manualLoanSelectedInfo.textContent = "Nie wybrano jeszcze książki.";
    manualLoanBorrowerInput.value = "";
    manualLoanNoteInput.value = "";
    manualLoanFeedback.textContent = "Dodano wypożyczenie na kartkę.";
    showToast("Dodano wpis na kartkę.", "success");
    await refreshAllData();
});

coordBookFilterInput?.addEventListener("input", populateCoordinatorBookSelect);
coordBookSelect?.addEventListener("change", () => fillBookFormFromId(coordBookSelect.value));
coordBookReset?.addEventListener("click", () => { coordBookSelect.value = ""; fillBookFormFromId(""); coordBookFeedback.textContent = ""; });

function formatCategoryLabel(raw) {
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "";
}

coordBookForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sb = getSupabase();
    if (!sb || !isAdminUser) return;

    const title = (coordBookTitleInput?.value || "").trim();
    const author = (coordBookAuthorInput?.value || "").trim() || null;
    const quantity = Math.max(1, Number(coordBookQuantityInput?.value) || 1);
    const editingId = coordBookSelect?.value;

    if (editingId) {
        const existingBook = catalogBooksCache.find(b => String(b.id) === String(editingId));
        if (existingBook) {
            const activeLoansCount = Math.max(0, (Number(existingBook.quantity) || 0) - getBookAvailableQuantity(existingBook));
            if (quantity < activeLoansCount) {
                coordBookFeedback.textContent = `Nie można zmniejszyć liczby egzemplarzy poniżej aktywnie wypożyczonych (${activeLoansCount}).`;
                showToast("Zbyt mała liczba egzemplarzy względem wypożyczeń.", "error");
                return;
            }
        }
    }

    const methodologies = [...document.querySelectorAll(".coord-book-met-checkbox:checked")].map(cb => cb.value);
    const checkedCategories = [...document.querySelectorAll(".coord-book-cat-checkbox:checked")].map(cb => cb.value);
    const customCategories = (coordBookCategoriesCustomInput?.value || "").split(",").map(formatCategoryLabel).filter(Boolean);
    const categories = [...new Set([...checkedCategories, ...customCategories])];
    if (!title) return;

    const payload = { title, author, quantity, methodologies, categories };
    coordBookFeedback.textContent = "Zapisywanie...";
    const result = editingId
        ? await sb.from("books").update(payload).eq("id", Number(editingId))
        : await sb.from("books").insert(payload);

    if (result.error) {
        coordBookFeedback.textContent = result.error.message || "Nie udało się zapisać książki.";
        showToast("Nie udało się zapisać książki.", "error");
        return;
    }

    coordBookFeedback.textContent = editingId ? "Zaktualizowano pozycję w katalogu." : "Dodano nową książkę do katalogu.";
    showToast(editingId ? "Zaktualizowano książkę." : "Dodano nową książkę.", "success");
    if (!editingId) fillBookFormFromId("");
    await refreshAllData();
});

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fullName = (authFullnameInput?.value || "").trim();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (isRegisterMode && fullName.length < 3) { authError.textContent = "Podaj imię i nazwisko (min. 3 znaki)."; authError.hidden = false; return; }
    if (!email || !email.includes("@")) { authError.textContent = "Wpisz poprawny adres e-mail."; authError.hidden = false; return; }
    if (password.length < 6) { authError.textContent = "Hasło musi mieć co najmniej 6 znaków."; authError.hidden = false; return; }
    if (!hasSupabaseConfig()) { authError.textContent = "Brak konfiguracji Supabase w js/supabase-config.js."; authError.hidden = false; return; }

    const sb = getSupabase();
    if (!sb) return;
    authError.hidden = true;
    authSubmit.disabled = true;

    try {
        const result = isRegisterMode
            ? await sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
            : await sb.auth.signInWithPassword({ email, password });

        if (result.error) { authError.textContent = result.error.message || "Błąd uwierzytelniania."; authError.hidden = false; return; }
        if (isRegisterMode && !result.data.session) { authError.textContent = "Konto utworzone. Sprawdź skrzynkę e-mail i kliknij link aktywacyjny."; authError.hidden = false; return; }

        authForm.reset();
        closeAuthModal();
        showToast(isRegisterMode ? "Utworzono konto." : "Zalogowano pomyślnie.", "success");
    } catch (err) {
        authError.textContent = err?.message || "Błąd połączenia z Supabase.";
        authError.hidden = false;
    } finally {
        authSubmit.disabled = false;
    }
});

logoutButton.addEventListener("click", async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    showToast("Wylogowano.");
});

document.addEventListener("pointerdown", (event) => {
    if (!methodologyFilter.contains(event.target)) methodologyFilter.open = false;
    if (!categoryFilter.contains(event.target)) categoryFilter.open = false;
    if (filterMoreMenu && !filterMoreMenu.contains(event.target)) filterMoreMenu.open = false;
    if (a11yPanel && !a11yPanel.hidden && !event.target.closest("#a11y-drawer")) setA11yDrawerOpen(false);
});

document.addEventListener("keydown", (event) => {
    if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) &&
        !authDialog?.open &&
        !recoveryDialog?.open &&
        !reportDialog?.open &&
        !coordinatorDialog?.open &&
        !confirmDialog?.open
    ) {
        event.preventDefault();
        searchInput?.focus();
        return;
    }

    if (event.key === "Escape") {
        methodologyFilter.open = false;
        categoryFilter.open = false;
        if (filterMoreMenu) filterMoreMenu.open = false;
        setA11yDrawerOpen(false);
        if (confirmDialog?.open) {
            confirmDialog.close();
            pendingConfirmResolver?.(false);
            pendingConfirmResolver = null;
            return;
        }
        closeCoordinatorModal();
        closeReportModal();
        closeRecoveryModal();
        closeAuthModal();
    }
});

searchInput.addEventListener("input", () => { visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); });
clearSearchButton.addEventListener("click", () => { searchInput.value = ""; visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); searchInput.focus(); });
sortFilter.addEventListener("change", () => { visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); });
availableOnlyCheckbox?.addEventListener("change", () => { availableOnly = availableOnlyCheckbox.checked; visibleLimit = BOOKS_PAGE_SIZE; updateFilterSummary(); updateCatalog(); });

favoritesOnlyButton.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    if (favoritesOnly) myLoansOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    updateFavoritesButton(); updateAuthUI(); updateFilterSummary(); updateCatalog();
});
clearFavoritesButton.addEventListener("click", () => {
    favoriteKeys.clear(); favoritesOnly = false; visibleLimit = BOOKS_PAGE_SIZE;
    saveFavorites(); if (filterMoreMenu) filterMoreMenu.open = false;
    updateFavoritesButton(); updateFilterSummary(); updateCatalog();
});
myLoansButton.addEventListener("click", () => {
    myLoansOnly = !myLoansOnly;
    if (myLoansOnly) favoritesOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    updateFavoritesButton(); updateAuthUI(); updateFilterSummary(); updateCatalog();
});
copyLinkButton.addEventListener("click", async () => {
    syncUrlQuery();
    if (filterMoreMenu) filterMoreMenu.open = false;
    try { await navigator.clipboard.writeText(window.location.href); showToast("Skopiowano link do filtrów.", "success"); }
    catch { showToast("Link jest w pasku adresu."); }
});

resetFiltersButton.addEventListener("click", resetFilters);
loadMoreButton.addEventListener("click", () => { visibleLimit += BOOKS_PAGE_SIZE; updateCatalog(); });
showAllButton.addEventListener("click", () => { visibleLimit = Infinity; updateCatalog(); });

methodologyFilter.addEventListener("toggle", () => { if (methodologyFilter.open) categoryFilter.open = false; });
categoryFilter.addEventListener("toggle", () => { if (categoryFilter.open) methodologyFilter.open = false; });

window.addEventListener("scroll", () => { scrollTopButton.hidden = window.scrollY < 450; }, { passive: true });
scrollTopButton.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: "smooth" }); });

window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); deferredInstallPrompt = event; installPwaButton.hidden = false; });
installPwaButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => {});
    deferredInstallPrompt = null;
    installPwaButton.hidden = true;
});
window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; installPwaButton.hidden = true; });

async function initializeApp() {
    applyA11ySettings();
    setCatalogDate();
    updateFavoritesButton();

    const sb = getSupabase();
    if (sb) {
        try {
            const { data } = await sb.auth.getSession();
            currentUser = data?.session?.user || null;
            sb.auth.onAuthStateChange(async (event, session) => {
                currentUser = session?.user || null;
                if (event === "PASSWORD_RECOVERY") {
                    openRecoveryModal();
                }
                if (!currentUser) myLoansOnly = false;
                await loadActiveLoans();
                applyDefaultMethodologiesIfNeeded();
                const books = await loadBooks();
                catalogBooksCache = Array.isArray(books) ? books : [];
                updateFilterSummary();
                updateCatalog();
            });
        } catch (err) {
            console.warn("Błąd sesji Supabase:", err);
        }
    }

    const loadedBooks = await loadBooks();
    catalogBooksCache = Array.isArray(loadedBooks) ? loadedBooks : [];
    await loadActiveLoans();

    if (catalogBooksCache.length === 0) {
        resultsCount.textContent = "Nie udało się załadować katalogu.";
        noResults.hidden = false;
        paginationControls.hidden = true;
        return;
    }

    populateMethodologies();
    populateCategories();
    applyUrlQuery();
    applyDefaultMethodologiesIfNeeded();
    updateFilterSummary();
    updateCatalog();
}

initializeApp();