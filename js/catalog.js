// ==========================================
// KATALOG KSIĄŻEK - LOGIKA
// ==========================================

let books = [];

const methodologyNames = {
    zuchowa: "Metodyka zuchowa",
    harcerska: "Metodyka harcerska",
    starszoharcerska: "Metodyka starszoharcerska",
    wędrownicza: "Metodyka wędrownicza (i instruktorska)",
    wedrownicza: "Metodyka wędrownicza (i instruktorska)",
    instruktorska: "Metodyka wędrownicza (i instruktorska)",
    "inne-harcerskie": "Inne książki harcerskie",
    nieharcerskie: "Książki nieharcerskie"
};

const methodologyOrder = [
    "zuchowa",
    "harcerska",
    "starszoharcerska",
    "wędrownicza",
    "inne-harcerskie",
    "nieharcerskie"
];

// Normalizuje metodykę instruktorską do wędrowniczej.
function normalizeMethodology(methodology) {
    if (methodology === "instruktorska" || methodology === "wedrownicza") {
        return "wędrownicza";
    }

    return methodology;
}

// Zwraca wszystkie kategorie książki.
// Obsługuje zarówno nowy format "categories", jak i stary "category".
function getBookCategories(book) {
    if (Array.isArray(book.categories)) {
        return book.categories.filter(Boolean);
    }

    return book.category ? [book.category] : [];
}

async function loadBooks() {
    try {
        const response = await fetch("data/books.json");

        if (!response.ok) {
            throw new Error("Nie udało się pobrać katalogu książek.");
        }

        books = await response.json();
        return books;
    } catch (error) {
        console.error("Błąd podczas ładowania katalogu:", error);
        return [];
    }
}

function filterBooks(searchText = "", selectedMethodologies = [], selectedCategories = []) {
    const search = searchText.toLowerCase().trim();

    return books.filter(book => {
        const title = (book.title || "").toLowerCase();
        const author = (book.author || "").toLowerCase();

        const matchesSearch =
            title.includes(search) || author.includes(search);

        const bookMethodology = normalizeMethodology(book.methodology);

        const matchesMethodology =
            selectedMethodologies.length === 0 ||
            selectedMethodologies.includes(bookMethodology);

        const bookCategories = getBookCategories(book);

        const matchesCategory =
            selectedCategories.length === 0 ||
            bookCategories.some(category => selectedCategories.includes(category));

        return matchesSearch && matchesMethodology && matchesCategory;
    });
}

function sortBooks(bookList, sortOption = "title-asc") {
    const sortedBooks = [...bookList];

    switch (sortOption) {
        case "title-asc":
            sortedBooks.sort((a, b) => a.title.localeCompare(b.title, "pl"));
            break;

        case "title-desc":
            sortedBooks.sort((a, b) => b.title.localeCompare(a.title, "pl"));
            break;

        case "author-asc":
            sortedBooks.sort((a, b) =>
                (a.author || "").localeCompare(b.author || "", "pl")
            );
            break;

        case "author-desc":
            sortedBooks.sort((a, b) =>
                (b.author || "").localeCompare(a.author || "", "pl")
            );
            break;

        case "methodology":
            sortedBooks.sort((a, b) =>
                methodologyOrder.indexOf(normalizeMethodology(a.methodology)) -
                methodologyOrder.indexOf(normalizeMethodology(b.methodology)) ||
                a.title.localeCompare(b.title, "pl")
            );
            break;
    }

    return sortedBooks;
}

function getMethodologies() {
    return methodologyOrder;
}

function getCategories() {
    const categories = new Set();

    books.forEach(book => {
        getBookCategories(book).forEach(category => {
            categories.add(category);
        });
    });

    return [...categories].sort((a, b) => a.localeCompare(b, "pl"));
}

function getTotalCopies(bookList = books) {
    return bookList.reduce(
        (total, book) => total + (Number(book.quantity) || 0),
        0
    );
}

function getTotalTitles(bookList = books) {
    return bookList.length;
}

function getMethodologyName(methodology) {
    return methodologyNames[normalizeMethodology(methodology)] || methodology;
}