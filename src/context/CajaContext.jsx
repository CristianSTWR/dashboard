import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback
} from "react";

import API, { apiFetch } from "../config/apiClient";

const CajaContext = createContext(null);

export function CajaProvider({ children }) {
    const [cajaActual, setCajaActual] = useState(null);
    const [cargandoCaja, setCargandoCaja] = useState(true);

    const cargarCajaActual = useCallback(async () => {
        try {
            const response = await apiFetch(`${API}/cajas/actual`, {
                method: "GET",
                credentials: "include"
            });

            const resultado = await response.json();

            if (!response.ok || !resultado.ok) {
                throw new Error(
                    resultado.detail || "Error obteniendo la caja"
                );
            }

            setCajaActual(resultado.data);

            return resultado.data;

        } catch (error) {
            console.error("ERROR CARGANDO CAJA ACTUAL:", error);
            setCajaActual(null);
            return null;

        } finally {
            setCargandoCaja(false);
        }
    }, []);

    useEffect(() => {
        cargarCajaActual();
    }, [cargarCajaActual]);

    return (
        <CajaContext.Provider value={{
            cajaActual,
            cargandoCaja,
            cargarCajaActual,
            setCajaActual
        }}>
            {children}
        </CajaContext.Provider>
    );
}

export function useCaja() {
    const context = useContext(CajaContext);

    if (!context) {
        throw new Error(
            "useCaja debe utilizarse dentro de CajaProvider"
        );
    }

    return context;
}