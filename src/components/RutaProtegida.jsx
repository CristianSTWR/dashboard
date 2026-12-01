import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import API, { apiFetch } from "../config/apiClient";

export default function RutaProtegida() {
    const [estado, setEstado] = useState("cargando");

    useEffect(() => {
        const verificarSesion = async () => {
            try {
                const response = await apiFetch(`${API}/auth/me`);

                setEstado(
                    response.ok
                        ? "autorizado"
                        : response.status === 401
                            ? "no_autorizado"
                            : "error"
                );
            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);
                setEstado("error");
            }
        };

        verificarSesion();
    }, []);

    if (estado === "cargando") return null;

    if (estado === "error") {
        return (
            <div className="pantalla-cargando">
                <p>No se pudo verificar la sesión. Comprueba tu conexión e inténtalo de nuevo.</p>
                <button onClick={() => window.location.reload()}>Reintentar</button>
            </div>
        );
    }

    if (estado === "no_autorizado") {
        window.location.replace("https://app.factuplus.com.do/login");
        return null;
    }

    return <Outlet />;
}