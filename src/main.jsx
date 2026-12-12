import React from "react";
import ReactDOM from "react-dom/client";
import './index.css'
import App from "./App";
import { EmpresaProvider } from "./components/EmpresaContext";
import { CajaProvider } from "./context/CajaContext";
import { CajasProvider } from "./context/CajasContext";

import { PermisosProvider } from "./context/PermisosContext";

if ("serviceWorker" in navigator) {
    window.addEventListener(
        "load",
        () => {
            navigator.serviceWorker
                .register("/service-worker.js")
                .catch((error) =>
                    console.error("ERROR REGISTRANDO SERVICE WORKER:", error)
                );
        },
        { once: true }
    );
}

document.addEventListener("wheel", (e) => {
    if (
        document.activeElement?.matches('input[type="number"]')
    ) {
        document.activeElement.blur();
    }
}, { passive: true });

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <EmpresaProvider>
            <CajaProvider>
            <CajasProvider>
            
            <PermisosProvider>

                <App />
            </PermisosProvider>
            </CajasProvider>
            </CajaProvider>
        </EmpresaProvider>
    </React.StrictMode>
);