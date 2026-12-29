// ==========================================
// BIBLIOTECZKA HUFCA ZHP OLEŚNICA
// GŁÓWNY PLIK APLIKACJI + SUPABASE
// ==========================================

const BOOKS_PAGE_SIZE = 24;
const FAVORITES_STORAGE_KEY = "biblioteczka_zhp_favorites_v1";

let visibleLimit = BOOKS_PAGE_SIZE;
let favoritesOnly = false;
let myLoansOnly = false;
let favoriteKeys = loadFavorites();
let deferredInstallPrompt = null;

let currentUser = null;
let isAdminUser = false;
let activeLoansByBookId = new Map();
let myActiveLoans = [];
let adminLoans = [];
let isRegisterMode = false;
let busyBookId = null;

const searchInput = document.getElementById("search-input");
const clearSearchButton = document.getElementById("clear-search");

const methodologyFilter = document.getElementById("methodology-filter");
const methodologyOptions = document.getElementById("methodology-options");

const categoryFilter = document.getElementById("category-filter");
const categoryOptions = document.getElementById("category-options");

const sortFilter = document.getElementById("sort-filter");

const resetFiltersButton = document.getElementById("reset-filters");
const activeFiltersCount = document.getElementById("active-filters-count");
const favoritesOnlyButton = document.getElementById("favorites-only-button");
const clearFavoritesButton = document.getElementById("clear-favorites-button");
const myLoansButton = document.getElementById("my-loans-button");
const copyLinkButton = document.getElementById("copy-link-button");

const authStatus = document.getElementById("auth-status");
const openAuthButton = document.getElementById("open-auth-button");
const logoutButton = document.getElementById("logout-button");
const authDialog = document.getElementById("auth-dialog");
const authForm = document.getElementById("auth-form");
const authDialogTitle = document.getElementById("auth-dialog-title");
const authDialogHint = document.getElementById("auth-dialog-hint");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const toggleAuthModeButton = document.getElementById("toggle-auth-mode");
const closeAuthDialogButton = document.getElementById("close-auth-dialog");

const resultsSection = document.querySelector(".results-section");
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

const adminPanel = document.createElement("section");
adminPanel.className = "filters-section";
adminPanel.id = "admin-loans-panel";
adminPanel.hidden = true;
resultsSection?.parentNode?.insertBefore(adminPanel, resultsSection);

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
        authStatus.textContent = isAdminUser
            ? `Admin: ${currentUser.email}`
            : `Zalogowano: ${currentUser.email}`;
        openAuthButton.hidden = true;
        logoutButton.hidden = false;
        myLoansButton.hidden = false;
        myLoansButton.textContent = `Moje wypożyczenia (${activeLoansByBookId.size})`;
        myLoansButton.setAttribute("aria-pressed", String(myLoansOnly));
    } else {
        authStatus.textContent = "Gość (tylko przeglądanie)";
        openAuthButton.hidden = false;
        logoutButton.hidden = true;
        myLoansButton.hidden = true;
        myLoansOnly = false;
        isAdminUser = false;
        myActiveLoans = [];
        adminLoans = [];
        adminPanel.hidden = true;
    }
}

