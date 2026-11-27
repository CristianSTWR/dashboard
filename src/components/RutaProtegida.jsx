import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import API from "./config/api";

export default function RutaProtegida({ children }) {
    const [estado, setEstado] = useState("cargando");

    useEffect(() => {
        const verificarSesion = async () => {
            try {
                const response = await fetch(`${API}/auth/me`, {
                    method: "GET",
                    credentials: "include"
                });

                console.log("ESTADO AUTH:", response.status);

                const data = await response.json().catch(() => ({}));

                console.log("RESPUESTA AUTH:", data);

                if (!response.ok) {
                    if (activo) setUsuario(null);
                    return;
                }

                if (activo) {
                    setUsuario(data.usuario);
                }
            } catch {
                setEstado("no_autorizado");
            }
        };

        verificarSesion();
    }, []);

    if (estado === "cargando") return null;

    if (estado === "no_autorizado") {
        window.location.replace("https://app.factuplus.com.do/login");
        return null;
    }

    return children;
}