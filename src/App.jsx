
import { useEffect } from "react";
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

    useEffect(() => {
        if (!esPWA) return undefined;

        const visualViewport = window.visualViewport;
        const registrarViewport = (evento) => {
            const barra = document.querySelector(".safe-area-top");

            console.info("[FactuPlus Safe Area]", {
                evento,
                innerHeight: window.innerHeight,
                visualViewportHeight: visualViewport?.height ?? null,
                visualViewportOffsetTop: visualViewport?.offsetTop ?? null,
                visualViewportPageTop: visualViewport?.pageTop ?? null,
                documentScrollTop: document.documentElement.scrollTop,
                bodyScrollTop: document.body.scrollTop,
                barraTop: barra?.getBoundingClientRect().top ?? null,
                barraHeight: barra?.getBoundingClientRect().height ?? null,
                bodyPosition: getComputedStyle(document.body).position
            });
        };
        const registrarDespuesDelEvento = (evento) => {
            registrarViewport(evento);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => registrarViewport(`${evento}:settled`));
            });
        };
        const registrarFoco = (event) => {
            if (!(event.target instanceof HTMLElement)) return;
            if (!event.target.matches("input, textarea, select, [contenteditable='true']")) return;
            registrarDespuesDelEvento(event.type);
        };
        const registrarResize = () => registrarDespuesDelEvento("window:resize");
        const registrarVisualViewport = (event) =>
            registrarDespuesDelEvento(`visualViewport:${event.type}`);

        registrarViewport("initial");
        document.addEventListener("focusin", registrarFoco);
        document.addEventListener("focusout", registrarFoco);
        window.addEventListener("resize", registrarResize);
        visualViewport?.addEventListener("resize", registrarVisualViewport);
        visualViewport?.addEventListener("scroll", registrarVisualViewport);

        return () => {
            document.removeEventListener("focusin", registrarFoco);
            document.removeEventListener("focusout", registrarFoco);
            window.removeEventListener("resize", registrarResize);
            visualViewport?.removeEventListener("resize", registrarVisualViewport);
            visualViewport?.removeEventListener("scroll", registrarVisualViewport);
        };
    }, [esPWA]);

    return (
        <>
            {esPWA && <div className="safe-area-top" aria-hidden="true" />}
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