function setAuthMode(register) {
    isRegisterMode = register;
    authError.hidden = true;
    authError.textContent = "";

    if (register) {
        authDialogTitle.textContent = "Rejestracja";
        authDialogHint.textContent = "Załóż konto, aby wypożyczać książki z biblioteczki hufca.";
        authSubmit.textContent = "Utwórz konto";
        toggleAuthModeButton.textContent = "Mam już konto — zaloguj";
        authPasswordInput.setAttribute("autocomplete", "new-password");
    } else {
        authDialogTitle.textContent = "Logowanie";
        authDialogHint.textContent = "Zaloguj się, aby wypożyczać i oddawać książki.";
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
    if (typeof authDialog.showModal === "function") {
        authDialog.showModal();
    } else {
        authDialog.setAttribute("open", "");
    }
}

function closeAuthModal() {
    if (typeof authDialog.close === "function") {
        authDialog.close();
    } else {
        authDialog.removeAttribute("open");
    }
}

function formatDaysLabel(days) {
    if (days <= 0) return "dzisiaj";
    if (days === 1) return "1 dzień";
    return `${days} dni`;
}

function createLoanRow(loan, isOwn) {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.flexWrap = "wrap";
    row.style.alignItems = "center";
    row.style.justifyContent = "space-between";
    row.style.gap = "10px";
    row.style.padding = "10px 12px";
    row.style.border = "1px solid var(--border)";
    row.style.borderRadius = "8px";
    row.style.background = "var(--white)";

    const info = document.createElement("span");
    const dateStr = loan.borrowed_at
        ? new Date(loan.borrowed_at).toLocaleDateString("pl-PL")
        : "";
    const days = Number(loan.days_borrowed ?? 0);
    const who = isOwn ? "Ty" : (loan.borrower_email || loan.user_id);
    info.textContent = `${loan.book_title || `Książka #${loan.book_id}`} — ${who} · od ${dateStr} (${formatDaysLabel(days)})`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "loan-button loan-button-return";
    btn.textContent = "Oznacz zwrot";
    btn.addEventListener("click", () => returnLoanById(loan.loan_id, loan.book_id));

    row.append(info, btn);
    return row;
}

function renderAdminLoansPanel() {
    if (!currentUser || !isAdminUser) {
        adminPanel.hidden = true;
        return;
    }

    adminPanel.hidden = !myLoansOnly && adminLoans.length === 0;
    adminPanel.innerHTML = "";

    const heading = document.createElement("div");
    heading.className = "section-heading";
    const h2 = document.createElement("h2");
    h2.textContent = "Wypożyczenia (panel koordynatora)";
    const p = document.createElement("p");
    p.textContent = "Najpierw Twoje wypożyczenia, niżej wypożyczenia pozostałych osób wraz z czasem trwania.";
    heading.append(h2, p);
    adminPanel.appendChild(heading);

    const ownLoans = adminLoans.filter(l => l.user_id === currentUser.id);
    const othersLoans = adminLoans.filter(l => l.user_id !== currentUser.id);

    const ownTitle = document.createElement("h3");
    ownTitle.textContent = `Moje wypożyczenia (${ownLoans.length})`;
    adminPanel.appendChild(ownTitle);

    const ownList = document.createElement("div");
    ownList.style.display = "grid";
    ownList.style.gap = "8px";
    if (ownLoans.length === 0) {
        const emptyOwn = document.createElement("p");
        emptyOwn.textContent = "Nie masz obecnie żadnych własnych wypożyczeń.";
        ownList.appendChild(emptyOwn);
    } else {
        ownLoans.forEach(loan => ownList.appendChild(createLoanRow(loan, true)));
    }
    adminPanel.appendChild(ownList);

    const othersTitle = document.createElement("h3");
    othersTitle.textContent = `Pozostałe wypożyczenia (${othersLoans.length})`;
    othersTitle.style.marginTop = "16px";
    adminPanel.appendChild(othersTitle);

    const othersList = document.createElement("div");
    othersList.style.display = "grid";
    othersList.style.gap = "8px";
    if (othersLoans.length === 0) {
        const emptyOthers = document.createElement("p");
        emptyOthers.textContent = "Brak wypożyczeń innych użytkowników.";
        othersList.appendChild(emptyOthers);
    } else {
        othersLoans.forEach(loan => othersList.appendChild(createLoanRow(loan, false)));
    }
    adminPanel.appendChild(othersList);
}

async function loadActiveLoans() {
    activeLoansByBookId.clear();
    myActiveLoans = [];
    isAdminUser = false;
    adminLoans = [];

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
        .select("role")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    isAdminUser = profile?.role === "admin";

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
        } else {
            console.warn("Błąd pobierania get_admin_loans:", rpcError);
        }
    }

    updateAuthUI();
    renderAdminLoansPanel();
}

