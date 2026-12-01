
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect } from "react";
import logo from "./assets/logo.png";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/dashboard";
import Inventario from "./pages/inventario";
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
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;

        const root = document.documentElement;
        let frame = 0;
        let alturaViewportAlEnfocar = 0;
        let temporizadorDesenfoque = 0;

        const esCampoEditable = (elemento) => {
            if (!(elemento instanceof HTMLElement)) return false;
            if (elemento.isContentEditable || elemento instanceof HTMLTextAreaElement) {
                return true;
            }
            if (elemento instanceof HTMLSelectElement) return true;
            if (!(elemento instanceof HTMLInputElement)) return false;

            return ![
                "button",
                "checkbox",
                "color",
                "file",
                "hidden",
                "image",
                "radio",
                "reset",
                "submit"
            ].includes(elemento.type);
        };

        const actualizarViewport = () => {
            window.cancelAnimationFrame(frame);
            frame = window.requestAnimationFrame(() => {
                root.style.setProperty(
                    "--app-visual-viewport-height",
                    `${viewport.height}px`
                );
                root.style.setProperty(
                    "--app-visual-viewport-top",
                    `${viewport.offsetTop}px`
                );

                const tecladoAbierto =
                    window.innerHeight - viewport.height - viewport.offsetTop > 120 ||
                    (alturaViewportAlEnfocar > 0 &&
                        alturaViewportAlEnfocar - viewport.height > 120);
                root.classList.toggle("teclado-virtual-abierto", tecladoAbierto);
            });
        };

        const alEnfocar = (event) => {
            if (!esCampoEditable(event.target)) return;
            window.clearTimeout(temporizadorDesenfoque);
            if (!root.classList.contains("teclado-virtual-abierto")) {
                alturaViewportAlEnfocar = viewport.height;
            }
            actualizarViewport();
        };

        const alDesenfocar = () => {
            window.clearTimeout(temporizadorDesenfoque);
            temporizadorDesenfoque = window.setTimeout(() => {
                if (!esCampoEditable(document.activeElement)) {
                    alturaViewportAlEnfocar = 0;
                    actualizarViewport();
                }
            }, 250);
        };

        actualizarViewport();
        viewport.addEventListener("resize", actualizarViewport);
        viewport.addEventListener("scroll", actualizarViewport);
        window.addEventListener("resize", actualizarViewport);
        document.addEventListener("focusin", alEnfocar);
        document.addEventListener("focusout", alDesenfocar);

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(temporizadorDesenfoque);
            viewport.removeEventListener("resize", actualizarViewport);
            viewport.removeEventListener("scroll", actualizarViewport);
            window.removeEventListener("resize", actualizarViewport);
            document.removeEventListener("focusin", alEnfocar);
            document.removeEventListener("focusout", alDesenfocar);
            root.classList.remove("teclado-virtual-abierto");
            root.style.removeProperty("--app-visual-viewport-height");
            root.style.removeProperty("--app-visual-viewport-top");
        };
    }, []);

    return (
        <BrowserRouter>
            <Routes>
                <Route element={<RutaProtegida />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/inventario" element={<Inventario />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
