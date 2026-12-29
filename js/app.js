// ==========================================
// BIBLIOTECZKA HUFCA ZHP OLEŚNICA
// GŁÓWNY PLIK APLIKACJI
// ==========================================

const BOOKS_PAGE_SIZE = 24;
const FAVORITES_STORAGE_KEY = "biblioteczka_zhp_favorites_v1";

let visibleLimit = BOOKS_PAGE_SIZE;
let favoritesOnly = false;
let favoriteKeys = loadFavorites();
let deferredInstallPrompt = null;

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
const copyLinkButton = document.getElementById("copy-link-button");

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
    } catch {
        // Ignoruj błędy pamięci przeglądarki
    }
}

function updateFavoritesButton() {
    const count = favoriteKeys.size;
    favoritesOnlyButton.textContent = `Wybrane (${count})`;
    favoritesOnlyButton.setAttribute("aria-pressed", String(favoritesOnly));
    clearFavoritesButton.hidden = count === 0;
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

    wrapper.appendChild(checkbox);
    wrapper.appendChild(text);
    container.appendChild(wrapper);

    checkbox.addEventListener("change", () => {
        visibleLimit = BOOKS_PAGE_SIZE;
        updateFilterSummary();
        updateCatalog();
    });
}

function populateMethodologies() {
    methodologyOptions.innerHTML = "";

    getMethodologies().forEach(methodology => {
        createFilterCheckbox(
            methodology,
            getMethodologyName(methodology),
            methodologyOptions,
            "methodology"
        );
    });
}

function populateCategories() {
    categoryOptions.innerHTML = "";

    getCategories().forEach(category => {
        createFilterCheckbox(
            category,
            category,
            categoryOptions,
            "category"
        );
    });
}

function getSelectedValues(selector) {
    return [...document.querySelectorAll(`${selector}:checked`)]
        .map(checkbox => checkbox.value);
}

function setSelectedValues(selector, values) {
    const set = new Set(values);
    document.querySelectorAll(selector).forEach(checkbox => {
        checkbox.checked = set.has(checkbox.value);
    });
}

function updateFilterSummary() {
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");
    const total = methodologies.length + categories.length + (favoritesOnly ? 1 : 0);

    activeFiltersCount.textContent = total === 0
        ? "Nie wybrano dodatkowych filtrów"
        : `Wybrane filtry: ${total}`;

    methodologyFilter.querySelector("summary").textContent =
        methodologies.length === 0
            ? "Wszystkie metodyki"
            : `Wybrano metodyki: ${methodologies.length}`;

    categoryFilter.querySelector("summary").textContent =
        categories.length === 0
            ? "Wszystkie kategorie"
            : `Wybrano kategorie: ${categories.length}`;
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
    updateFavoritesButton();
}

function getPolishWord(number, singular, plural2to4, pluralOther) {
    if (number === 1) return singular;

    const lastDigit = number % 10;
    const lastTwoDigits = number % 100;

    if (
        lastDigit >= 2 &&
        lastDigit <= 4 &&
        !(lastTwoDigits >= 12 && lastTwoDigits <= 14)
    ) {
        return plural2to4;
    }

    return pluralOther;
}

// Bezpieczne podświetlanie frazy z obsługą polskich znaków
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
        const ch = source[i];
        const norm = normalizeText(ch);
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

        if (colors[2]) {
            tag.style.setProperty("--tag-border-color", colors[2]);
        }
    }

    return tag;
}