async function borrowBook(bookId) {
    const sb = getSupabase();
    if (!sb || !currentUser || busyBookId !== null) return;

    busyBookId = bookId;
    updateCatalog();

    const { error } = await sb
        .from("loans")
        .insert({ book_id: bookId, user_id: currentUser.id });

    busyBookId = null;

    if (error) {
        alert("Nie udało się wypożyczyć książki. Sprawdź, czy są wolne egzemplarze.");
        return;
    }

    await loadBooks();
    await loadActiveLoans();
    updateFilterSummary();
    updateCatalog();
}

async function returnLoanById(loanId, bookId) {
    const sb = getSupabase();
    if (!sb || !currentUser || !loanId || busyBookId !== null) return;

    busyBookId = bookId;
    updateCatalog();

    const { error } = await sb
        .from("loans")
        .update({ returned_at: new Date().toISOString() })
        .eq("id", loanId);

    busyBookId = null;

    if (error) {
        alert("Nie udało się oznaczyć zwrotu książki.");
        return;
    }

    await loadBooks();
    await loadActiveLoans();
    updateFilterSummary();
    updateCatalog();
}

async function returnBook(bookId) {
    const loanId = activeLoansByBookId.get(bookId);
    if (!loanId) return;
    await returnLoanById(loanId, bookId);
}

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
    getMethodologies().forEach(m =>
        createFilterCheckbox(m, getMethodologyName(m), methodologyOptions, "methodology")
    );
}

function populateCategories() {
    categoryOptions.innerHTML = "";
    getCategories().forEach(c =>
        createFilterCheckbox(c, c, categoryOptions, "category")
    );
}

function getSelectedValues(selector) {
    return [...document.querySelectorAll(`${selector}:checked`)].map(cb => cb.value);
}

function setSelectedValues(selector, values) {
    const set = new Set(values);
    document.querySelectorAll(selector).forEach(cb => {
        cb.checked = set.has(cb.value);
    });
}

function updateFilterSummary() {
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");
    const total =
        methodologies.length +
        categories.length +
        (favoritesOnly ? 1 : 0) +
        (myLoansOnly ? 1 : 0);

    activeFiltersCount.textContent = total === 0
        ? "Nie wybrano dodatkowych filtrów"
        : `Wybrane filtry: ${total}`;

    methodologyFilter.querySelector("summary").textContent =
        methodologies.length === 0 ? "Wszystkie metodyki" : `Wybrano metodyki: ${methodologies.length}`;

    categoryFilter.querySelector("summary").textContent =
        categories.length === 0 ? "Wszystkie kategorie" : `Wybrano kategorie: ${categories.length}`;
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

    const query = params.toString();
    const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history.replaceState({}, "", nextUrl);
}

function applyUrlQuery() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) searchInput.value = q;

    const met = params.get("met");
    if (met) setSelectedValues(".methodology-checkbox", met.split(",").filter(Boolean));

    const cat = params.get("cat");
    if (cat) setSelectedValues(".category-checkbox", cat.split(",").filter(Boolean));

    const sort = params.get("sort");
    if (sort && [...sortFilter.options].some(opt => opt.value === sort)) {
        sortFilter.value = sort;
    }

    favoritesOnly = params.get("fav") === "1" && favoriteKeys.size > 0;
    myLoansOnly = params.get("loans") === "1" && Boolean(currentUser);
    updateFavoritesButton();
    updateAuthUI();
}

