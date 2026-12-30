// ==========================================
// KATALOG KSIĄŻEK - LOGIKA + SUPABASE
// ==========================================

let books = [];
let supabaseClient = null;

function getSupabase() {
    if (supabaseClient) return supabaseClient;

    if (
        !window.supabase ||
        typeof window.supabase.createClient !== "function" ||
        typeof SUPABASE_CONFIG !== "object" ||
        !SUPABASE_CONFIG.url ||
        !SUPABASE_CONFIG.anonKey ||
        SUPABASE_CONFIG.anonKey === "publishable" ||
        SUPABASE_CONFIG.anonKey.includes("WKLEJ_TUTAJ")
    ) {
        return null;
    }

    const cleanUrl = SUPABASE_CONFIG.url.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");

    supabaseClient = window.supabase.createClient(
        cleanUrl,
        SUPABASE_CONFIG.anonKey
    );

    return supabaseClient;
}

const methodologyNames = {
    "kadra-zuchowa": "Kadra zuchowa",
    "kadra-harcerska": "Kadra harcerska",
    "kadra-starszoharcerska": "Kadra starszoharcerska",
    "harcerze-starsi": "Harcerze starsi",
    "kadra-wedrownicza": "Kadra wędrownicza",
    "wedrownicy": "Wędrownicy (i instruktorzy)",
    "inne-harcerskie": "Inne książki harcerskie",
    "nieharcerskie": "Książki nieharcerskie"
};

const methodologyOrder = [
    "kadra-zuchowa",
    "kadra-harcerska",
    "kadra-starszoharcerska",
    "harcerze-starsi",
    "kadra-wedrownicza",
    "wedrownicy",
    "inne-harcerskie",
    "nieharcerskie"
];

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\u0142/g, "l")
        .trim();
}

function getBookKey(book) {
    if (book.id !== undefined && book.id !== null) {
        return `id:${book.id}`;
    }
    return `${normalizeText(book.title)}||${normalizeText(book.author)}||${Number(book.quantity) || 0}`;
}

function getBookMethodologies(book) {
    let methodologies = [];

    if (Array.isArray(book.methodologies)) {
        methodologies = book.methodologies;
    } else if (book.methodology) {
        methodologies = [book.methodology];
    }

    return methodologies
        .filter(Boolean)
        .map(normalizeMethodology)
        .filter((methodology, index, array) =>
            array.indexOf(methodology) === index
        );
}

function normalizeMethodology(methodology) {
    const aliases = {
        "zuchowa": "kadra-zuchowa",
        "harcerska": "kadra-harcerska",
        "starszoharcerska": "kadra-starszoharcerska",
        "wędrownicza": "kadra-wedrownicza",
        "wedrownicza": "kadra-wedrownicza",
        "instruktorska": "wedrownicy"
    };

    return aliases[methodology] || methodology;
}

function getBookCategories(book) {
    if (Array.isArray(book.categories)) {
        return book.categories.filter(Boolean);
    }

    return book.category ? [book.category] : [];
}

function getBookAvailableQuantity(book) {
    const total = Number(book.quantity) || 0;
    if (book.available_quantity !== undefined && book.available_quantity !== null) {
        return Math.max(0, Number(book.available_quantity) || 0);
    }
    return total;
}

async function loadBooks() {
    const sb = getSupabase();

    if (sb) {
        try {
            const { data, error } = await sb.rpc("get_books_with_availability");

            if (!error && Array.isArray(data)) {
                books = data;
                return books;
            }
            console.warn("Supabase RPC books fallback:", error);
        } catch (err) {
            console.warn("Błąd Supabase RPC przy ładowaniu książek:", err);
        }
    }

    try {
        const response = await fetch("data/books.json");

        if (!response.ok) {
            throw new Error("Nie udało się pobrać katalogu książek.");
        }

        const rawBooks = await response.json();
        books = Array.isArray(rawBooks) ? rawBooks : [];
        return books;
    } catch (error) {
        console.error("Błąd podczas ładowania katalogu:", error);
        return [];
    }
}

function filterBooks(
    searchText = "",
    selectedMethodologies = [],
    selectedCategories = [],
    options = {}
) {
    const search = normalizeText(searchText);
    const favoritesOnly = Boolean(options.favoritesOnly);
    const favoriteKeys = options.favoriteKeys || new Set();
    const myLoansOnly = Boolean(options.myLoansOnly);
    const loanedBookIds = options.loanedBookIds || new Set();
    const availableOnly = Boolean(options.availableOnly);

    return books.filter(book => {
        if (favoritesOnly && !favoriteKeys.has(getBookKey(book))) {
            return false;
        }
        if (myLoansOnly && !loanedBookIds.has(book.id)) {
            return false;
        }
        if (availableOnly && getBookAvailableQuantity(book) <= 0) {
            return false;
        }

        const title = normalizeText(book.title);
        const author = normalizeText(book.author);

        const matchesSearch =
            !search || title.includes(search) || author.includes(search);

        const bookMethodologies = getBookMethodologies(book);

        const matchesMethodology =
            selectedMethodologies.length === 0 ||
            bookMethodologies.some(methodology =>
                selectedMethodologies.includes(methodology)
            );

        const bookCategories = getBookCategories(book);

        const matchesCategory =
            selectedCategories.length === 0 ||
            bookCategories.some(category =>
                selectedCategories.includes(category)
            );

        return matchesSearch && matchesMethodology && matchesCategory;
    });
}

function getMethodologyRank(book) {
    const ranks = getBookMethodologies(book)
        .map(m => methodologyOrder.indexOf(m))
        .filter(idx => idx !== -1);

    return ranks.length > 0 ? Math.min(...ranks) : methodologyOrder.length;
}

function sortBooks(bookList, sortOption = "title-asc") {
    const sortedBooks = [...bookList];

    switch (sortOption) {
        case "title-asc":
            sortedBooks.sort((a, b) =>
                (a.title || "").localeCompare(b.title || "", "pl")
            );
            break;

        case "title-desc":
            sortedBooks.sort((a, b) =>
                (b.title || "").localeCompare(a.title || "", "pl")
            );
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
                getMethodologyRank(a) - getMethodologyRank(b) ||
                (a.title || "").localeCompare(b.title || "", "pl")
            );
            break;

        case "quantity-desc":
            sortedBooks.sort((a, b) =>
                (Number(b.quantity) || 0) - (Number(a.quantity) || 0) ||
                (a.title || "").localeCompare(b.title || "", "pl")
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

    return [...categories].sort((a, b) =>
        a.localeCompare(b, "pl")
    );
}

function getTotalCopies(bookList = books) {
    return bookList.reduce(
        (total, book) => total + (Number(book.quantity) || 0),
        0
    );
}

function getTotalAvailableCopies(bookList = books) {
    return bookList.reduce(
        (total, book) => total + getBookAvailableQuantity(book),
        0
    );
}

function getTotalTitles(bookList = books) {
    return bookList.length;
}

function getMethodologyName(methodology) {
    const normalized = normalizeMethodology(methodology);
    return methodologyNames[normalized] || methodology;
}