
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import useEsPWA from "../hooks/useEsPWA";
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
    ChevronDown,
    UserRound
} from "lucide-react";

import logo from "../assets/logo.png";
import API, { apiFetch } from "../config/apiClient";
import "../styles/menu.css";

const opciones = [
    { nombre: "POS", ruta: "/", icono: Home },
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

function MenuMarca({ onClick }) {
    return (
        <NavLink
            to="/"
            className="menu-brand"
            aria-label="Logo de FactuPlus, ir al inicio"
            onClick={onClick}
        >
            <img src={logo} alt="" />
        </NavLink>
    );
}

export default function Menu() {
    const [abierto, setAbierto] = useState(false);
    const [mostrarUsuario, setMostrarUsuario] = useState(false);
    const [menuOcultoPorScroll, setMenuOcultoPorScroll] = useState(false);
    const [usuario, setUsuario] = useState(null);
    const [estadoUsuario, setEstadoUsuario] = useState("idle");
    const esPWA = useEsPWA();
    const esPWAMovil = esPWA && window.matchMedia("(max-width: 1024px)").matches;
    const posicionesScroll = useRef(new WeakMap());
    const menuPanelRef = useRef(null);
    const campoEnfocadoPWA = useRef(false);
    const temporizadorFoco = useRef(null);
    const bloqueoScrollHasta = useRef(0);

    useEffect(() => {
        if (!esPWAMovil) return undefined;

        const esCampoEditable = (elemento) =>
            elemento instanceof HTMLElement &&
            elemento.matches("input, textarea, select, [contenteditable='true']");
        const manejarFocusIn = (event) => {
            if (!esCampoEditable(event.target)) return;

            window.clearTimeout(temporizadorFoco.current);
            campoEnfocadoPWA.current = true;
            bloqueoScrollHasta.current = Date.now() + 600;
            setMenuOcultoPorScroll(false);
        };
        const manejarFocusOut = () => {
            window.clearTimeout(temporizadorFoco.current);
            temporizadorFoco.current = window.setTimeout(() => {
                campoEnfocadoPWA.current = esCampoEditable(document.activeElement);
                if (!campoEnfocadoPWA.current) {
                    bloqueoScrollHasta.current = Date.now() + 1200;
                    posicionesScroll.current.set(
                        document.documentElement,
                        window.scrollY
                    );
                    posicionesScroll.current.set(
                        document.body,
                        document.body.scrollTop
                    );
                    setMenuOcultoPorScroll(false);
                }
            }, 300);
        };
        const manejarCambioViewport = () => {
            if (
                !campoEnfocadoPWA.current &&
                Date.now() >= bloqueoScrollHasta.current
            ) {
                return;
            }

            bloqueoScrollHasta.current = Date.now() + 600;
            setMenuOcultoPorScroll(false);
        };
        const visualViewport = window.visualViewport;

        document.addEventListener("focusin", manejarFocusIn);
        document.addEventListener("focusout", manejarFocusOut);
        window.addEventListener("resize", manejarCambioViewport);
        visualViewport?.addEventListener("resize", manejarCambioViewport);
        visualViewport?.addEventListener("scroll", manejarCambioViewport);

        return () => {
            window.clearTimeout(temporizadorFoco.current);
            document.removeEventListener("focusin", manejarFocusIn);
            document.removeEventListener("focusout", manejarFocusOut);
            window.removeEventListener("resize", manejarCambioViewport);
            visualViewport?.removeEventListener("resize", manejarCambioViewport);
            visualViewport?.removeEventListener("scroll", manejarCambioViewport);
        };
    }, [esPWAMovil]);

    useEffect(() => {
        if (abierto && menuPanelRef.current) {
            menuPanelRef.current.scrollTop = 0;
        }
    }, [abierto]);

    useEffect(() => {
        const manejarScroll = (event) => {
            const objetivo =
                event.target === document
                    ? document.documentElement
                    : event.target;
            if (!(objetivo instanceof Element)) return;
            if (
                objetivo.closest(
                    ".menu-panel-movil, .menu-usuario-panel"
                )
            ) {
                return;
            }

            const posicion =
                event.target === document ? window.scrollY : objetivo.scrollTop;

            if (document.querySelector(".blur")) {
                posicionesScroll.current.set(objetivo, posicion);
                return;
            }

            if (
                esPWAMovil &&
                (campoEnfocadoPWA.current ||
                    Date.now() < bloqueoScrollHasta.current)
            ) {
                posicionesScroll.current.set(objetivo, posicion);
                setMenuOcultoPorScroll(false);
                return;
            }

            if (abierto) setAbierto(false);
            if (mostrarUsuario) setMostrarUsuario(false);

            const anterior = posicionesScroll.current.get(objetivo) ?? posicion;
            posicionesScroll.current.set(objetivo, posicion);

            if (posicion <= 12 || posicion < anterior - 3) {
                setMenuOcultoPorScroll(false);
            } else if (posicion > anterior + 3) {
                setMenuOcultoPorScroll(true);
            }
        };

        document.addEventListener("scroll", manejarScroll, {
            capture: true,
            passive: true
        });

        return () => {
            document.removeEventListener("scroll", manejarScroll, true);
        };
    }, [abierto, mostrarUsuario, esPWAMovil]);

    useEffect(() => {
        if (!abierto && !mostrarUsuario) return undefined;

        const cerrarMenusAlHacerClickAfuera = (event) => {
            if (!(event.target instanceof Element)) return;

            if (
                abierto &&
                !event.target.closest(".menu-panel-movil, .menu-toggle")
            ) {
                setAbierto(false);
            }

            if (
                mostrarUsuario &&
                !event.target.closest(
                    ".menu-usuario-toggle, .menu-usuario-panel"
                )
            ) {
                setMostrarUsuario(false);
            }
        };
        const cerrarConEscape = (event) => {
            if (event.key === "Escape") {
                setAbierto(false);
                setMostrarUsuario(false);
            }
        };

        document.addEventListener(
            "pointerdown",
            cerrarMenusAlHacerClickAfuera
        );
        document.addEventListener("keydown", cerrarConEscape);

        return () => {
            document.removeEventListener(
                "pointerdown",
                cerrarMenusAlHacerClickAfuera
            );
            document.removeEventListener("keydown", cerrarConEscape);
        };
    }, [abierto, mostrarUsuario]);

    const alternarUsuario = async () => {
        if (mostrarUsuario) {
            setMostrarUsuario(false);
            return;
        }

        setMostrarUsuario(true);
        setAbierto(false);

        if (estadoUsuario === "loaded" || estadoUsuario === "loading") return;

        setEstadoUsuario("loading");
        try {
            const response = await apiFetch(`${API}/auth/me`);
            if (!response.ok) {
                setEstadoUsuario("error");
                return;
            }

            const data = await response.json();
            if (!data.usuario) {
                setEstadoUsuario("missing");
                return;
            }

            setUsuario(data.usuario);
            setEstadoUsuario("loaded");
        } catch (error) {
            console.error("ERROR OBTENIENDO INFORMACIÓN DEL USUARIO:", error);
            setEstadoUsuario("error");
        }
    };

    const nombreUsuario =
        usuario?.nombre_completo ||
        usuario?.nombre ||
        usuario?.name ||
        usuario?.username ||
        usuario?.usuario ||
        usuario?.email ||
        "Usuario";
    const correoUsuario = usuario?.email || usuario?.correo;

    return (
        <nav
            className={`menu-principal ${esPWA ? "es-pwa" : ""} ${
                menuOcultoPorScroll ? "menu-oculto-scroll" : ""
            }`}
            onFocusCapture={() => setMenuOcultoPorScroll(false)}
        >
            <div className="menu-escritorio">
                <MenuMarca />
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
                <button
                    className="menu-usuario-toggle"
                    onClick={alternarUsuario}
                    aria-label="Ver usuario"
                    aria-expanded={mostrarUsuario}
                >
                    <UserRound size={22} />
                </button>
            </div>

            <div className="menu-movil">
                <MenuMarca
                    onClick={() => {
                        setAbierto(false);
                        setMostrarUsuario(false);
                    }}
                />

                <div className="menu-acciones-movil">
                    <button
                        className="menu-usuario-toggle"
                        onClick={alternarUsuario}
                        aria-label="Ver usuario"
                        aria-expanded={mostrarUsuario}
                    >
                        <UserRound size={22} />
                    </button>
                    <button
                        className="menu-toggle"
                        onClick={() => {
                            setMostrarUsuario(false);
                            setAbierto(!abierto);
                        }}
                        aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
                        aria-expanded={abierto}
                    >
                        {abierto ? <X size={23} /> : <MenuIcon size={23} />}
                    </button>
                </div>
            </div>

            {mostrarUsuario && (
                <section
                    className="menu-usuario-panel"
                    aria-label="Información del usuario"
                >
                    {estadoUsuario === "loading" && <p>Cargando usuario...</p>}
                    {estadoUsuario === "error" && (
                        <p>No se pudo cargar la información del usuario.</p>
                    )}
                    {estadoUsuario === "missing" && (
                        <p>No hay información de usuario en esta sesión.</p>
                    )}
                    {estadoUsuario === "loaded" && (
                        <>
                            <strong>{nombreUsuario}</strong>
                            {correoUsuario && correoUsuario !== nombreUsuario && (
                                <span>{correoUsuario}</span>
                            )}
                        </>
                    )}
                </section>
            )}

            {abierto && (
                <button
                    className="menu-fondo"
                    aria-label="Cerrar menú"
                    onClick={() => setAbierto(false)}
                />
            )}

            <div
                ref={menuPanelRef}
                className={`menu-panel-movil ${abierto ? "visible" : ""}`}
            >
                <div className="menu-panel-titulo">
                    <span>Navegación</span>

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