function getPolishWord(number, singular, plural2to4, pluralOther) {
    if (number === 1) return singular;
    const lastDigit = number % 10;
    const lastTwoDigits = number % 100;
    if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwoDigits >= 12 && lastTwoDigits <= 14)) {
        return plural2to4;
    }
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
    let searchFrom = 0;
    let cursor = 0;
    let hasMatch = false;

    while (searchFrom <= normalizedHaystack.length - cleanQuery.length) {
        const matchIdx = normalizedHaystack.indexOf(cleanQuery, searchFrom);
        if (matchIdx === -1) break;

        const start = indexMap[matchIdx];
        const end = indexMap[matchIdx + cleanQuery.length - 1] + 1;

        if (start > cursor) {
            container.appendChild(document.createTextNode(source.slice(cursor, start)));
        }

        const mark = document.createElement("mark");
        mark.className = "search-highlight";
        mark.textContent = source.slice(start, end);
        container.appendChild(mark);

        cursor = end;
        searchFrom = matchIdx + cleanQuery.length;
        hasMatch = true;
    }

    if (!hasMatch) {
        container.textContent = source;
        return;
    }
    if (cursor < source.length) {
        container.appendChild(document.createTextNode(source.slice(cursor)));
    }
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
        resultsCount.textContent = myLoansOnly
            ? "Brak aktywnych wypożyczeń"
            : favoritesOnly
                ? "Brak wybranych książek"
                : "Nie znaleziono książek";
        return;
    }

    noResults.hidden = true;

    const totalCopies = getTotalCopies(bookList);
    const booksToShow = bookList.slice(0, visibleLimit);
    const remaining = bookList.length - booksToShow.length;
    const query = searchInput.value;

    resultsCount.textContent =
        `Znaleziono ${bookList.length} ${getPolishWord(bookList.length, "tytuł", "tytuły", "tytułów")} (${totalCopies} ${getPolishWord(totalCopies, "egzemplarz", "egzemplarze", "egzemplarzy")})`;

    booksToShow.forEach(book => {
        const key = getBookKey(book);
        const isFav = favoriteKeys.has(key);

        const card = document.createElement("article");
        card.className = "book-card";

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
            if (favoriteKeys.has(key)) favoriteKeys.delete(key);
            else favoriteKeys.add(key);
            if (favoritesOnly && favoriteKeys.size === 0) favoritesOnly = false;
            saveFavorites();
            updateFavoritesButton();
            updateFilterSummary();
            updateCatalog();
        });

        top.append(title, favButton);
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

        const totalQty = Number(book.quantity) || 0;
        const hasAvailability = book.available_quantity !== undefined && book.available_quantity !== null;
        const availableQty = hasAvailability ? Number(book.available_quantity) : totalQty;

        const footerRow = document.createElement("div");
        footerRow.className = "book-footer-row";

        const location = document.createElement("p");
        location.className = "book-location";
        location.textContent = hasAvailability
            ? `Dostępne: ${availableQty} / ${totalQty}`
            : `Liczba egzemplarzy: ${totalQty}`;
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

        card.append(meta, footerRow);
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
        {
            favoritesOnly,
            favoriteKeys,
            myLoansOnly,
            loanedBookIds: new Set(activeLoansByBookId.keys())
        }
    );
    filteredBooks = sortBooks(filteredBooks, sortFilter.value);
    renderBooks(filteredBooks);
    syncUrlQuery();
}

function resetFilters() {
    searchInput.value = "";
    favoritesOnly = false;
    myLoansOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    document.querySelectorAll(".methodology-checkbox, .category-checkbox").forEach(cb => {
        cb.checked = false;
    });
    sortFilter.value = "title-asc";
    methodologyFilter.open = false;
    categoryFilter.open = false;
    updateFavoritesButton();
    updateAuthUI();
    updateFilterSummary();
    updateCatalog();
    renderAdminLoansPanel();
}

openAuthButton.addEventListener("click", () => openAuthModal(false));
closeAuthDialogButton.addEventListener("click", closeAuthModal);
toggleAuthModeButton.addEventListener("click", () => setAuthMode(!isRegisterMode));

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (!email || !email.includes("@")) {
        authError.textContent = "Wpisz poprawny adres e-mail.";
        authError.hidden = false;
        return;
    }
    if (password.length < 6) {
        authError.textContent = "Hasło musi mieć co najmniej 6 znaków.";
        authError.hidden = false;
        return;
    }
    if (!hasSupabaseConfig()) {
        authError.textContent = "Brak konfiguracji Supabase w js/supabase-config.js.";
        authError.hidden = false;
        return;
    }

    const sb = getSupabase();
    if (!sb) return;

    authError.hidden = true;
    authSubmit.disabled = true;

    try {
        const result = isRegisterMode
            ? await sb.auth.signUp({ email, password })
            : await sb.auth.signInWithPassword({ email, password });

        if (result.error) {
            authError.textContent = result.error.message || "Błąd uwierzytelniania.";
            authError.hidden = false;
            return;
        }
        if (isRegisterMode && !result.data.session) {
            authError.textContent = "Konto utworzone. Sprawdź skrzynkę e-mail i kliknij link aktywacyjny.";
            authError.hidden = false;
            return;
        }

        authForm.reset();
        closeAuthModal();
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
});

