
// =====================================
// MICHAL STROFF - WEBSITE JAVASCRIPT
// =====================================


// 1. ZJIŠTĚNÍ JAZYKA STRÁNKY

const currentLanguage = document.documentElement.lang || "cs";


// 2. ZAPAMATOVÁNÍ JAZYKA

localStorage.setItem("preferredLanguage", currentLanguage);


// 3. AUTOMATICKÉ OZNAČENÍ AKTIVNÍ STRÁNKY

const currentPath = window.location.pathname;

document.querySelectorAll("nav a").forEach(link => {

    const linkPath = new URL(link.href).pathname;

    if (linkPath === currentPath) {
        link.classList.add("active");
    } else {
        link.classList.remove("active");
    }

});


// 4. JAZYKOVÝ PŘEPÍNAČ

document.querySelectorAll("[data-language]").forEach(button => {

    button.addEventListener("click", () => {

        const language = button.dataset.language;

        localStorage.setItem("preferredLanguage", language);

    });

});
