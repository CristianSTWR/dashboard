import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { Bell, CheckCheck, X } from "lucide-react";
import API, { apiFetch } from "../config/apiClient";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useEsPWA from "../hooks/useEsPWA";

async function leerRespuesta(response, mensajeError) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || mensajeError);
    }

    return data;
}

export default function PushNotificationsCenter() {
    const navigate = useNavigate();
    const esPWA = useEsPWA();
    const [pendientes, setPendientes] = useState(0);
    const [notificaciones, setNotificaciones] = useState([]);
    const [abierto, setAbierto] = useState(false);
    const [esMovil, setEsMovil] = useState(
        () =>
            typeof window !== "undefined" &&
            window.matchMedia("(max-width: 1024px)").matches
    );
    const [cargando, setCargando] = useState(false);
    const [procesando, setProcesando] = useState(false);
    const [error, setError] = useState("");
    const botonRef = useRef(null);
    const panelRef = useRef(null);
    const textoPendientes =
        pendientes === 1 ? "1 pendiente" : `${pendientes} pendientes`;

    useBloqueoModal(abierto && esMovil);

    const actualizarInsignia = useCallback(async (cantidad) => {
        const total = Math.max(0, Math.trunc(Number(cantidad) || 0));
        setPendientes(total);

        const appNavigator =
            typeof navigator === "undefined" ? null : navigator;
        if (!appNavigator) return;

        try {
            if (
                total > 0 &&
                typeof appNavigator.setAppBadge === "function"
            ) {
                await appNavigator.setAppBadge(total);
            } else if (total === 0) {
                if (typeof appNavigator.clearAppBadge === "function") {
                    await appNavigator.clearAppBadge();
                } else if (typeof appNavigator.setAppBadge === "function") {
                    await appNavigator.setAppBadge(0);
                }
            }
        } catch (badgeError) {
            console.warn("No se pudo actualizar la insignia de FactuPlus:", badgeError);
        }
    }, []);

    useEffect(() => {
        const consultaMovil = window.matchMedia("(max-width: 1024px)");
        const actualizarDispositivo = (event) => {
            setEsMovil(event.matches);
        };

        consultaMovil.addEventListener("change", actualizarDispositivo);
        return () => {
            consultaMovil.removeEventListener("change", actualizarDispositivo);
        };
    }, []);

    const consultarPendientes = useCallback(async () => {
        const response = await apiFetch(
            `${API}/push/notifications/unread-count`,
            { cache: "no-store" }
        );
        const data = await leerRespuesta(
            response,
            "No se pudo consultar el contador de notificaciones."
        );
        return Math.max(0, Number(data.pendientes) || 0);
    }, []);

    const marcarLeida = useCallback(async (notificationId) => {
        const response = await apiFetch(
            `${API}/push/notifications/${encodeURIComponent(notificationId)}/read`,
            { method: "POST" }
        );
        const data = await leerRespuesta(
            response,
            "No se pudo marcar la notificación como leída."
        );
        await actualizarInsignia(data.pendientes);
        setNotificaciones((actuales) =>
            actuales.filter(
                (notificacion) => notificacion.id !== notificationId
            )
        );
    }, [actualizarInsignia]);

    useEffect(() => {
        let activo = true;
        const sincronizar = async () => {
            try {
                const total = await consultarPendientes();
                if (activo) await actualizarInsignia(total);
            } catch (syncError) {
                console.error(
                    "ERROR SINCRONIZANDO NOTIFICACIONES PENDIENTES:",
                    syncError
                );
            }
        };
        const sincronizarSiVisible = () => {
            if (document.visibilityState === "visible") void sincronizar();
        };
        const recibirInsigniaPush = (event) => {
            if (
                event.data?.type === "factuplus:push-badge-updated" &&
                Number.isSafeInteger(event.data.pendientes) &&
                event.data.pendientes >= 0
            ) {
                void actualizarInsignia(event.data.pendientes);
            }
        };

        void sincronizar();
        const intervalo = window.setInterval(() => {
            if (document.visibilityState === "visible") void sincronizar();
        }, 60000);
        window.addEventListener("focus", sincronizarSiVisible);
        window.addEventListener("pageshow", sincronizarSiVisible);
        document.addEventListener("visibilitychange", sincronizarSiVisible);
        navigator.serviceWorker?.addEventListener(
            "message",
            recibirInsigniaPush
        );

        return () => {
            activo = false;
            window.clearInterval(intervalo);
            window.removeEventListener("focus", sincronizarSiVisible);
            window.removeEventListener("pageshow", sincronizarSiVisible);
            document.removeEventListener(
                "visibilitychange",
                sincronizarSiVisible
            );
            navigator.serviceWorker?.removeEventListener(
                "message",
                recibirInsigniaPush
            );
        };
    }, [actualizarInsignia, consultarPendientes]);

    useEffect(() => {
        if (!abierto) return undefined;

        const cerrarAlHacerClickAfuera = (event) => {
            if (
                botonRef.current?.contains(event.target) ||
                panelRef.current?.contains(event.target)
            ) return;

            setAbierto(false);
        };
        const cerrarConEscape = (event) => {
            if (event.key === "Escape") setAbierto(false);
        };

        document.addEventListener("pointerdown", cerrarAlHacerClickAfuera);
        document.addEventListener("keydown", cerrarConEscape);

        return () => {
            document.removeEventListener(
                "pointerdown",
                cerrarAlHacerClickAfuera
            );
            document.removeEventListener("keydown", cerrarConEscape);
        };
    }, [abierto]);

    useEffect(() => {
        if (!abierto) return undefined;

        let activo = true;
        const cargarNotificaciones = async () => {
            setCargando(true);
            setError("");

            try {
                const response = await apiFetch(
                    `${API}/push/notifications/pending?limite=50`,
                    { cache: "no-store" }
                );
                const data = await leerRespuesta(
                    response,
                    "No se pudieron cargar las notificaciones pendientes."
                );
                if (!activo) return;

                setNotificaciones(
                    Array.isArray(data.notificaciones)
                        ? data.notificaciones
                        : []
                );
                await actualizarInsignia(data.pendientes);
            } catch (loadError) {
                if (!activo) return;
                console.error(
                    "ERROR CARGANDO NOTIFICACIONES PENDIENTES:",
                    loadError
                );
                setError(
                    loadError.message ||
                        "No se pudieron cargar las notificaciones pendientes."
                );
            } finally {
                if (activo) setCargando(false);
            }
        };

        void cargarNotificaciones();
        return () => {
            activo = false;
        };
    }, [abierto, actualizarInsignia]);

    useEffect(() => {
        const parametros = new URLSearchParams(window.location.search);
        const notificationId = parametros.get("notificacion_id");
        if (!notificationId) return;

        parametros.delete("notificacion_id");
        const consulta = parametros.toString();
        window.history.replaceState(
            window.history.state,
            "",
            `${window.location.pathname}${consulta ? `?${consulta}` : ""}${window.location.hash}`
        );
        // Acknowledge a push notification opened by the operating system.
        // oxlint-disable-next-line react/set-state-in-effect
        void marcarLeida(notificationId).catch((readError) => {
            console.error(
                "ERROR MARCANDO COMO LEÍDA LA NOTIFICACIÓN ABIERTA:",
                readError
            );
        });
    }, [marcarLeida]);

    const abrirNotificacion = async (notificacion) => {
        setProcesando(true);
        setError("");

        try {
            await marcarLeida(notificacion.id);
            setAbierto(false);

            const destino = new URL(
                notificacion.url || "/inventario",
                window.location.origin
            );
            navigate(
                destino.origin === window.location.origin
                    ? `${destino.pathname}${destino.search}${destino.hash}`
                    : "/inventario"
            );
        } catch (readError) {
            console.error("ERROR ABRIENDO NOTIFICACIÓN:", readError);
            setError(
                readError.message || "No se pudo abrir la notificación."
            );
        } finally {
            setProcesando(false);
        }
    };

    const marcarTodasLeidas = async () => {
        setProcesando(true);
        setError("");

        try {
            const response = await apiFetch(
                `${API}/push/notifications/read-all`,
                { method: "POST" }
            );
            const data = await leerRespuesta(
                response,
                "No se pudieron marcar todas como leídas."
            );
            setNotificaciones([]);
            await actualizarInsignia(data.pendientes);
        } catch (readError) {
            console.error("ERROR MARCANDO NOTIFICACIONES COMO LEÍDAS:", readError);
            setError(
                readError.message || "No se pudieron marcar como leídas."
            );
        } finally {
            setProcesando(false);
        }
    };

    const panel = abierto && (
        <section
            ref={panelRef}
            className={`push-notificaciones-panel ${
                esMovil ? "push-notificaciones-panel--movil" : ""
            } ${esPWA ? "es-pwa" : ""}`}
            aria-label="Notificaciones pendientes"
            aria-modal={esMovil ? "true" : undefined}
            role="dialog"
        >
            <header className="push-notificaciones-encabezado">
                <div>
                    <h2>Notificaciones</h2>
                    <span>{textoPendientes}</span>
                </div>
                <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    aria-label="Cerrar notificaciones"
                >
                    <X size={19} />
                </button>
            </header>

            {error && (
                <p className="push-notificaciones-error" role="alert">
                    {error}
                </p>
            )}

            {cargando ? (
                <p className="push-notificaciones-vacio">
                    Cargando notificaciones...
                </p>
            ) : notificaciones.length === 0 && !error ? (
                <p className="push-notificaciones-vacio">
                    No tienes notificaciones pendientes.
                </p>
            ) : (
                <ul className="push-notificaciones-lista">
                    {notificaciones.map((notificacion) => (
                        <li key={notificacion.id}>
                            <button
                                type="button"
                                className="push-notificaciones-item"
                                onClick={() =>
                                    void abrirNotificacion(notificacion)
                                }
                                disabled={procesando}
                            >
                                <strong>{notificacion.titulo}</strong>
                                <span>{notificacion.cuerpo}</span>
                                <time dateTime={notificacion.fecha_creacion}>
                                    {new Date(
                                        notificacion.fecha_creacion
                                    ).toLocaleString("es-DO", {
                                        dateStyle: "short",
                                        timeStyle: "short"
                                    })}
                                </time>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <footer className="push-notificaciones-pie">
                {pendientes > notificaciones.length &&
                    notificaciones.length > 0 && (
                        <span>
                            Se muestran las {notificaciones.length} más
                            recientes.
                        </span>
                    )}
                <button
                    type="button"
                    onClick={() => void marcarTodasLeidas()}
                    disabled={procesando || pendientes === 0}
                >
                    <CheckCheck size={16} />
                    Marcar todas como leídas
                </button>
            </footer>
        </section>
    );

    return (
        <>
            <div className="push-notificaciones" ref={botonRef}>
                <button
                    className="push-notificaciones-toggle"
                    type="button"
                    onClick={() => setAbierto((actual) => !actual)}
                    aria-label={`Notificaciones: ${textoPendientes}`}
                    aria-expanded={abierto}
                    aria-haspopup="dialog"
                >
                    <Bell size={21} />
                    {pendientes > 0 && (
                        <span className="push-notificaciones-badge">
                            {pendientes > 99 ? "99+" : pendientes}
                        </span>
                    )}
                </button>
                {!esMovil && panel}
            </div>

            {esMovil &&
                panel &&
                createPortal(
                    <div className="push-notificaciones-backdrop">
                        {panel}
                    </div>,
                    document.body
                )}
        </>
    );
}
