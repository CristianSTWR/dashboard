
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";

import Dashboard from "./pages/dashboard";
import API from "./config/api";
import logo from "./assets/logohd.png";

function RutaProtegida() {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let activo = true;

        const verificarSesion = async () => {
            try {
                console.log("VERIFICANDO SESIÓN...");
                console.log("API:", API);

                const response = await fetch(`${API}/auth/me`, {
                    method: "GET",
                    credentials: "include"
                });

                console.log("ESTADO AUTH:", response.status);

                if (!response.ok) {
                    const error = await response.text();
                    console.error("ERROR AUTH:", error);

                    if (activo) setUsuario(null);
                    return;
                }

                const data = await response.json();

                console.log("RESPUESTA AUTH:", data);
                console.log("USUARIO RECIBIDO:", data.usuario);

                if (!data.usuario) {
                    console.error("LA API NO DEVOLVIÓ UN USUARIO");

                    if (activo) setUsuario(null);
                    return;
                }

                if (activo) {
                    setUsuario(data.usuario);

                    sessionStorage.setItem(
                        "usuario",
                        JSON.stringify(data.usuario)
                    );

                    console.log("SESIÓN VALIDADA CORRECTAMENTE");
                }

            } catch (error) {
                console.error("ERROR VERIFICANDO SESIÓN:", error);

                if (activo) setUsuario(null);

            } finally {
                if (activo) {
                    setCargando(false);
                    console.log("VERIFICACIÓN DE SESIÓN FINALIZADA");
                }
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
                <div className="loader-contenido">
                    <img src={logo} alt="FactuPlus" className="loader-logo" />

                    <div className="loader-spinner"></div>

                    <h3>Preparando tu espacio</h3>
                    <p>Estamos verificando tu sesión...</p>
                </div>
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
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
