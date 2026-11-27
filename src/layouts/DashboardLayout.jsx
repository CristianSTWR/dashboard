import { Outlet } from "react-router-dom";
import Menu from "../components/Menu";

export default function DashboardLayout() {
    return (
        <div className="dashboard-layout">
            <Menu />

            <main className="dashboard-contenido">
                <Outlet />
            </main>
        </div>
    );
}