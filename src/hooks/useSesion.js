
import { useEffect, useState } from "react";
import API, { apiFetch, renovarSesion } from "../config/apiClient";

export default function useSesion() {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        let cancelado = false;
        let ultimaRenovacion = Date.now();
        let ultimaActividad = Date.now();

        const verificarSesion = async (renovarSiVence = false) => {
            try {
                if (
                    renovarSiVence &&
                    Date.now() - ultimaRenovacion >= 10 * 60 * 1000
                ) {
                    ultimaRenovacion = Date.now();
                    await renovarSesion({ forzar: true });
                }

                const response = await apiFetch(`${API}/auth/me`);

                if (!response.ok) {
                    if (!cancelado && response.status === 401) {
                        setUsuario(null);
                        setError(false);
                        sessionStorage.removeItem("usuario");
                    } else if (!cancelado) {
                        setError(true);
                    }
                    return;
                }

                const data = await response.json();

                if (!cancelado) {
                    if (!data.usuario) {
                        setUsuario(null);
                        setError(false);
                        sessionStorage.removeItem("usuario");
                        return;
                    }

                    setUsuario(data.usuario);
                    setError(false);
                    sessionStorage.setItem("usuario", JSON.stringify(data.usuario));
                }

            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);
                if (!cancelado) setError(true);

            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        const recuperarSesion = () => {
            if (document.visibilityState === "hidden" || !navigator.onLine) {
                return;
            }

            ultimaActividad = Date.now();
            verificarSesion(true);
        };

        const registrarActividad = () => {
            if (document.visibilityState !== "visible") return;

            ultimaActividad = Date.now();

            if (Date.now() - ultimaRenovacion >= 10 * 60 * 1000) {
                verificarSesion(true);
            }
        };

        const cerrarSesion = () => {
            if (cancelado) return;
            setUsuario(null);
            setError(false);
            setCargando(false);
            sessionStorage.removeItem("usuario");
        };

        verificarSesion();
        window.addEventListener("focus", recuperarSesion);
        window.addEventListener("pageshow", recuperarSesion);
        window.addEventListener("online", recuperarSesion);
        window.addEventListener("factuplus:session-expired", cerrarSesion);
        document.addEventListener("visibilitychange", recuperarSesion);
        document.addEventListener("pointerdown", registrarActividad, { passive: true });
        document.addEventListener("touchstart", registrarActividad, { passive: true });
        document.addEventListener("keydown", registrarActividad);
        document.addEventListener("scroll", registrarActividad, { passive: true });

        const temporizador = window.setInterval(() => {
            if (
                document.visibilityState === "visible" &&
                document.hasFocus() &&
                navigator.onLine &&
                Date.now() - ultimaActividad < 5 * 60 * 1000 &&
                Date.now() - ultimaRenovacion >= 10 * 60 * 1000
            ) {
                verificarSesion(true);
            }
        }, 5 * 60 * 1000);

        return () => {
            cancelado = true;
            window.removeEventListener("focus", recuperarSesion);
            window.removeEventListener("pageshow", recuperarSesion);
            window.removeEventListener("online", recuperarSesion);
            window.removeEventListener("factuplus:session-expired", cerrarSesion);
            document.removeEventListener("visibilitychange", recuperarSesion);
            document.removeEventListener("pointerdown", registrarActividad);
            document.removeEventListener("touchstart", registrarActividad);
            document.removeEventListener("keydown", registrarActividad);
            document.removeEventListener("scroll", registrarActividad);
            window.clearInterval(temporizador);
        };
    }, []);

    return { usuario, cargando, error };
}
