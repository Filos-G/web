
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

const languageLinks = {
    cs: {
        home: "/index.html",
        lectures: "/prednasky.html",
        notes: "/skripta.html"
    },
    en: {
        home: "/en/index.html",
        lectures: "/en/lectures.html",
        notes: "/en/notes.html"
    }
};

const path = window.location.pathname;

let currentPage = "home";

if (path.endsWith("/prednasky.html") ||
    path.endsWith("/lectures.html")) {
    currentPage = "lectures";
}

if (path.endsWith("/skripta.html") ||
    path.endsWith("/notes.html")) {
    currentPage = "notes";
}

document.querySelectorAll("[data-language]").forEach(link => {
    link.addEventListener("click", () => {
        const targetLanguage = link.dataset.language;
        const targetUrl = languageLinks[targetLanguage][currentPage];

        link.href = targetUrl;
    });
});
