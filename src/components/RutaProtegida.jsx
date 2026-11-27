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

                setEstado(response.ok ? "autorizado" : "no_autorizado");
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

    return <Outlet />;
}