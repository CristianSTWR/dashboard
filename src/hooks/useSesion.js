import { useEffect, useState } from "react";
import API from "../config/api";

export default function useSesion() {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const verificarSesion = async () => {
            try {
                const response = await fetch(`${API}/auth/me`, {
                    method: "GET",
                    credentials: "include"
                });

                if (!response.ok) {
                    setUsuario(null);
                    return;
                }

                const data = await response.json();
                setUsuario(data.usuario);

            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);
                setUsuario(null);
            } finally {
                setCargando(false);
            }
        };

        verificarSesion();
    }, []);

    return { usuario, cargando };
}