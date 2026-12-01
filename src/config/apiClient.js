import API_CONFIGURADA from "./api.js";

const API = (
    import.meta.env?.VITE_API_URL ||
    (import.meta.env?.PROD && API_CONFIGURADA === "http://localhost:8000"
        ? "https://api.factuplus.com.do"
        : API_CONFIGURADA)
).replace(/\/+$/, "");

const REFRESH_LOCK_NAME = "factuplus-auth-refresh";
const REFRESH_LOCK_KEY = "factuplus:auth:refresh-lock";
const LAST_REFRESH_KEY = "factuplus:auth:last-refresh";
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

let refreshEnCurso = null;

const esperar = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

function leerUltimoRefresh() {
    try {
        return Number(localStorage.getItem(LAST_REFRESH_KEY)) || 0;
    } catch {
        return 0;
    }
}

function registrarRefresh() {
    try {
        localStorage.setItem(LAST_REFRESH_KEY, String(Date.now()));
    } catch {
        // The timestamp is coordination metadata; authentication remains cookie-based.
    }
}

function liberarBloqueo(propietario) {
    try {
        const actual = JSON.parse(
            localStorage.getItem(REFRESH_LOCK_KEY) || "null"
        );
        if (actual?.propietario === propietario) {
            localStorage.removeItem(REFRESH_LOCK_KEY);
        }
    } catch (error) {
        if (!(error instanceof DOMException && error.name === "SecurityError")) {
            throw error;
        }
    }
}

async function conBloqueoEntrePestanas(callback) {
    const webLocks = globalThis.navigator?.locks;

    if (webLocks?.request) {
        return webLocks.request(REFRESH_LOCK_NAME, callback);
    }

    try {
        localStorage.getItem(REFRESH_LOCK_KEY);
    } catch (error) {
        if (error instanceof DOMException && error.name === "SecurityError") {
            return callback();
        }
        throw error;
    }

    const propietario =
        globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random()}`;
    const limite = Date.now() + 65000;

    while (Date.now() < limite) {
        let bloqueoActual = null;

        try {
            bloqueoActual = JSON.parse(
                localStorage.getItem(REFRESH_LOCK_KEY) || "null"
            );
        } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
        }

        if (
            !bloqueoActual ||
            !Number.isFinite(bloqueoActual.vence) ||
            bloqueoActual.vence < Date.now()
        ) {
            localStorage.setItem(
                REFRESH_LOCK_KEY,
                JSON.stringify({
                    propietario,
                    vence: Date.now() + 60000
                })
            );

            await esperar(100 + Math.random() * 100);

            const verificado = JSON.parse(
                localStorage.getItem(REFRESH_LOCK_KEY) || "null"
            );

            if (verificado?.propietario === propietario) {
                let resultado;

                try {
                    resultado = await callback();
                } catch (error) {
                    try {
                        liberarBloqueo(propietario);
                    } catch {
                        // Preserve the original refresh error.
                    }
                    throw error;
                }

                liberarBloqueo(propietario);
                return resultado;
            }
        }

        await esperar(100 + Math.random() * 150);
    }

    throw new Error("No se pudo coordinar la renovación de sesión entre pestañas");
}

async function renovarConCookie({ forzar }) {
    const sesion = await fetch(`${API}/auth/me`, {
        method: "GET",
        credentials: "include"
    });

    if (sesion.ok) {
        if (!forzar || Date.now() - leerUltimoRefresh() < REFRESH_INTERVAL_MS) {
            return true;
        }
    } else if (sesion.status !== 401) {
        throw new Error(`No se pudo comprobar la sesión (${sesion.status})`);
    }

    const response = await fetch(`${API}/auth/refresh`, {
        method: "POST",
        credentials: "include"
    });

    if (response.ok) {
        registrarRefresh();
        return true;
    }

    if (response.status === 401 || response.status === 403) {
        return false;
    }

    throw new Error(`No se pudo renovar la sesión (${response.status})`);
}

export async function renovarSesion({ forzar = false } = {}) {
    if (refreshEnCurso) {
        return refreshEnCurso;
    }

    refreshEnCurso = conBloqueoEntrePestanas(() =>
        renovarConCookie({ forzar })
    ).finally(() => {
        refreshEnCurso = null;
    });

    return refreshEnCurso;
}

export async function apiFetch(url, options = {}) {
    const requestOptions = {
        ...options,
        credentials: options.credentials || "include"
    };

    const response = await fetch(url, requestOptions);

    if (response.status !== 401 || url === `${API}/auth/refresh`) {
        return response;
    }

    const renovada = await renovarSesion();

    if (!renovada) {
        window.dispatchEvent(new Event("factuplus:session-expired"));
        return response;
    }

    return fetch(url, requestOptions);
}

export default API;
