import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import API, { apiFetch } from "../config/apiClient";

function esIOS() {
    return (
        /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
}

function esPWAInstalada() {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        navigator.standalone === true
    );
}

function claveAplicacionDesdeBase64(clave) {
    const padding = "=".repeat((4 - (clave.length % 4)) % 4);
    const base64 = (clave + padding).replace(/-/g, "+").replace(/_/g, "/");
    const bytes = window.atob(base64);

    return Uint8Array.from(bytes, (caracter) => caracter.charCodeAt(0));
}

async function leerRespuesta(response, mensajeError) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || mensajeError);
    }

    return data;
}

export default function PushNotificationsSettings() {
    const disponible =
        window.isSecureContext &&
        "Notification" in window &&
        "serviceWorker" in navigator &&
        "PushManager" in window;
    const necesitaInstalarIOS = esIOS() && !esPWAInstalada();
    const [activo, setActivo] = useState(false);
    const [cargando, setCargando] = useState(disponible);
    const [procesando, setProcesando] = useState(false);
    const [mensaje, setMensaje] = useState("");

    const solicitarEstado = useCallback(async () => {
        if (!disponible) return;

        try {
            const registro = await navigator.serviceWorker.getRegistration("/");
            const suscripcion = await registro?.pushManager.getSubscription();

            if (!suscripcion) {
                setActivo(false);
                return;
            }

            if (Notification.permission !== "granted") {
                const endpoint = encodeURIComponent(suscripcion.endpoint);
                const response = await apiFetch(
                    `${API}/push/subscriptions/current?endpoint=${endpoint}`,
                    { method: "DELETE" }
                );
                await leerRespuesta(
                    response,
                    "No se pudo desactivar la suscripción Push."
                );
                await suscripcion.unsubscribe();
                setActivo(false);
                return;
            }

            const endpoint = encodeURIComponent(suscripcion.endpoint);
            const response = await apiFetch(
                `${API}/push/subscriptions/status?endpoint=${endpoint}`
            );
            const data = await leerRespuesta(
                response,
                "No se pudo consultar el estado de las notificaciones."
            );
            setActivo(Boolean(data.activo));
        } catch (error) {
            console.error("ERROR CONSULTANDO NOTIFICACIONES PUSH:", error);
            setMensaje(
                error.message || "No se pudo consultar el estado de las notificaciones."
            );
        } finally {
            setCargando(false);
        }
    }, [disponible]);

    // Load the device subscription from the authenticated API when settings open.
    useEffect(() => {
        // oxlint-disable-next-line react/set-state-in-effect
        solicitarEstado();
    }, [solicitarEstado]);

    const activar = async () => {
        if (necesitaInstalarIOS) {
            setMensaje(
                "En iPhone o iPad, agrega FactuPlus a la pantalla de inicio y ábrelo desde su icono para activar Push."
            );
            return;
        }

        if (!disponible) {
            setMensaje("Este navegador no es compatible con notificaciones Push.");
            return;
        }

        let suscripcionNueva = false;
        let suscripcion;

        try {
            setProcesando(true);
            setMensaje("");

            const permiso = await Notification.requestPermission();
            if (permiso !== "granted") {
                throw new Error(
                    "No se concedió el permiso. Habilita las notificaciones para FactuPlus en la configuración del navegador."
                );
            }

            const registro = await navigator.serviceWorker.register(
                "/service-worker.js"
            );
            const responseClave = await apiFetch(`${API}/push/vapid-public-key`);
            const dataClave = await leerRespuesta(
                responseClave,
                "No se pudo obtener la clave pública de notificaciones."
            );

            if (!dataClave.public_key) {
                throw new Error("El servidor no proporcionó la clave Push.");
            }

            suscripcion = await registro.pushManager.getSubscription();
            if (!suscripcion) {
                suscripcion = await registro.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: claveAplicacionDesdeBase64(
                        dataClave.public_key
                    )
                });
                suscripcionNueva = true;
            }

            const serializada = suscripcion.toJSON();
            const response = await apiFetch(`${API}/push/subscriptions`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    endpoint: serializada.endpoint,
                    keys: serializada.keys,
                    dispositivo: navigator.userAgent
                })
            });
            await leerRespuesta(
                response,
                "No se pudo guardar la suscripción de este dispositivo."
            );

            setActivo(true);
            setMensaje("Notificaciones Push activadas para este dispositivo.");
        } catch (error) {
            if (suscripcionNueva && suscripcion) {
                try {
                    await suscripcion.unsubscribe();
                } catch (errorDesuscripcion) {
                    console.error(
                        "ERROR LIMPIANDO SUSCRIPCIÓN PUSH INCOMPLETA:",
                        errorDesuscripcion
                    );
                }
            }

            console.error("ERROR ACTIVANDO NOTIFICACIONES PUSH:", error);
            setMensaje(
                error.message || "No se pudieron activar las notificaciones."
            );
        } finally {
            setProcesando(false);
        }
    };

    const desactivar = async () => {
        try {
            setProcesando(true);
            setMensaje("");

            const registro = await navigator.serviceWorker.getRegistration("/");
            const suscripcion = await registro?.pushManager.getSubscription();

            if (!suscripcion) {
                setActivo(false);
                return;
            }

            const endpoint = encodeURIComponent(suscripcion.endpoint);
            const response = await apiFetch(
                `${API}/push/subscriptions/current?endpoint=${endpoint}`,
                { method: "DELETE" }
            );
            await leerRespuesta(
                response,
                "No se pudo desactivar la suscripción en el servidor."
            );

            await suscripcion.unsubscribe();
            setActivo(false);
            setMensaje("Notificaciones Push desactivadas para este dispositivo.");
        } catch (error) {
            console.error("ERROR DESACTIVANDO NOTIFICACIONES PUSH:", error);
            setMensaje(
                error.message || "No se pudieron desactivar las notificaciones."
            );
        } finally {
            setProcesando(false);
        }
    };

    return (
        <div className="push-ajustes">
            <div className="push-ajustes-texto">
                <strong>Notificaciones de inventario</strong>
                <span>
                    Recibe avisos cuando se agregue stock a un producto.
                </span>
            </div>

            {!disponible && (
                <p className="push-ajustes-aviso">
                    Este navegador o conexión no admite notificaciones Push.
                </p>
            )}

            {necesitaInstalarIOS && (
                <p className="push-ajustes-aviso">
                    En iPhone/iPad, toca Compartir y luego “Agregar a pantalla de
                    inicio”. Abre FactuPlus desde ese icono antes de activar Push.
                </p>
            )}

            <button
                className="push-ajustes-boton"
                type="button"
                onClick={activo ? desactivar : activar}
                disabled={
                    cargando ||
                    procesando ||
                    (!disponible && !activo) ||
                    (necesitaInstalarIOS && !activo)
                }
                aria-pressed={activo}
            >
                {activo ? <BellOff size={16} /> : <Bell size={16} />}
                {cargando
                    ? "Consultando..."
                    : procesando
                      ? "Guardando..."
                      : activo
                        ? "Desactivar en este dispositivo"
                        : "Activar notificaciones"}
            </button>

            {mensaje && (
                <p className="push-ajustes-mensaje" role="status">
                    {mensaje}
                </p>
            )}
        </div>
    );
}
