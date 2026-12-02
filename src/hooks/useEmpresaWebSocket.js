import { useEffect, useRef } from "react";
import API, { apiFetch } from "../config/apiClient";

export default function useEmpresaWebSocket({
    empresaUuid,
    onMessage,
    onOpen,
    enabled = true
}) {
    const callbacksRef = useRef({ onMessage, onOpen });

    useEffect(() => {
        callbacksRef.current = { onMessage, onOpen };
    }, [onMessage, onOpen]);

    useEffect(() => {
        if (!empresaUuid || !enabled) return undefined;

        const wsUrl = API.replace(/^http/, "ws");
        let socket = null;
        let temporizadorReintento = null;
        let temporizadorEstable = null;
        let temporizadorHeartbeat = null;
        let temporizadorPong = null;
        let intentos = 0;
        let conectando = false;
        let reconectarAlCerrar = false;
        let desmontado = false;

        const programarReintento = () => {
            if (
                desmontado ||
                temporizadorReintento !== null ||
                document.visibilityState === "hidden" ||
                !navigator.onLine
            ) {
                return;
            }

            const espera = Math.min(1000 * (2 ** intentos), 30000);
            intentos += 1;
            temporizadorReintento = window.setTimeout(() => {
                temporizadorReintento = null;
                conectar();
            }, espera);
        };

        const conectar = async () => {
            if (
                desmontado ||
                conectando ||
                document.visibilityState === "hidden" ||
                !navigator.onLine ||
                socket?.readyState === WebSocket.CONNECTING ||
                socket?.readyState === WebSocket.OPEN
            ) {
                return;
            }

            conectando = true;

            try {
                const sesion = await apiFetch(`${API}/auth/me`);

                if (!sesion.ok) {
                    if (sesion.status !== 401) programarReintento();
                    return;
                }

                if (
                    desmontado ||
                    !navigator.onLine ||
                    document.visibilityState === "hidden"
                ) {
                    return;
                }

                const nuevaConexion = new WebSocket(
                    `${wsUrl}/ws?empresa_uuid=${encodeURIComponent(empresaUuid)}`
                );
                socket = nuevaConexion;

                nuevaConexion.onopen = () => {
                    console.info("WEBSOCKET CONECTADO");
                    try {
                        callbacksRef.current.onOpen?.();
                    } catch (error) {
                        console.error("ERROR AL PROCESAR CONEXIÓN WEBSOCKET:", error);
                    }

                    window.clearTimeout(temporizadorEstable);
                    window.clearInterval(temporizadorHeartbeat);
                    temporizadorEstable = window.setTimeout(() => {
                        intentos = 0;
                    }, 30000);
                    temporizadorHeartbeat = window.setInterval(() => {
                        if (
                            document.visibilityState !== "visible" ||
                            nuevaConexion.readyState !== WebSocket.OPEN
                        ) {
                            return;
                        }

                        try {
                            nuevaConexion.send(JSON.stringify({ tipo: "ping" }));
                            window.clearTimeout(temporizadorPong);
                            temporizadorPong = window.setTimeout(() => {
                                if (nuevaConexion.readyState === WebSocket.OPEN) {
                                    nuevaConexion.close(4000, "Heartbeat timeout");
                                }
                            }, 10000);
                        } catch (error) {
                            console.error("ERROR ENVIANDO HEARTBEAT WEBSOCKET:", error);
                            nuevaConexion.close();
                        }
                    }, 25000);
                };

                nuevaConexion.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);

                        if (data.tipo === "pong") {
                            window.clearTimeout(temporizadorPong);
                            return;
                        }

                        callbacksRef.current.onMessage?.(data);
                    } catch (error) {
                        console.error("ERROR PROCESANDO MENSAJE WEBSOCKET:", error);
                    }
                };

                nuevaConexion.onerror = (error) => {
                    console.error("ERROR WEBSOCKET:", error);
                };

                nuevaConexion.onclose = (event) => {
                    if (socket === nuevaConexion) socket = null;
                    window.clearTimeout(temporizadorEstable);
                    window.clearTimeout(temporizadorPong);
                    window.clearInterval(temporizadorHeartbeat);
                    console.info("WEBSOCKET DESCONECTADO");

                    if (event.code === 1008) {
                        reconectarAlCerrar = false;
                        console.error("WEBSOCKET RECHAZADO POR AUTENTICACIÓN O EMPRESA");
                        return;
                    }

                    if (reconectarAlCerrar) {
                        reconectarAlCerrar = false;
                        conectar();
                    } else {
                        programarReintento();
                    }
                };
            } catch (error) {
                console.error("ERROR RECUPERANDO WEBSOCKET:", error);
                programarReintento();
            } finally {
                conectando = false;
            }
        };

        const recuperarConexion = () => {
            if (!navigator.onLine || document.visibilityState === "hidden") {
                return;
            }

            if (socket?.readyState === WebSocket.CLOSING) return;

            if (
                socket &&
                (socket.readyState === WebSocket.OPEN ||
                    socket.readyState === WebSocket.CONNECTING)
            ) {
                reconectarAlCerrar = true;
                socket.close();
                return;
            }

            if (temporizadorReintento !== null) {
                window.clearTimeout(temporizadorReintento);
                temporizadorReintento = null;
            }

            conectar();
        };

        const comprobarConexion = () => {
            if (
                navigator.onLine &&
                (!socket || socket.readyState === WebSocket.CLOSED)
            ) {
                programarReintento();
            }
        };

        conectar();
        window.addEventListener("focus", recuperarConexion);
        window.addEventListener("pageshow", recuperarConexion);
        window.addEventListener("online", recuperarConexion);
        document.addEventListener("visibilitychange", recuperarConexion);
        const temporizadorComprobacion = window.setInterval(
            comprobarConexion,
            30000
        );

        return () => {
            desmontado = true;
            window.removeEventListener("focus", recuperarConexion);
            window.removeEventListener("pageshow", recuperarConexion);
            window.removeEventListener("online", recuperarConexion);
            document.removeEventListener("visibilitychange", recuperarConexion);
            window.clearInterval(temporizadorComprobacion);
            window.clearTimeout(temporizadorReintento);
            window.clearTimeout(temporizadorEstable);
            window.clearTimeout(temporizadorPong);
            window.clearInterval(temporizadorHeartbeat);
            socket?.close();
        };
    }, [empresaUuid, enabled]);
}
