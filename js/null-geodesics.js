// =====================================
// NULOVÉ GEODETIKY – INTERAKTIVNÍ SIMULACE
// =====================================
console.log("Nulové geodetiky: JavaScript byl načten.");

let pyodide = null;

// HTML elementy
const betaInput = document.getElementById("beta-input");
const generateButton = document.getElementById("generate-button");
const statusElement = document.getElementById("simulation-status");
const plotContainer = document.getElementById("plot-container");
const downloadButton = document.getElementById("download-button");


// =====================================
// 1. NAČTENÍ PYTHONU A KNIHOVEN
// =====================================

async function initializePython() {

    if (pyodide !== null) {
        return;
    }

    statusElement.textContent = "Načítám Python a knihovny NumPy a Matplotlib...";

    pyodide = await loadPyodide();

    await pyodide.loadPackage(["numpy", "matplotlib"]);

    statusElement.textContent = "Python je připraven.";
}


// =====================================
// 2. PYTHONOVÝ VÝPOČET
// =====================================

const pythonCode = String.raw`
import numpy as np
import matplotlib.pyplot as plt
import io
import base64

# =====================================
# PARAMETRY
# =====================================

beta = float(beta_js)

R = 5
k = 2/R - beta**2
m = 10

plt.figure(figsize=(8, 8))

# =====================================
# VÝVOJOVÁ FUNKCE FLRW
# =====================================

if beta < np.sqrt(2/R):

    Ra = 2/k

    def tau(x, rm):
        return np.sqrt(Ra**3/2)*(
            np.arccos(np.sqrt(x/rm))
            + np.sqrt(x/rm)*np.sqrt(1-x/rm)
            - np.arccos(np.sqrt(R/Ra))
            - np.sqrt(R/Ra)*np.sqrt(1-R/Ra)
        )

    x = np.linspace(0, R, 1000)

    # i=0 vynecháváme, protože rm=0 není definováno
    for i in range(1, m+1):
        y = tau(x, i/m*Ra)
        plt.plot(x, y, "m")

    plt.fill_between(x, tau(x, Ra), alpha=0.15, color="m")

    plt.ylim(0, tau(0, Ra)*1.67)

    horizon = tau(2, Ra)
    x1, y1 = [2, 2], [horizon, tau(0, Ra)*2]

    plt.plot(x1, y1, linestyle="--", color="k")


elif beta > np.sqrt(2/R):

    def tau(x, rp):
        return -np.sqrt(beta**2-2/R)**(-3)*(
            np.sqrt(((beta**2*R-2)*x/rp)**2
            + 2*x/rp*(beta**2*R-2))
            - np.arccosh((beta**2*R-2)*x/rp + 1)
            - np.sqrt((beta**2*R-2)**2 + 2*(beta**2*R-2))
            + np.arccosh(beta**2*R - 1)
        )

    x = np.linspace(0, R, 1000)

    for i in range(1, m+1):
        y = tau(x, i/m*R)
        plt.plot(x, y, "m")

    plt.fill_between(x, tau(x, R), alpha=0.15, color="m")

    plt.ylim(0, tau(0, R)*1.67)

    horizon = tau(2, R)
    x1, y1 = [2, 2], [horizon, tau(0, R)*2]

    plt.plot(x1, y1, linestyle="--", color="k")


else:

    def tau(x, rp):
        return (
            -2/3*rp/np.sqrt(2/rp)*(x/rp)**(3/2)
            + 2/3*rp/np.sqrt(2/rp)
        )

    x = np.linspace(0, R, 1000)

    for i in range(1, m+1):
        y = tau(x, i/m*R)
        plt.plot(x, y, "m")

    plt.fill_between(x, tau(x, R), alpha=0.15, color="m")

    plt.ylim(0, tau(0, R)*1.67)

    horizon = tau(2, R)
    x1, y1 = [2, 2], [horizon, tau(0, R)*2]

    plt.plot(x1, y1, linestyle="--", color="k")


# =====================================
# NULOVÉ GEODETIKY
# =====================================

for i in range(10):

    rmin = i/10*R
    taumin = 0
    rmax = R

    n = 100

    dr = (rmax-rmin)/n

    rhat_values = np.linspace(rmin, rmax, n)

    tau_geo = taumin

    geodesic_tau = []
    geodesic_r = []

    for rhat in rhat_values:

        if beta < np.sqrt(2/R):

            etamin = np.arccos(1-R*beta**2)

            eta = (
                np.arcsin(np.sqrt(k)*rhat/R)
                - np.arcsin(np.sqrt(k)*rmin/R)
                + etamin
            )

            A = 1/(R*k)*(1 + np.cos(eta))

            tau_geo = 1/k**(3/2)*(
                eta + np.sin(eta) - etamin - np.sin(etamin)
            )

            geodesic_tau.append(tau_geo)
            geodesic_r.append(rhat*A)

        elif beta > np.sqrt(2/R):

            etamin = np.arccosh(R*beta**2-1)

            eta = (
                -np.arcsinh(np.sqrt(-k)*rhat/R)
                + np.arcsinh(np.sqrt(-k)*rmin/R)
                + etamin
            )

            A = 1/(R*k)*(1 - np.cosh(eta))

            tau_geo = -1/(-k)**(3/2)*(
                -eta + np.sinh(eta) + etamin - np.sinh(etamin)
            )

            geodesic_tau.append(tau_geo)
            geodesic_r.append(rhat*A)

        else:

            A = (1-3/np.sqrt(2*R**3)*tau_geo)**(2/3)

            geodesic_tau.append(tau_geo)
            geodesic_r.append(rhat*A)

            dtau = A / np.sqrt(
                1+(beta**2-2/R)*rhat**2/R**2
            )

            tau_geo += dtau*(rmax-rmin)/n

    plt.plot(
        geodesic_r,
        geodesic_tau,
        linewidth=1.5,
        color="orange"
    )


# =====================================
# POPISKY A VZHLED GRAFU
# =====================================

plt.text(
    0.95, 0.95,
    rf"$\beta = {beta}$",
    transform=plt.gca().transAxes,
    fontsize=20,
    ha="right",
    va="top"
)

plt.xlim(0, 6)

plt.yticks(fontsize="15")
plt.xticks(fontsize="15")

plt.grid(True, linestyle="-", linewidth=0.5, alpha=0.25)

plt.legend()

plt.xlabel(r"$\frac{r}{M}$", fontsize="30")
plt.ylabel(r"$\frac{\tau}{M}$", fontsize="30")


# =====================================
# EXPORT PNG PRO JAVASCRIPT
# =====================================

buffer = io.BytesIO()

plt.savefig(
    buffer,
    format="png",
    dpi=180,
    bbox_inches="tight"
)

plt.close()

buffer.seek(0)

png_base64 = base64.b64encode(
    buffer.getvalue()
).decode("ascii")

png_base64
`;

