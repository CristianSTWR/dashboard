import { useEffect, useState } from "react";
import API from "../config/api";

export default function useEmpresa() {
    const [empresa, setEmpresa] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        const obtenerEmpresa = async () => {
            try {
                const response = await fetch(`${API}/empresa/mi-empresa`, {
                    method: "GET",
                    credentials: "include"
                });

                if (!response.ok) {
                    throw new Error("No se pudieron obtener los datos de la empresa");
                }

                const data = await response.json();
                setEmpresa(data.empresa);

            } catch (error) {
                console.error("ERROR OBTENIENDO EMPRESA:", error);
            } finally {
                setCargando(false);
            }
        };

        obtenerEmpresa();
    }, []);

    return { empresa, cargando };
}