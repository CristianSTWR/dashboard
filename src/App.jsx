
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";

import Dashboard from "./pages/dashboard";
import API from "./config/api";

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
        return <p>Verificando sesión...</p>;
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
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
