
import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
    Home,
    Package,
    Users,
    Clock,
    Truck,
    ShoppingCart,
    Receipt,
    RefreshCw,
    FileText,
    Percent,
    Menu as MenuIcon,
    X,
    ChevronDown
} from "lucide-react";

import "../styles/menu.css";

const opciones = [
    { nombre: "POS", ruta: "/pos", icono: Home },
    { nombre: "Inventario", ruta: "/inventario", icono: Package },
    { nombre: "Clientes", ruta: "/clientes", icono: Users },
    { nombre: "Sesiones", ruta: "/sesiones", icono: Clock },
    { nombre: "Suplidores", ruta: "/suplidores", icono: Truck },
    { nombre: "Compras", ruta: "/compras", icono: ShoppingCart },
    { nombre: "Ventas", ruta: "/ventas", icono: Receipt },
    { nombre: "Devoluciones", ruta: "/devoluciones", icono: RefreshCw },
    { nombre: "Cotizaciones", ruta: "/cotizaciones", icono: FileText },
    { nombre: "Descuentos", ruta: "/descuentos", icono: Percent }
];

export default function Menu() {
    const [abierto, setAbierto] = useState(false);

    return (
        <nav className="menu-principal">
            <div className="menu-escritorio">
                <div className="menu-opciones">
                    {opciones.map(({ nombre, ruta, icono: Icono }) => (
                        <NavLink
                            key={ruta}
                            to={ruta}
                            className={({ isActive }) =>
                                `menu-item ${isActive ? "activo" : ""}`
                            }
                        >
                            <Icono size={15} strokeWidth={2.5} />
                            <span>{nombre}</span>
                        </NavLink>
                    ))}
                </div>
            </div>

            <div className="menu-movil">
                <span className="menu-titulo">FactuPlus</span>

                <button
                    className="menu-toggle"
                    onClick={() => setAbierto(!abierto)}
                    aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
                    aria-expanded={abierto}
                >
                    {abierto ? <X size={23} /> : <MenuIcon size={23} />}
                </button>
            </div>

            {abierto && (
                <button
                    className="menu-fondo"
                    aria-label="Cerrar menú"
                    onClick={() => setAbierto(false)}
                />
            )}

            <div className={`menu-panel-movil ${abierto ? "visible" : ""}`}>
                <div className="menu-panel-titulo">
                    <span>Navegación</span>
                    <button onClick={() => setAbierto(false)} aria-label="Cerrar menú">
                        <X size={21} />
                    </button>
                </div>

                {opciones.map(({ nombre, ruta, icono: Icono }) => (
                    <NavLink
                        key={ruta}
                        to={ruta}
                        onClick={() => setAbierto(false)}
                        className={({ isActive }) =>
                            `menu-item-movil ${isActive ? "activo" : ""}`
                        }
                    >
                        <Icono size={19} />
                        <span>{nombre}</span>
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
