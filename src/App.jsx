
import { useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import logo from "./assets/logo.png";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/dashboard";
import Inventario from "./pages/inventario";
import Ventas from "./pages/ventas";
import useEsPWA from "./hooks/useEsPWA";
import useSesion from "./hooks/useSesion";

function RutaProtegida() {
    const { usuario, cargando, error } = useSesion();

    if (cargando) {
        return (
            <div className="pantalla-cargando">
                <img src={logo} alt="FactuPlus" className="loader-logo" />
            </div>
        );
    }

    if (error && !usuario) {
        return (
            <div className="pantalla-cargando">
                <p>No se pudo verificar la sesión. Comprueba tu conexión e inténtalo de nuevo.</p>
                <button onClick={() => window.location.reload()}>Reintentar</button>
            </div>
        );
    }

    if (!usuario) {
        window.location.replace(
            import.meta.env.DEV
                ? "http://localhost:5173/login"
                : "https://app.factuplus.com.do/login"
        );

        return null;
    }

    return <Outlet />;
}

function App() {
    const esPWA = useEsPWA();
    const safeAreaTopRef = useRef(null);

    useEffect(() => {
        if (!esPWA) return undefined;

        const visualViewport = window.visualViewport;
        let focusTimeout;
        const sincronizarBarra = () => {
            const barra = safeAreaTopRef.current;
            if (!barra) return;

            const offsetTop = visualViewport?.offsetTop ?? 0;
            barra.style.transform = `translate3d(0, ${offsetTop}px, 0)`;
        };
        const sincronizarTrasCambioDeFoco = () => {
            sincronizarBarra();
            window.clearTimeout(focusTimeout);
            focusTimeout = window.setTimeout(sincronizarBarra, 300);
        };

        sincronizarBarra();
        window.addEventListener("resize", sincronizarBarra);
        document.addEventListener("focusin", sincronizarTrasCambioDeFoco);
        document.addEventListener("focusout", sincronizarTrasCambioDeFoco);
        visualViewport?.addEventListener("resize", sincronizarBarra);
        visualViewport?.addEventListener("scroll", sincronizarBarra);

        return () => {
            window.clearTimeout(focusTimeout);
            window.removeEventListener("resize", sincronizarBarra);
            document.removeEventListener("focusin", sincronizarTrasCambioDeFoco);
            document.removeEventListener("focusout", sincronizarTrasCambioDeFoco);
            visualViewport?.removeEventListener("resize", sincronizarBarra);
            visualViewport?.removeEventListener("scroll", sincronizarBarra);
        };
    }, [esPWA]);

    return (
        <>
            {esPWA && (
                <div
                    ref={safeAreaTopRef}
                    className="safe-area-top"
                    aria-hidden="true"
                />
            )}
            <BrowserRouter>
                <Routes>
                    <Route element={<RutaProtegida />}>
                        <Route element={<DashboardLayout />}>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/inventario" element={<Inventario />} />
                            <Route path="/ventas" element={<Ventas />} />
                        </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </>
    );
}

export default App;