document.addEventListener("pointerdown", (event) => {
    if (!methodologyFilter.contains(event.target)) methodologyFilter.open = false;
    if (!categoryFilter.contains(event.target)) categoryFilter.open = false;
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        methodologyFilter.open = false;
        categoryFilter.open = false;
    }
});

searchInput.addEventListener("input", () => { visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); });
clearSearchButton.addEventListener("click", () => { searchInput.value = ""; visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); searchInput.focus(); });
sortFilter.addEventListener("change", () => { visibleLimit = BOOKS_PAGE_SIZE; updateCatalog(); });

favoritesOnlyButton.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    if (favoritesOnly) myLoansOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    updateFavoritesButton();
    updateAuthUI();
    updateFilterSummary();
    updateCatalog();
    renderAdminLoansPanel();
});

clearFavoritesButton.addEventListener("click", () => {
    favoriteKeys.clear();
    favoritesOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    saveFavorites();
    updateFavoritesButton();
    updateFilterSummary();
    updateCatalog();
});

myLoansButton.addEventListener("click", () => {
    myLoansOnly = !myLoansOnly;
    if (myLoansOnly) favoritesOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;
    updateFavoritesButton();
    updateAuthUI();
    updateFilterSummary();
    updateCatalog();
    renderAdminLoansPanel();
});

copyLinkButton.addEventListener("click", async () => {
    syncUrlQuery();
    const originalText = copyLinkButton.textContent;
    try {
        await navigator.clipboard.writeText(window.location.href);
        copyLinkButton.textContent = "Skopiowano link!";
    } catch {
        copyLinkButton.textContent = "Link w pasku adresu";
    }
    setTimeout(() => { copyLinkButton.textContent = originalText; }, 1800);
});

resetFiltersButton.addEventListener("click", resetFilters);
loadMoreButton.addEventListener("click", () => { visibleLimit += BOOKS_PAGE_SIZE; updateCatalog(); });
showAllButton.addEventListener("click", () => { visibleLimit = Infinity; updateCatalog(); });

methodologyFilter.addEventListener("toggle", () => { if (methodologyFilter.open) categoryFilter.open = false; });
categoryFilter.addEventListener("toggle", () => { if (categoryFilter.open) methodologyFilter.open = false; });

window.addEventListener("scroll", () => { scrollTopButton.hidden = window.scrollY < 450; }, { passive: true });
scrollTopButton.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: "smooth" }); });

window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installPwaButton.hidden = false;
});
installPwaButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => {});
    deferredInstallPrompt = null;
    installPwaButton.hidden = true;
});
window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installPwaButton.hidden = true;
});

async function initializeApp() {
    setCatalogDate();
    updateFavoritesButton();

    const sb = getSupabase();
    if (sb) {
        try {
            const { data } = await sb.auth.getSession();
            currentUser = data?.session?.user || null;

            sb.auth.onAuthStateChange(async (_event, session) => {
                currentUser = session?.user || null;
                await loadActiveLoans();
                await loadBooks();
                updateFilterSummary();
                updateCatalog();
            });
        } catch (err) {
            console.warn("Błąd sesji Supabase:", err);
        }
    }

    await loadActiveLoans();
    const loadedBooks = await loadBooks();

    if (loadedBooks.length === 0) {
        resultsCount.textContent = "Nie udało się załadować katalogu.";
        noResults.hidden = false;
        paginationControls.hidden = true;
        return;
    }

    populateMethodologies();
    populateCategories();
    applyUrlQuery();
    updateFilterSummary();
    updateCatalog();
    renderAdminLoansPanel();
}

initializeApp();