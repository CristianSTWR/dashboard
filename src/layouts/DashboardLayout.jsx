import { Outlet } from "react-router-dom";
import Menu from "../components/Menu";
import useEsPWA from "../hooks/useEsPWA";

export default function DashboardLayout() {
    const esPWA = useEsPWA();

    return (
        <div className={`dashboard-layout ${esPWA ? "es-pwa" : ""}`}>
            <Menu esPWA={esPWA} />

            <main className="dashboard-contenido">
                <Outlet />
            </main>
        </div>
    );
}