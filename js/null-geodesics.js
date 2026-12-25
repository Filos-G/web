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

const pythonCode = `
import numpy as np
import matplotlib.pyplot as plt
import io
import base64

# =====================================
# PARAMETRY
# =====================================

beta = float(beta_js)

R = 5
m = 10

critical_beta = np.sqrt(2/R)
k = 2/R - beta**2

# Rozlišení geodetik
n = 100

fig, ax = plt.subplots(figsize=(8, 8))

all_y = []


# =====================================
# VÝVOJOVÁ FUNKCE FLRW
# =====================================

if beta < critical_beta - 1e-10:

    # Uzavřený případ: k > 0

    geometry = "S^3"

    Ra = 2/k

    def tau_background(x, rm):

        x = np.asarray(x)

        z = np.clip(x/rm, 0, 1)

        return np.sqrt(Ra**3/2) * (
            np.arccos(np.sqrt(z))
            + np.sqrt(z)*np.sqrt(1-z)
            - np.arccos(np.sqrt(R/Ra))
            - np.sqrt(R/Ra)*np.sqrt(1-R/Ra)
        )

    # Pozadí
    for i in range(1, m+1):

        rp = i/m*Ra

        x = np.linspace(0, min(R, rp), 1000)

        y = tau_background(x, rp)

        ax.plot(x, y, "m")
        all_y.extend(y.tolist())

    x = np.linspace(0, R, 1000)

    y = tau_background(x, Ra)

    ax.fill_between(x, y, alpha=0.15, color="m")

    all_y.extend(y.tolist())

    horizon = float(tau_background(np.array([2.0]), Ra)[0])


elif beta > critical_beta + 1e-10:

    # Otevřený případ: k < 0

    geometry = "H^3"

    Ra = 0

    q = beta**2*R - 2

    def tau_background(x, rp):

        x = np.asarray(x)

        z = x/rp

        return -q**(-1.5) * (
            np.sqrt((q*z)**2 + 2*z*q)
            - np.arccosh(q*z + 1)
            - np.sqrt(q**2 + 2*q)
            + np.arccosh(beta**2*R - 1)
        )

    for i in range(1, m+1):

        rp = i/m*R

        x = np.linspace(0, R, 1000)

        y = tau_background(x, rp)

        ax.plot(x, y, "m")
        all_y.extend(y.tolist())

    x = np.linspace(0, R, 1000)

    y = tau_background(x, R)

    ax.fill_between(x, y, alpha=0.15, color="m")

    all_y.extend(y.tolist())

    horizon = float(tau_background(np.array([2.0]), R)[0])


else:

    # Plochý případ: k = 0

    geometry = "E^3"

    Ra = 0

    def tau_background(x, rp):

        return (
            -2/3*rp/np.sqrt(2/rp)*(x/rp)**(3/2)
            + 2/3*rp/np.sqrt(2/rp)
        )

    for i in range(1, m+1):

        rp = i/m*R

        x = np.linspace(0, R, 1000)

        y = tau_background(x, rp)

        ax.plot(x, y, "m")
        all_y.extend(y.tolist())

    x = np.linspace(0, R, 1000)

    y = tau_background(x, R)

    ax.fill_between(x, y, alpha=0.15, color="m")

    all_y.extend(y.tolist())

    horizon = float(tau_background(np.array([2.0]), R)[0])


# =====================================
# NULOVÉ GEODETIKY
# =====================================

for i in range(10):

    rmin = i/10*R
    taumin = 0
    rmax = R

    rhat_values = np.linspace(rmin, rmax, n)

    tau_geo = 0

    geodesic_tau = []
    geodesic_r = []

    for rhat in rhat_values:

        if beta < critical_beta - 1e-10:

            etamin = np.arccos(1-R*beta**2)

            eta = (
                np.arcsin(np.clip(np.sqrt(k)*rhat/R, -1, 1))
                - np.arcsin(np.clip(np.sqrt(k)*rmin/R, -1, 1))
                + etamin
            )

            A = 1/(R*k)*(1 + np.cos(eta))

            tau_geo = 1/k**(3/2)*(
                eta + np.sin(eta) - etamin - np.sin(etamin)
            )

            geodesic_tau.append(tau_geo)
            geodesic_r.append(rhat*A)


        elif beta > critical_beta + 1e-10:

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


    ax.plot(
        geodesic_r,
        geodesic_tau,
        linewidth=1.5,
        color="orange"
    )

    all_y.extend(geodesic_tau)


# =====================================
# ÚPRAVA GRAFU
# =====================================

ax.set_xlim(0, 6)

y_top = max(
    [y for y in all_y if np.isfinite(y)] + [horizon, 1]
) * 1.67

ax.set_ylim(0, y_top)

# Horizont
ax.plot(
    [2, 2],
    [horizon, y_top],
    linestyle="--",
    color="black"
)

ax.text(
    2.3, 0.95,
    r"$" + geometry + r"$",
    transform=ax.get_xaxis_transform(),
    fontsize=20,
    ha="center",
    va="top"
)

ax.text(
    0.95, 0.95,
    r"$\beta = " + f"{beta:.2f}" + r"$",
    transform=ax.transAxes,
    fontsize=20,
    ha="right",
    va="top"
)

ax.set_yticks(ax.get_yticks())
ax.tick_params(axis="both", labelsize=15)

ax.grid(
    True,
    linestyle="-",
    linewidth=0.5,
    alpha=0.25
)

ax.set_xlabel(r"$\\frac{r}{M}$", fontsize=30)
ax.set_ylabel(r"$\\frac{\\tau}{M}$", fontsize=30)

fig.tight_layout()


# =====================================
# EXPORT DO PNG
# =====================================

buffer = io.BytesIO()

fig.savefig(
    buffer,
    format="png",
    dpi=180,
    bbox_inches="tight"
)

plt.close(fig)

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
