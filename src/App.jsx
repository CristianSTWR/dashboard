
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import logo from "./assets/logo.png";
import API from "./config/api";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/dashboard";
import Inventario from "./pages/inventario";

function RutaProtegida() {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let activo = true;

        const verificarSesion = async () => {
            try {
                const response = await fetch(`${API}/auth/me`, {
                    method: "GET",
                    credentials: "include"
                });

                if (!response.ok) {
                    if (activo) setUsuario(null);
                    return;
                }

                const data = await response.json();

                if (!data.usuario) {
                    if (activo) setUsuario(null);
                    return;
                }

                if (activo) {
                    setUsuario(data.usuario);

                    sessionStorage.setItem(
                        "usuario",
                        JSON.stringify(data.usuario)
                    );
                }

            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);

                if (activo) setUsuario(null);

            } finally {
                if (activo) setCargando(false);
            }
        };

        verificarSesion();

        return () => {
            activo = false;
        };
    }, []);

    if (cargando) {
        return (
            <div className="pantalla-cargando">
                <img src={logo} alt="FactuPlus" className="loader-logo" />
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
