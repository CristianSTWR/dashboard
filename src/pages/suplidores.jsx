import React, { use, useEffect, useMemo, useState, useRef } from "react";
import { formatearFechaHora, formatoMoneda } from "../hooks/Helper";
import {
    Search,
    Package,
    Plus,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    X,
    Eye,
    PackagePlus,
    PackageMinus,
    Pencil,
    Trash2
} from "lucide-react";
/* import VerSuplidorModal from "../components/VerSuplidorModal.jsx"
import RegistrarCompraModal from "../components/RegistrarCompraModal.jsx";
import RegistrarSuplidorModal from "../components/RegistrarSuplidorModal.jsx";
import EliminarSuplidorModal from "../components/EliminarSuplidorModal.jsx";
import EditarSuplidorModal from "../components/EditarSuplidorModal"; */
import Paginacion from "../components/Paginacion";

import { usePermisos } from "../context/PermisosContext";

import API, { apiFetch } from "../config/apiClient";

export default function Suplidores({ setToast }) {

    const [suplidores, setSuplidores] = useState([]);

    const { permisos } = usePermisos();

    const firstLoad = useRef(true);

    const [busqueda, setBusqueda] = useState("");

    const [totalSuplidores, setTotalSuplidores] = useState(0);

    const [estado, setEstado] = useState("Todos");

    const [ordenar, setOrdenar] = useState("reciente");

    const [pagina, setPagina] = useState(1);

    const [porPagina, setPorPagina] = useState(10);

    const [cargando, setCargando] = useState(true);

    const [suplidorSeleccionado, setSuplidorSeleccionado] =
        useState(null);

    const [menuSuplidorAbierto, setMenuSuplidorAbierto] = useState(null);
    const [mostrarVerSuplidor, setMostrarVerSuplidor] = useState(false);
    const [loadingTwo, SetLoadingTwo] = useState(false);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);



    const puedeRegistrarSuplidor = permisos.includes("suplidores.registrar")
    const puedeRegistrarSuplidorCompra = permisos.includes("suplidores.registrar.compra")
    const puedeEliminarSuplidores = permisos.includes("suplidores.eliminar")
    const puedeEditarSuplidores = permisos.includes("suplidores.editar")



    async function cargarSuplidores() {
        try {
            setCargando(true);

            const parametros = new URLSearchParams({
                busqueda,
                estado,
                ordenar,
                pagina: String(pagina),
                porPagina: String(porPagina)
            });

            const response = await apiFetch(
                `${API}/suplidores/cargar?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok || !data.ok) {
                setToast({
                    tipo: "error",
                    mensaje: data.detail || "No se pudieron cargar los suplidores"
                });

                return;
            }

            setSuplidores(
                Array.isArray(data.data) ? data.data : []
            );

            setTotalSuplidores(
                Number(data.total) || 0
            );

        } catch (error) {
            console.error("ERROR CARGANDO SUPLIDORES:", error);

            setToast({
                tipo: "error",
                mensaje: error.message || "Error al cargar los suplidores"
            });

        } finally {
            setCargando(false);
        }
    }
    async function cargarSuplidores() {
        try {
            setCargando(true);

            const parametros = new URLSearchParams({
                busqueda,
                estado,
                ordenar,
                pagina: String(pagina),
                porPagina: String(porPagina)
            });

            const response = await apiFetch(
                `${API}/suplidores/cargar?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok || !data.ok) {
                setToast({
                    tipo: "error",
                    mensaje: data.detail || "No se pudieron cargar los suplidores"
                });

                return;
            }

            setSuplidores(
                Array.isArray(data.data) ? data.data : []
            );

            setTotalSuplidores(
                Number(data.total) || 0
            );

        } catch (error) {
            console.error("ERROR CARGANDO SUPLIDORES:", error);

            setToast({
                tipo: "error",
                mensaje: error.message || "Error al cargar los suplidores"
            });

        } finally {
            setCargando(false);
        }
    }

    async function cargarSuplidoresTwo() {

        try {

            SetLoadingTwo(true);

            const res = await window.suplidores.cargar({
                busqueda,
                estado,
                ordenar,
                pagina,
                porPagina
            });

            if (!res.ok) {

                setToast({
                    tipo: "error",
                    mensaje: res.message
                });

                return;
            }

            setSuplidores(
                res.data
            );

            console.log(res.data)

            setTotalSuplidores(res.total);

        } catch (error) {

            console.error(error);

            setToast({
                tipo: "error",
                mensaje: error.message
            });

        } finally {

            SetLoadingTwo(false);

        }
    }

    useEffect(() => {

        if (firstLoad.current) {
            firstLoad.current = false;
            cargarSuplidores();
            return;
        }
        cargarSuplidoresTwo();

    }, [
        busqueda,
        estado,
        ordenar,
        pagina,
        porPagina
    ]);

    /* Menu */

    function abrirMenuSuplidor(id, element) {
        const rect = element.getBoundingClientRect();
        const margen = 4;

        setMenuSuplidorAbierto(id);

        requestAnimationFrame(() => {
            const menuEl = menuRef.current;
            if (!menuEl) return;

            const menuHeight = menuEl.offsetHeight;
            const menuWidth = menuEl.offsetWidth;

            let left = rect.right - menuWidth;
            let top;

            const espacioAbajo = window.innerHeight - rect.bottom;
            const espacioArriba = rect.top;

            if (espacioAbajo >= menuHeight + margen) {
                top = rect.bottom + 2; // 👈 muy pegado abajo
            } else {
                top = rect.top - menuHeight - 2; // 👈 muy pegado arriba
            }

            setMenuPos({ top, left });
        });
    }

    useEffect(() => {
        const cerrarMenu = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuSuplidorAbierto(null);
            }
        };

        const cerrarPorScroll = () => {
            setMenuSuplidorAbierto(null);
        };

        document.addEventListener("mousedown", cerrarMenu);
        window.addEventListener("scroll", cerrarPorScroll, true);

        return () => {
            document.removeEventListener("mousedown", cerrarMenu);
            window.removeEventListener("scroll", cerrarPorScroll, true);
        };
    }, []);

    /* Ver suplidor */

    function verDetallesSuplidor(suplidor) {

        console.log("Ver detalles de suplidor:", suplidor);
        setSuplidorSeleccionado(suplidor);
        setMostrarVerSuplidor(true);
        setMenuSuplidorAbierto(null)

    }

    /* Registrar compra */
    const [mostrarRegistrarSuplidor, setMostrarRegistrarSuplidor] = useState(false)

    const [loaderRegistrarSuplidor, setLoaderRegistrarSuplidor] = useState(false);

    async function registrarSuplidor(data) {
        try {
            if (loaderRegistrarSuplidor) return;

            setLoaderRegistrarSuplidor(true);

            const res = await window.suplidores.registrar({
                nombre: data.nombre,
                documento: data.documento,
                contacto: data.contacto,
                telefono: data.telefono,
                correo: data.correo,
                direccion: data.direccion
            });

            if (!res) {
                alert("No se recibió respuesta del servidor.");
                return;
            }

            console.log(res)

            if (!res.ok) {

                setToast({
                    msg: res.message || "No se pudo registrar el suplidor",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast((t) => ({ ...t, visible: false }));
                }, 4000);
                return;
            }

            setToast({
                msg: `Suplidor registrado con éxito`,
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast((t) => ({ ...t, visible: false }));
            }, 4000);

            setMostrarRegistrarSuplidor(false);
            cargarSuplidoresTwo()

        } catch (error) {
            console.error(error);
            alert("Ocurrió un error al registrar el suplidor.");
        } finally {
            setLoaderRegistrarSuplidor(false);
        }
    }


    /*  */
    const [mostrarRegistrarCompra, setMostrarRegistrarCompra] = useState(false);
    function RegistrarCompraSuplidor(suplidor) {
        console.log("Registrar compra para suplidor:", suplidor);
        setSuplidorSeleccionado(suplidor);
        setMostrarRegistrarCompra(true);
        setMenuSuplidorAbierto(null)
    }
    /* Eliminar suplidor */

    const [mostrarEliminarSuplidor, setMostrarEliminarSuplidor] = useState(false);
    const [loaderEliminarSuplidor, setLoaderEliminarSuplidor] = useState(false);

    async function eliminarSuplidor(suplidor) {
        setMostrarEliminarSuplidor(suplidor);
        setMenuSuplidorAbierto(null);

    }

    async function eliminarSuplidorConfirmar({ suplidor, contraseña }) {
        try {
            setLoaderEliminarSuplidor(true);

            if (!suplidor?.id) {
                setToast({
                    msg: "Error: No se ha seleccionado un suplidor válido",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({ ...t, visible: false }));
                }, 4000);
                return;
            }

            if (!contraseña?.trim()) {
                setToast({
                    msg: "Por favor, ingresa tu contraseña para confirmar",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({ ...t, visible: false }));
                }, 4000);
                return;
            }

            const res = await window.suplidores.eliminar({
                suplidor_id: suplidor.id,
                contraseña: contraseña.trim(),
                version: suplidor.version
            });

            if (!res.ok) {
                setToast({
                    msg: res.message || "Error al eliminar el suplidor",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({ ...t, visible: false }));
                }, 4000);

                return;
            }

            setToast({
                msg: res.message,
                type: "success",
                visible: true
            });
            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

            setMostrarEliminarSuplidor(false);
            setLoaderEliminarSuplidor(false);
            cargarSuplidoresTwo();
        } catch (error) {
            setToast({
                msg: error.message || "Error al eliminar el suplidor",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);
        } finally {
            setLoaderEliminarSuplidor(false);
        }
    }

    /* Editar suplidor */

    const [mostrarEditarSuplidor, setMostrarEditarSuplidor] = useState(false)

    function editarSuplidor(cliente) {
        setMenuSuplidorAbierto(null);
        setMostrarEditarSuplidor(cliente)

    }

    /* Guardar editar cliente */


    async function guardarEditarSuplidor(data) {
        if (!mostrarEditarSuplidor) return;

        const res = await window.suplidores.actualizar({
            id: data.id,
            nombre: data.nombre,
            rnc: data.documento,
            contacto: data.contacto,
            telefono: data.telefono,
            correo: data.correo,
            direccion: data.direccion
        });

        console.log(data)

        if (res.ok) {
            setToast({
                msg: `Suplidor actualizado con éxito`,
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast((t) => ({ ...t, visible: false }));
            }, 4000);

            setMostrarEditarSuplidor(false)
            cargarSuplidoresTwo()
        } else {
            setToast({
                msg: res.message || "No se pudo actualizar el suplidor",
                type: "error",
                visible: true
            });
            setTimeout(() => {
                setToast((t) => ({ ...t, visible: false }));
            }, 4000);
        }
    }

    return (
        <div className="pagina-web">
            <h2 style={{ fontSize: "1.4rem", color: "var(--card)", margin: 0, marginBottom: "1rem" }}>Suplidores</h2>

            <div className="suplidores-header">

                <div className="botones-pc">

                    <button
                        className="boton-general"
                        style={{ width: "auto", marginBottom: "1.5rem", opacity: puedeRegistrarSuplidor ? 1 : 0.8 }}
                        onClick={() => setMostrarRegistrarSuplidor(true)}
                        disabled={!puedeRegistrarSuplidor}

                    >
                        Registrar suplidor
                    </button>


                </div>


            </div>



            <div className="contenedor-herramientas">

                <div className="buscador-web">
                    <Search size={19} />

                    <input
                        type="search"
                        placeholder="Buscar sesión por ID"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />

                    {busqueda && (
                        <button
                            onClick={() => setBusqueda("")}
                            aria-label="Limpiar búsqueda"
                        >
                            <X size={17} />
                        </button>
                    )}
                </div>





                <div className="filtros-web">
                    <select
                        value={estado}
                        onChange={(e) => {
                            setEstado(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="Todos">Todos</option>
                        <option value="activo">Activos</option>
                        <option value="inactivo">Inactivos</option>
                    </select>

                    <select
                        value={ordenar}
                        onChange={(e) => {
                            setOrdenar(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="reciente">Más recientes</option>
                        <option value="antiguo">Más antiguos</option>
                        <option value="nombre-asc">Nombre A-Z</option>
                        <option value="nombre-desc">Nombre Z-A</option>
                    </select>

                </div>
                <div className="botones-movil" style={{display: "none"}}>

                    <button
                        className="boton-general"
                        style={{ width: "auto", opacity: puedeRegistrarSuplidor ? 1 : 0.8 }}
                        onClick={() => setMostrarRegistrarSuplidor(true)}
                        disabled={!puedeRegistrarSuplidor}

                    >
                        Registrar suplidor
                    </button>

                </div>

            </div>



            <div className="pagina-listado-resumen">
                <p>Resultados: {totalSuplidores}</p>

            </div>

            <div className="tabla-dashboard-wrap tabla-encabezado-fijo">

                {menuSuplidorAbierto !== null && (
                    <div
                        className="menu"
                        ref={menuRef}
                        style={{
                            position: "fixed",
                            top: `${menuPos.top}px`,
                            left: `${menuPos.left}px`,
                            zIndex: 1000
                        }}
                    >
                        <button
                            style={{ borderTopLeftRadius: 6, borderTopRightRadius: 6 }}
                            onClick={() => {
                                const suplidor = suplidores.find((p) => p.id === menuSuplidorAbierto);
                                if (suplidor) verDetallesSuplidor(suplidor);
                            }}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="16" height="16" fill="currentColor"><path d="M320 96C239.2 96 174.5 132.8 127.4 176.6C80.6 220.1 49.3 272 34.4 307.7C31.1 315.6 31.1 324.4 34.4 332.3C49.3 368 80.6 420 127.4 463.4C174.5 507.1 239.2 544 320 544C400.8 544 465.5 507.2 512.6 463.4C559.4 419.9 590.7 368 605.6 332.3C608.9 324.4 608.9 315.6 605.6 307.7C590.7 272 559.4 220 512.6 176.6C465.5 132.9 400.8 96 320 96zM176 320C176 240.5 240.5 176 320 176C399.5 176 464 240.5 464 320C464 399.5 399.5 464 320 464C240.5 464 176 399.5 176 320zM320 256C320 291.3 291.3 320 256 320C244.5 320 233.7 317 224.3 311.6C223.3 322.5 224.2 333.7 227.2 344.8C240.9 396 293.6 426.4 344.8 412.7C396 399 426.4 346.3 412.7 295.1C400.5 249.4 357.2 220.3 311.6 224.3C316.9 233.6 320 244.4 320 256z" /></svg>
                            Ver suplidor
                        </button>

                        <button

                            onClick={() => {
                                const suplidor = suplidores.find((p) => p.id === menuSuplidorAbierto);
                                if (suplidor) RegistrarCompraSuplidor(suplidor);
                            }}
                            disabled={!puedeRegistrarSuplidorCompra}
                            style={!puedeRegistrarSuplidorCompra ? { opacity: 0.6 } : {}}

                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="16" height="16" fill="currentColor"><path d="M352 128C352 110.3 337.7 96 320 96C302.3 96 288 110.3 288 128L288 288L128 288C110.3 288 96 302.3 96 320C96 337.7 110.3 352 128 352L288 352L288 512C288 529.7 302.3 544 320 544C337.7 544 352 529.7 352 512L352 352L512 352C529.7 352 544 337.7 544 320C544 302.3 529.7 288 512 288L352 288L352 128z" /></svg>
                            Registrar compra
                        </button>


                        <button
                            onClick={() => {
                                const suplidor = suplidores.find((p) => p.id === menuSuplidorAbierto);
                                if (suplidor) editarSuplidor(suplidor);
                            }}
                            disabled={!puedeEditarSuplidores}
                            style={!puedeEditarSuplidores ? { opacity: 0.6 } : {}}



                        >

                            <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640"><path d="M416.9 85.2L372 130.1L509.9 268L554.8 223.1C568.4 209.6 576 191.2 576 172C576 152.8 568.4 134.4 554.8 120.9L519.1 85.2C505.6 71.6 487.2 64 468 64C448.8 64 430.4 71.6 416.9 85.2zM338.1 164L122.9 379.1C112.2 389.8 104.4 403.2 100.3 417.8L64.9 545.6C62.6 553.9 64.9 562.9 71.1 569C77.3 575.1 86.2 577.5 94.5 575.2L222.3 539.7C236.9 535.6 250.2 527.9 261 517.1L476 301.9L338.1 164z" /></svg>
                            Editar suplidor
                        </button>

                        <button
                            className="eliminar-general"
                            style={!puedeEliminarSuplidores ? { opacity: 0.6, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 } : { borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }}
                            disabled={!puedeEliminarSuplidores}
                            onClick={() => {
                                const suplidor = suplidores.find((p) => p.id === menuSuplidorAbierto);
                                if (suplidor) eliminarSuplidor(suplidor);
                            }}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" width={16} viewBox="0 0 640 640"><path d="M232.7 69.9L224 96L128 96C110.3 96 96 110.3 96 128C96 145.7 110.3 160 128 160L512 160C529.7 160 544 145.7 544 128C544 110.3 529.7 96 512 96L416 96L407.3 69.9C402.9 56.8 390.7 48 376.9 48L263.1 48C249.3 48 237.1 56.8 232.7 69.9zM512 208L128 208L149.1 531.1C150.7 556.4 171.7 576 197 576L443 576C468.3 576 489.3 556.4 490.9 531.1L512 208z" /></svg>
                            Eliminar suplidor
                        </button>
                    </div>
                )}


                <div className="tabla-dashboard-wrap inventario-tabla-contenedor">
                    <table className="tabla-dashboard tabla-dashboard--suplidores inventario-tabla-web">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Nombre</th>
                                <th>RNC</th>
                                <th>Contacto</th>
                                <th>Teléfono</th>
                                <th>Correo</th>
                                <th>Estado</th>
                                <th>Última compra</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loadingTwo && (
                                <tr className="tabla-fila-estado">
                                    <td colSpan={9}>
                                        <div className="loader-two"></div>
                                    </td>
                                </tr>
                            )}

                            {!cargando && suplidores.length > 0 ? (
                                suplidores.map((s) => (
                                    <tr key={s.id}>
                                        <td data-label="#">
                                            #{s.numero_suplidor}
                                        </td>

                                        <td data-label="Nombre" style={{ fontWeight: "bold" }}>
                                            {s.nombre}
                                        </td>

                                        <td data-label="RNC">
                                            {s.rnc || "-"}
                                        </td>

                                        <td data-label="Contacto">
                                            {s.contacto || "-"}
                                        </td>

                                        <td data-label="Teléfono">
                                            {s.telefono || "-"}
                                        </td>

                                        <td data-label="Correo">
                                            {s.correo || "-"}
                                        </td>

                                        <td data-label="Estado">
                                            <span
                                                style={{
                                                    color: s.activo ? "#4ade80" : "#f87171",
                                                    fontWeight: "600"
                                                }}
                                            >
                                                {s.activo ? "Activo" : "Inactivo"}
                                            </span>
                                        </td>

                                        <td data-label="Última compra">
                                            {s.ultima_compra_fecha
                                                ? formatearFechaHora(s.ultima_compra_fecha)
                                                : "Sin compras"}
                                        </td>

                                        <td data-label="Acciones">
                                            <div className="clientes-acciones-wrapper">
                                                <button
                                                    type="button"
                                                    className="inventario-acciones"
                                                    onClick={(e) =>
                                                        abrirMenuSuplidor(
                                                            s.id,
                                                            e.currentTarget,
                                                            s.activo
                                                        )
                                                    }
                                                    aria-label={`Acciones de ${s.nombre}`}
                                                    aria-expanded={menuSuplidorAbierto === s.id}
                                                >
                                                    <MoreVertical size={19} />
                                                </button>

                                                {menuSuplidorAbierto === s.id && (
                                                    <div
                                                        className={`inventario-menu-contenedor ${menuSuplidorPosicion} ${menuSuplidorLateral}`}
                                                    >
                                                        {renderMenuAccionesSuplidor(s)}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : !cargando && suplidores.length === 0 ? (
                                <tr className="tabla-fila-estado">
                                    <td colSpan={9} className="tabla-celda-vacia">
                                        <div>
                                            <strong>No hay suplidores</strong>
                                            <span>No se encontraron suplidores para mostrar.</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : cargando ? (
                                <tr className="tabla-fila-estado">
                                    <td colSpan={9} className="tabla-celda-vacia">
                                        <span className="loader-card"></span>
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>

                    <div className="inventario-tarjetas">
                        {suplidores.map((suplidor) => (
                            <article
                                className={`inventario-producto-card ${menuSuplidorAbierto === suplidor.id ? "menu-activo" : ""
                                    }`}
                                key={suplidor.id}
                            >
                                <div className="inventario-card-superior">
                                    <strong>#{suplidor.numero_suplidor}</strong>

                                    <button
                                        type="button"
                                        className="inventario-acciones"
                                        onClick={(e) =>
                                            abrirMenuSuplidor(
                                                suplidor.id,
                                                e.currentTarget,
                                                suplidor.activo
                                            )
                                        }
                                        aria-label={`Acciones de ${suplidor.nombre}`}
                                        aria-expanded={menuSuplidorAbierto === suplidor.id}
                                    >
                                        <MoreVertical size={19} />
                                    </button>

                                    {menuSuplidorAbierto === suplidor.id && (
                                        <div
                                            className={`inventario-menu-contenedor ${menuSuplidorPosicion} ${menuSuplidorLateral}`}
                                        >
                                            {renderMenuAccionesSuplidor(suplidor)}
                                        </div>
                                    )}
                                </div>

                                <h3>{suplidor.nombre}</h3>

                                <span className="inventario-card-codigo">
                                    {suplidor.rnc || "Sin RNC"}
                                </span>

                                <div className="inventario-card-datos">
                                    <div>
                                        <span>Contacto</span>
                                        <strong>{suplidor.contacto || "-"}</strong>
                                    </div>

                                    <div>
                                        <span>Teléfono</span>
                                        <strong>{suplidor.telefono || "-"}</strong>
                                    </div>

                                    <div>
                                        <span>Correo</span>
                                        <strong>{suplidor.correo || "-"}</strong>
                                    </div>

                                    <div>
                                        <span>Estado</span>
                                        <strong
                                            style={{
                                                color: suplidor.activo ? "#4ade80" : "#f87171"
                                            }}
                                        >
                                            {suplidor.activo ? "Activo" : "Inactivo"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Última compra</span>
                                        <strong>
                                            {suplidor.ultima_compra_fecha
                                                ? formatearFechaHora(suplidor.ultima_compra_fecha)
                                                : "Sin compras"}
                                        </strong>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </div>

            <Paginacion
                pagina={pagina}
                setPagina={setPagina}
                porPagina={porPagina}
                setPorPagina={setPorPagina}
                total={totalSuplidores}
            />

            {/* 
            <VerSuplidorModal
                suplidor={suplidorSeleccionado}
                mostrar={mostrarVerSuplidor}
                setMostrarVerSuplidor={setMostrarVerSuplidor}
                mostrarVerSuplidor={mostrarVerSuplidor}
                setSuplidorSeleccionado={setSuplidorSeleccionado}

            />

            <RegistrarCompraModal
                mostrar={mostrarRegistrarCompra}
                suplidor={suplidorSeleccionado}
                suplidores={suplidores}
                setToast={setToast}
                permisos={permisos}
                setMostrarRegistrarCompra={setMostrarRegistrarCompra}
                mostrarRegistrarCompra={mostrarRegistrarCompra}
            />

            <RegistrarSuplidorModal
                mostrar={mostrarRegistrarSuplidor}
                mostrarRegistrarSuplidor={mostrarRegistrarSuplidor}
                setMostrarRegistrarSuplidor={setMostrarRegistrarSuplidor}
                setLoaderRegistrarSuplidor={setLoaderRegistrarSuplidor}
                loaderRegistrarSuplidor={loaderRegistrarSuplidor}
                onSubmit={registrarSuplidor}
                

            />

            <EliminarSuplidorModal
                mostrar={mostrarEliminarSuplidor}
                suplidor={mostrarEliminarSuplidor}
                onClose={() => setMostrarEliminarSuplidor(false)}
                onSubmit={eliminarSuplidorConfirmar}
                permisos={permisos}
                loader={loaderEliminarSuplidor}

            />

            <EditarSuplidorModal
                mostrar={mostrarEditarSuplidor}
                suplidor={mostrarEditarSuplidor}
                onClose={() => setMostrarEditarSuplidor(false)}
                permisos={permisos}
                onSubmit={guardarEditarSuplidor}
            /> */}

        </div>
    )
}