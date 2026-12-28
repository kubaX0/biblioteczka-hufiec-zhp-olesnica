// ==========================================
// BIBLIOTECZKA HUFCA ZHP OLEŚNICA
// GŁÓWNY PLIK APLIKACJI
// ==========================================

const BOOKS_PAGE_SIZE = 24;
let visibleLimit = BOOKS_PAGE_SIZE;

const searchInput = document.getElementById("search-input");
const clearSearchButton = document.getElementById("clear-search");

const methodologyFilter = document.getElementById("methodology-filter");
const methodologyOptions = document.getElementById("methodology-options");

const categoryFilter = document.getElementById("category-filter");
const categoryOptions = document.getElementById("category-options");

const sortFilter = document.getElementById("sort-filter");

const resetFiltersButton = document.getElementById("reset-filters");
const activeFiltersCount = document.getElementById("active-filters-count");

const resultsCount = document.getElementById("results-count");
const booksContainer = document.getElementById("books-container");
const noResults = document.getElementById("no-results");

const paginationControls = document.getElementById("pagination-controls");
const paginationInfo = document.getElementById("pagination-info");
const loadMoreButton = document.getElementById("load-more-books");
const showAllButton = document.getElementById("show-all-books");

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

function updateFilterSummary() {
    const methodologies = getSelectedValues(".methodology-checkbox");
    const categories = getSelectedValues(".category-checkbox");
    const total = methodologies.length + categories.length;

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
        resultsCount.textContent = "Nie znaleziono książek";
        return;
    }

    noResults.hidden = true;

    const totalCopies = getTotalCopies(bookList);
    const booksToShow = bookList.slice(0, visibleLimit);
    const remaining = bookList.length - booksToShow.length;

    resultsCount.textContent =
        `Znaleziono ${bookList.length} ${getPolishWord(bookList.length, "tytuł", "tytuły", "tytułów")} (${totalCopies} ${getPolishWord(totalCopies, "egzemplarz", "egzemplarze", "egzemplarzy")})`;

    booksToShow.forEach(book => {
        const card = document.createElement("article");
        card.className = "book-card";

        const title = document.createElement("h3");
        title.className = "book-title";
        title.textContent = book.title;

        const author = document.createElement("p");
        author.className = "book-author";
        author.textContent = book.author || "Autor nieustalony";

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

        card.appendChild(title);
        card.appendChild(author);
        card.appendChild(meta);
        card.appendChild(location);

        booksContainer.appendChild(card);
    });

    if (remaining > 0) {
        paginationControls.hidden = false;
        paginationInfo.textContent =
            `Wyświetlono ${booksToShow.length} z ${bookList.length} tytułów`;

        const nextBatch = Math.min(BOOKS_PAGE_SIZE, remaining);
        loadMoreButton.textContent =
            `Rozwiń więcej (+${nextBatch})`;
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
        categories
    );

    filteredBooks = sortBooks(filteredBooks, sortOption);
    renderBooks(filteredBooks);
}

function resetFilters() {
    searchInput.value = "";
    visibleLimit = BOOKS_PAGE_SIZE;

    document.querySelectorAll(
        ".methodology-checkbox, .category-checkbox"
    ).forEach(checkbox => {
        checkbox.checked = false;
    });

    sortFilter.value = "title-asc";

    methodologyFilter.open = false;
    categoryFilter.open = false;

    updateFilterSummary();
    updateCatalog();
}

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

resetFiltersButton.addEventListener("click", resetFilters);

loadMoreButton.addEventListener("click", () => {
    visibleLimit += BOOKS_PAGE_SIZE;
    updateCatalog();
});

showAllButton.addEventListener("click", () => {
    visibleLimit = Infinity;
    updateCatalog();
});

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

async function initializeApp() {
    const loadedBooks = await loadBooks();

    if (loadedBooks.length === 0) {
        resultsCount.textContent = "Nie udało się załadować katalogu.";
        noResults.hidden = false;
        paginationControls.hidden = true;
        return;
    }

    populateMethodologies();
    populateCategories();
    updateFilterSummary();
    updateCatalog();
}

initializeApp();