
// =====================================
// MICHAL STROFF - WEBSITE JAVASCRIPT
// =====================================

// 1. AUTOMATICKÉ OZNAČENÍ AKTIVNÍ STRÁNKY

const currentPath = window.location.pathname;

document.querySelectorAll("nav a").forEach(link => {
    const linkPath = new URL(link.href).pathname;

    if (linkPath === currentPath) {
        link.classList.add("active");
    } else {
        link.classList.remove("active");
    }
});

// 2. PŘEPÍNÁNÍ JAZYKA SE ZACHOVÁNÍM SEKCE

const routes = {
    cs: {
        home: "index.html",
        lectures: "prednasky.html",
        notes: "skripta.html"
    },
    en: {
        home: "en/index.html",
        lectures: "en/lectures.html",
        notes: "en/notes.html"
    }
};

const segments = window.location.pathname.split("/").filter(Boolean);
const filename = segments.at(-1) || "index.html";

let currentPage = "home";

if (filename === "prednasky.html" || filename === "lectures.html") {
    currentPage = "lectures";
} else if (filename === "skripta.html" || filename === "notes.html") {
    currentPage = "notes";
}

const baseSegments = segments.slice(0, -1);

if (baseSegments.at(-1) === "en") {
    baseSegments.pop();
}

const basePath = "/" + (baseSegments.length
    ? baseSegments.join("/") + "/"
    : "");

document.querySelectorAll("[data-language]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const targetLanguage = link.dataset.language;
        const targetUrl = basePath + routes[targetLanguage][currentPage];

        window.location.href = targetUrl;
    });
});