// =====================================
// 3. GENEROVÁNÍ GRAFU
// =====================================

generateButton.addEventListener("click", async () => {

    const beta = Number(betaInput.value);

    if (!Number.isFinite(beta) || beta < 0 || beta > 2) {
        statusElement.textContent =
            "Zadejte hodnotu β v rozsahu 0 až 2.";
        return;
    }

    generateButton.disabled = true;
    downloadButton.hidden = true;

    try {

        await initializePython();

        statusElement.textContent =
            "Počítám geodetiky a vykresluji graf...";

        pyodide.globals.set("beta_js", beta);

        const pngBase64 = await pyodide.runPythonAsync(pythonCode);

        const imageUrl = "data:image/png;base64," + pngBase64;

        // Zobrazení grafu
        plotContainer.innerHTML = "";

        const img = document.createElement("img");

        img.src = imageUrl;
        img.alt = `Nulové geodetiky pro beta = ${beta}`;

        plotContainer.appendChild(img);

        // Název staženého souboru
        const filename =
            `null-geodesics-beta-${beta.toFixed(2)}.png`;

        downloadButton.href = imageUrl;
        downloadButton.download = filename;
        downloadButton.textContent = `Stáhnout ${filename}`;

        downloadButton.hidden = false;

        statusElement.textContent =
            `Graf byl úspěšně vygenerován pro β = ${beta.toFixed(2)}.`;

    } catch (error) {

        console.error(error);

        statusElement.textContent =
            "Při výpočtu nastala chyba: " + error.message;

    } finally {

        generateButton.disabled = false;

    }

});

console.log("Tlačítko:", generateButton);
