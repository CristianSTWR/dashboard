
import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback
} from "react";

import API, { apiFetch } from "../config/apiClient";

const CajasContext = createContext(null);

export function CajasProvider({ children }) {

    const [cajas, setCajas] = useState([]);
    const [cajasConfig, setCajasConfig] = useState([]);
    const cargarCajas = useCallback(async () => {

        try {

            const response = await apiFetch(`${API}/cajas/cargar`, {
                method: "GET",
                credentials: "include"
            });

            const resultado = await response.json();

            if (!response.ok || !resultado.ok) {
                throw new Error(
                    resultado.detail || "Error cargando las cajas"
                );
            }

            setCajas(resultado.data || []);
            setCajasConfig(resultado.data || []);
            return resultado.data || [];

        } catch (error) {

            console.error("ERROR CARGANDO CAJAS:", error);

            return [];

        }

    }, []);

    useEffect(() => {
        cargarCajas();
    }, [cargarCajas]);

    return (
        <CajasContext.Provider value={{
            cajas,
            cajasConfig,
            cargarCajas,
            setCajas
        }}>
            {children}
        </CajasContext.Provider>
    );
}

export function useCajas() {

    const context = useContext(CajasContext);

    if (!context) {
        throw new Error(
            "useCajas debe utilizarse dentro de CajasProvider"
        );
    }

    return context;
}
