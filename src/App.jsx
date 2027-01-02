
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import logo from "./assets/logo.png";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/dashboard";
import Inventario from "./pages/inventario";
import Sesiones from "./pages/sesiones";
import Clientes from "./pages/clientes";
import Devoluciones from "./pages/devoluciones";
import Suplidores from "./pages/suplidores";
import Ventas from "./pages/ventas";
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
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<RutaProtegida />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/inventario" element={<Inventario />} />
                        <Route path="/sesiones" element={<Sesiones />} />
                        <Route path="/suplidores" element={<Suplidores />} />
                        <Route path="/clientes" element={<Clientes />} />
                        <Route path="/devoluciones" element={<Devoluciones />} />
                        <Route path="/ventas" element={<Ventas />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
