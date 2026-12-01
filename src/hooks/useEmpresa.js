import { useEffect, useState } from "react";
import API, { apiFetch } from "../config/apiClient";

export default function useEmpresa() {
    const [empresa, setEmpresa] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let cancelado = false;
        let solicitando = false;
        let recuperarAlFinalizar = false;

        const obtenerEmpresa = async () => {
            if (solicitando) {
                recuperarAlFinalizar = true;
                return;
            }
            if (!navigator.onLine) {
                if (!cancelado) setCargando(false);
                return;
            }
            solicitando = true;

            try {
                const response = await apiFetch(`${API}/empresa/mi-empresa`);

                if (!response.ok) {
                    throw new Error("No se pudieron obtener los datos de la empresa");
                }

                const data = await response.json();
                if (!cancelado) setEmpresa(data.empresa);

            } catch (error) {
                console.error("ERROR OBTENIENDO EMPRESA:", error);
            } finally {
                solicitando = false;
                if (!cancelado) setCargando(false);
                const recuperar =
                    recuperarAlFinalizar &&
                    !cancelado &&
                    navigator.onLine &&
                    document.visibilityState === "visible";
                recuperarAlFinalizar = false;
                if (recuperar) obtenerEmpresa();
            }
        };

        const recuperar = () => {
            if (
                document.visibilityState === "visible" &&
                navigator.onLine
            ) {
                obtenerEmpresa();
            }
        };

        obtenerEmpresa();

        window.addEventListener("focus", recuperar);
        window.addEventListener("pageshow", recuperar);
        window.addEventListener("online", recuperar);
        document.addEventListener("visibilitychange", recuperar);

        return () => {
            cancelado = true;
            window.removeEventListener("focus", recuperar);
            window.removeEventListener("pageshow", recuperar);
            window.removeEventListener("online", recuperar);
            document.removeEventListener("visibilitychange", recuperar);
        };
    }, []);

    return { empresa, cargando };
}