import { createContext, useContext } from "react";
import useEmpresa from "../hooks/useEmpresa";

const EmpresaContext = createContext(null);

export function EmpresaProvider({ children }) {
    const { empresa, cargando } = useEmpresa();

    return (
        <EmpresaContext.Provider value={{ empresa, cargando }}>
            {children}
        </EmpresaContext.Provider>
    );
}

export function useEmpresaCompartida() {
    const context = useContext(EmpresaContext);

    if (!context) {
        throw new Error("useEmpresaCompartida debe utilizarse dentro de EmpresaProvider");
    }

    return context;
}