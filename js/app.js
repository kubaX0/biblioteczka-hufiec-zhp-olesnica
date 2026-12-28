// ==========================================
// BIBLIOTECZKA HUFCA ZHP OLEŚNICA
// GŁÓWNY PLIK APLIKACJI
// ==========================================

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

const methodologyColors = {
    zuchowa: ["#f8c409", "#f6a11a"],
    harcerska: ["#afca0b", "#87a428"],
    starszoharcerska: ["#194093", "#26b4e6"],
    wędrownicza: ["#e30613", "#9b1006"],
    "inne-harcerskie": ["#80539b", "#5d2f88"],
    nieharcerskie: ["#717d85", "#a6adb3"]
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

function renderBooks(bookList) {
    booksContainer.innerHTML = "";

    if (bookList.length === 0) {
        noResults.hidden = false;
        resultsCount.textContent = "Nie znaleziono książek";
        return;
    }

    noResults.hidden = true;

    const totalCopies = getTotalCopies(bookList);

    resultsCount.textContent =
        `Znaleziono ${bookList.length} ${getPolishWord(bookList.length, "tytuł", "tytuły", "tytułów")} (${totalCopies} ${getPolishWord(totalCopies, "egzemplarz", "egzemplarze", "egzemplarzy")})`;

    bookList.forEach(book => {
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

        // Metodyka
        const methodology = document.createElement("span");
        methodology.className = "book-tag methodology-tag";
        methodology.textContent = getMethodologyName(book.methodology);

        const normalizedMethodology = normalizeMethodology(book.methodology);
        const colors = methodologyColors[normalizedMethodology];

        if (colors) {
            methodology.style.setProperty("--tag-color", colors[0]);
            methodology.style.setProperty("--tag-color-dark", colors[1]);
        }

        meta.appendChild(methodology);

        // Wszystkie kategorie książki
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

searchInput.addEventListener("input", updateCatalog);

clearSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    updateCatalog();
    searchInput.focus();
});

sortFilter.addEventListener("change", updateCatalog);
resetFiltersButton.addEventListener("click", resetFilters);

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
        return;
    }

    populateMethodologies();
    populateCategories();
    updateFilterSummary();
    updateCatalog();

    console.log("Katalog został załadowany.");
    console.log("Liczba tytułów:", getTotalTitles());
    console.log("Liczba egzemplarzy:", getTotalCopies());
}

initializeApp();