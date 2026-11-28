
import { useEffect, useState } from "react";
import API from "../config/api";

let refreshEnCurso = null;

async function renovarSesion() {
    if (!refreshEnCurso) {
        refreshEnCurso = fetch(`${API}/auth/refresh`, {
            method: "POST",
            credentials: "include"
        }).finally(() => {
            refreshEnCurso = null;
        });
    }

    return refreshEnCurso;
}

export default function useSesion() {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let cancelado = false;

        const verificarSesion = async () => {
            try {
                let response = await fetch(`${API}/auth/me`, {
                    method: "GET",
                    credentials: "include"
                });

                if (response.status === 401) {
                    const refresh = await renovarSesion();

                    if (refresh.ok) {
                        response = await fetch(`${API}/auth/me`, {
                            method: "GET",
                            credentials: "include"
                        });
                    }
                }

                if (!response.ok) {
                    if (!cancelado) setUsuario(null);
                    return;
                }

                const data = await response.json();

                if (!cancelado) {
                    setUsuario(data.usuario);
                }

            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);

                if (!cancelado) setUsuario(null);

            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        verificarSesion();

        return () => {
            cancelado = true;
        };
    }, []);

    return { usuario, cargando };
}
/* s */