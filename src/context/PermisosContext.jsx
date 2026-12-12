import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback
} from "react";

import API, { apiFetch } from "../config/apiClient";

const PermisosContext = createContext(null);

export function PermisosProvider({ children }) {

    const [permisos, setPermisos] = useState([]);
    const [cargandoPermisos, setCargandoPermisos] = useState(true);

    const cargarPermisos = useCallback(async () => {

        try {

            setCargandoPermisos(true);

            const response = await apiFetch(`${API}/usuarios/permisos`, {
                method: "GET",
                credentials: "include"
            });

            const resultado = await response.json();

            if (!response.ok || !resultado.ok) {
                throw new Error(
                    resultado.detail || "Error cargando los permisos"
                );
            }

            setPermisos(resultado.permisos || []);

            return resultado.permisos || [];

        } catch (error) {

            console.error("ERROR CARGANDO PERMISOS:", error);

            setPermisos([]);

            return [];

        } finally {

            setCargandoPermisos(false);

        }

    }, []);

    const tienePermiso = useCallback((permiso) => {

        return permisos.includes(permiso);

    }, [permisos]);

    const tieneAlgunPermiso = useCallback((listaPermisos) => {

        return listaPermisos.some(permiso =>
            permisos.includes(permiso)
        );

    }, [permisos]);

    const tieneTodosPermisos = useCallback((listaPermisos) => {

        return listaPermisos.every(permiso =>
            permisos.includes(permiso)
        );

    }, [permisos]);

    useEffect(() => {
        cargarPermisos();
    }, [cargarPermisos]);

    return (
        <PermisosContext.Provider value={{
            permisos,
            setPermisos,
            cargarPermisos,
            cargandoPermisos,
            tienePermiso,
            tieneAlgunPermiso,
            tieneTodosPermisos
        }}>
            {children}
        </PermisosContext.Provider>
    );
}

export function usePermisos() {

    const context = useContext(PermisosContext);

    if (!context) {
        throw new Error(
            "usePermisos debe utilizarse dentro de PermisosProvider"
        );
    }

    return context;
}