function renderBooks(bookList) {
    booksContainer.innerHTML = "";

    if (bookList.length === 0) {
        noResults.hidden = false;
        paginationControls.hidden = true;
        resultsCount.textContent = favoritesOnly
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
        favButton.setAttribute(
            "aria-label",
            isFav ? `Usuń „${book.title}” z wybranych` : `Dodaj „${book.title}” do wybranych`
        );
        favButton.addEventListener("click", () => {
            if (favoriteKeys.has(key)) {
                favoriteKeys.delete(key);
            } else {
                favoriteKeys.add(key);
            }
            if (favoritesOnly && favoriteKeys.size === 0) {
                favoritesOnly = false;
            }
            saveFavorites();
            updateFavoritesButton();
            updateFilterSummary();
            updateCatalog();
        });

        top.appendChild(title);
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

        getBookMethodologies(book).forEach(methodology => {
            meta.appendChild(createMethodologyTag(methodology));
        });

        getBookCategories(book).forEach(categoryName => {
            const category = document.createElement("span");
            category.className = "book-tag category-tag";
            category.textContent = categoryName;
            meta.appendChild(category);
        });

        const location = document.createElement("p");
        location.className = "book-location";
        const quantity = Number(book.quantity) || 0;
        location.textContent = `Liczba egzemplarzy: ${quantity}`;

        card.appendChild(meta);
        card.appendChild(location);

        booksContainer.appendChild(card);
    });

    if (remaining > 0) {
        paginationControls.hidden = false;
        paginationInfo.textContent =
            `Wyświetlono ${booksToShow.length} z ${bookList.length} tytułów`;

        const nextBatch = Math.min(BOOKS_PAGE_SIZE, remaining);
        loadMoreButton.textContent = `Rozwiń więcej (+${nextBatch})`;
        showAllButton.hidden = false;
    } else {
        paginationControls.hidden = true;
    }
}

function updateCatalog() {
    const searchText = searchInput.value;
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");
    const sortOption = sortFilter.value;

    let filteredBooks = filterBooks(
        searchText,
        methodologies,
        categories,
        { favoritesOnly, favoriteKeys }
    );

    filteredBooks = sortBooks(filteredBooks, sortOption);
    renderBooks(filteredBooks);
    syncUrlQuery();
}

function resetFilters() {
    searchInput.value = "";
    favoritesOnly = false;
    visibleLimit = BOOKS_PAGE_SIZE;

    document.querySelectorAll(
        ".methodology-checkbox, .category-checkbox"
    ).forEach(checkbox => {
        checkbox.checked = false;
    });

    sortFilter.value = "title-asc";

    methodologyFilter.open = false;
    categoryFilter.open = false;

    updateFavoritesButton();
    updateFilterSummary();
    updateCatalog();
}

// Zamykanie filtrów po kliknięciu poza nimi i Escape
document.addEventListener("pointerdown", (event) => {
    if (!methodologyFilter.contains(event.target)) {
        methodologyFilter.open = false;
    }
    if (!categoryFilter.contains(event.target)) {
        categoryFilter.open = false;
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        methodologyFilter.open = false;
        categoryFilter.open = false;
    }
});

// Wyszukiwarka, filtry, sortowanie
searchInput.addEventListener("input", () => {
    visibleLimit = BOOKS_PAGE_SIZE;
    updateCatalog();
});

clearSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    visibleLimit = BOOKS_PAGE_SIZE;
    updateCatalog();
    searchInput.focus();
});

sortFilter.addEventListener("change", () => {
    visibleLimit = BOOKS_PAGE_SIZE;
    updateCatalog();
});

favoritesOnlyButton.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    visibleLimit = BOOKS_PAGE_SIZE;
    updateFavoritesButton();
    updateFilterSummary();
    updateCatalog();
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

copyLinkButton.addEventListener("click", async () => {
    syncUrlQuery();
    const url = window.location.href;
    const originalText = copyLinkButton.textContent;

    try {
        await navigator.clipboard.writeText(url);
        copyLinkButton.textContent = "Skopiowano link!";
    } catch {
        copyLinkButton.textContent = "Link w pasku adresu";
    }

    setTimeout(() => {
        copyLinkButton.textContent = originalText;
    }, 1800);
});

resetFiltersButton.addEventListener("click", resetFilters);

// Paginacja
loadMoreButton.addEventListener("click", () => {
    visibleLimit += BOOKS_PAGE_SIZE;
    updateCatalog();
});

showAllButton.addEventListener("click", () => {
    visibleLimit = Infinity;
    updateCatalog();
});

// Zamykanie drugiego <details>
methodologyFilter.addEventListener("toggle", () => {
    if (methodologyFilter.open) {
        categoryFilter.open = false;
    }
});

categoryFilter.addEventListener("toggle", () => {
    if (categoryFilter.open) {
        methodologyFilter.open = false;
    }
});

// Przycisk "Wróć na górę"
window.addEventListener("scroll", () => {
    scrollTopButton.hidden = window.scrollY < 450;
}, { passive: true });

scrollTopButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// Instalacja PWA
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
}

initializeApp();