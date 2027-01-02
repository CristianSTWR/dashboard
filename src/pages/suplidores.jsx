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

import VerSuplidorModal from "../components/VerSuplidorModal.jsx"
import RegistrarCompraModal from "../components/RegistrarCompraModal.jsx";
import EliminarSuplidorModal from "../components/EliminarSuplidorModal.jsx";

import EditarSuplidorModal from "../components/EditarSuplidorModal";

import useToast from "../hooks/useToast";
import Toast from "../components/Toast"
/* 
 */


import RegistrarSuplidorModal from "../components/RegistrarSuplidorModal.jsx";
import Paginacion from "../components/Paginacion";

import { usePermisos } from "../context/PermisosContext";

import API, { apiFetch } from "../config/apiClient";
import { useEmpresaCompartida } from "../components/EmpresaContext";

export default function Suplidores() {

    const [suplidores, setSuplidores] = useState([]);

    const { empresa } = useEmpresaCompartida();
    const { permisos } = usePermisos();

    const firstLoad = useRef(true);

    const [busqueda, setBusqueda] = useState("");

    const [totalSuplidores, setTotalSuplidores] = useState(0);

    const [estado, setEstado] = useState("Todos");

    const [ordenar, setOrdenar] = useState("reciente");

    const [pagina, setPagina] = useState(1);

    const [porPagina, setPorPagina] = useState(10);

    const [cargando, setCargando] = useState(true);

    const [menuSuplidorPosicion, setMenuSuplidorPosicion] = useState("abajo");
    const [menuSuplidorLateral, setMenuSuplidorLateral] = useState("izquierda");

    const [suplidorSeleccionado, setSuplidorSeleccionado] =
        useState(null);

    const [menuSuplidorAbierto, setMenuSuplidorAbierto] = useState(null);
    const [mostrarVerSuplidor, setMostrarVerSuplidor] = useState(false);
    const [loadingTwo, SetLoadingTwo] = useState(false);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);
    const menuSuplidorRef = useRef(null);



    const puedeRegistrarSuplidor = permisos.includes("suplidores.registrar")
    const puedeRegistrarSuplidorCompra = permisos.includes("suplidores.registrar.compra")
    const puedeEliminarSuplidores = permisos.includes("suplidores.eliminar")
    const puedeEditarSuplidores = permisos.includes("suplidores.editar")

    const [toast, setToast] = useToast();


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
            console.log("Registrar suplidor con datos:", data);
            if (loaderRegistrarSuplidor) return;

            setLoaderRegistrarSuplidor(true);

            if (!data?.nombre?.trim()) {
                throw new Error("El nombre del suplidor es obligatorio");
            }

            const suplidor = {
                nombre: data.nombre.trim(),
                rnc: data.documento || null,
                contacto: data.contacto || null,
                telefono: data.telefono || null,
                correo: data.correo || null,
                direccion: data.direccion || null
            };

            const response = await apiFetch(
                `${API}/suplidores`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(suplidor)
                }
            );

            const res = await response.json();

            if (!response.ok) {
                const mensaje = Array.isArray(res.detail)
                    ? res.detail.map(error => error.msg).join(", ")
                    : res.detail || "No se pudo registrar el suplidor";

                throw new Error(mensaje);
            }

            if (!res.ok) {
                throw new Error(
                    res.message || "No se pudo registrar el suplidor"
                );
            }

            setToast({
                msg: res.message || "Suplidor registrado con éxito",
                type: "success",
                visible: true
            });


            setMostrarRegistrarSuplidor(false);
            if (res.data) {
                setSuplidores(prev => [
                    res.data,
                    ...prev
                ]);
            }

        } catch (error) {
            console.error("ERROR REGISTRANDO SUPLIDOR:", error);

            setToast({
                msg: error.message || "Ocurrió un error al registrar el suplidor",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({
                    ...t,
                    visible: false
                }));
            }, 4000);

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
        if (loaderEliminarSuplidor) return;

        setLoaderEliminarSuplidor(true);

        if (!suplidor?.id) {
            throw new Error("No se ha seleccionado un suplidor válido");
        }

        if (!contraseña?.trim()) {
            throw new Error("Por favor, ingresa tu contraseña para confirmar");
        }

        const response = await apiFetch(
            `${API}/suplidores/${suplidor.id}`,
            {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contraseña: contraseña.trim()
                })
            }
        );

        const res = await response.json();

        if (!response.ok) {
            const mensaje = Array.isArray(res.detail)
                ? res.detail.map(error => error.msg).join(", ")
                : res.detail || "No se pudo eliminar el suplidor";

            throw new Error(mensaje);
        }

        if (!res.ok) {
            throw new Error(
                res.message || "No se pudo eliminar el suplidor"
            );
        }

        setToast({
            msg: res.message || "Suplidor eliminado correctamente",
            type: "success",
            visible: true
        });

        setMostrarEliminarSuplidor(false);

        await cargarSuplidoresTwo();

    } catch (error) {
        console.error("ERROR ELIMINANDO SUPLIDOR:", error);

        setToast({
            msg: error.message || "Ocurrió un error al eliminar el suplidor",
            type: "error",
            visible: true
        });

        setTimeout(() => {
            setToast(t => ({
                ...t,
                visible: false
            }));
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

    /* Guardar editar suplidor */


    
    async function guardarEditarSuplidor(data) {
        try {
            if (!mostrarEditarSuplidor) return;

            if (!data?.id) {
                throw new Error("No se indicó el suplidor");
            }

            if (!data.nombre?.trim()) {
                throw new Error("El nombre del suplidor es obligatorio");
            }

            const suplidor = {
                nombre: data.nombre.trim(),
                rnc: data.documento || null,
                contacto: data.contacto || null,
                telefono: data.telefono || null,
                correo: data.correo || null,
                direccion: data.direccion || null
            };

            const response = await apiFetch(
                `${API}/suplidores/${data.id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(suplidor)
                }
            );

            const resultado = await response.json();

            if (!response.ok || !resultado.ok) {
                throw new Error(
                    resultado.detail ||
                    resultado.message ||
                    "No se pudo actualizar el suplidor"
                );
            }

            setToast({
                msg: "Suplidor actualizado con éxito",
                type: "success",
                visible: true
            });


            setMostrarEditarSuplidor(false);

            await cargarSuplidoresTwo();

        } catch (error) {
            console.error("ERROR ACTUALIZANDO SUPLIDOR:", error);

            setToast({
                msg: error.message || "Error al actualizar el suplidor",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({
                    ...t,
                    visible: false
                }));
            }, 4000);
        }
    }


    const renderMenuAccionesSuplidor = (suplidor) => (
        <div className="inventario-menu-acciones" ref={menuSuplidorRef}>
            <button onClick={() => verDetallesSuplidor(suplidor)}>
                <Eye size={17} />
                Ver suplidor
            </button>

            <button onClick={() => RegistrarCompraSuplidor(suplidor)}>
                <Plus size={17} />
                Registrar compra
            </button>

            <button onClick={() => editarSuplidor(suplidor)}>
                <Pencil size={17} />
                Editar suplidor
            </button>

            <button
                className="inventario-accion-eliminar"
                onClick={() => eliminarSuplidor(suplidor)}
            >
                <Trash2 size={17} />
                Eliminar suplidor
            </button>
        </div>
    );

    useEffect(() => {
        const cerrarMenu = (e) => {
            if (
                menuSuplidorRef.current &&
                !menuSuplidorRef.current.contains(e.target) &&
                !e.target.closest(".clientes-acciones-wrapper")
            ) {
                setMenuSuplidorAbierto(null);
            }
        };

        document.addEventListener("mousedown", cerrarMenu);
        document.addEventListener("touchstart", cerrarMenu);

        return () => {
            document.removeEventListener("mousedown", cerrarMenu);
            document.removeEventListener("touchstart", cerrarMenu);
        };
    }, []);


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
                <div className="botones-movil" style={{ display: "none" }}>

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
                                <th></th>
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

                                        <td data-label="">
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

            <Toast
                visible={toast.visible}
                type={toast.type}
                msg={toast.msg}
            />

            <Paginacion
                pagina={pagina}
                setPagina={setPagina}
                porPagina={porPagina}
                setPorPagina={setPorPagina}
                total={totalSuplidores}
            />

            <RegistrarSuplidorModal
                mostrar={mostrarRegistrarSuplidor}
                mostrarRegistrarSuplidor={mostrarRegistrarSuplidor}
                setMostrarRegistrarSuplidor={setMostrarRegistrarSuplidor}
                setLoaderRegistrarSuplidor={setLoaderRegistrarSuplidor}
                loaderRegistrarSuplidor={loaderRegistrarSuplidor}
                onSubmit={registrarSuplidor}


            />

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
                empresaCache={empresa}
                setMostrarRegistrarCompra={setMostrarRegistrarCompra}
                mostrarRegistrarCompra={mostrarRegistrarCompra}
                
                onClose={() => setMostrarRegistrarCompra(false)}
            />

            <EliminarSuplidorModal
                mostrar={mostrarEliminarSuplidor}
                suplidor={mostrarEliminarSuplidor}
                onClose={() => setMostrarEliminarSuplidor(false)}
                onSubmit={eliminarSuplidorConfirmar}
                permisos={permisos}
                loader={loaderEliminarSuplidor}
                setToast={setToast}

            />

           <EditarSuplidorModal
                mostrar={mostrarEditarSuplidor}
                suplidor={mostrarEditarSuplidor}
                onClose={() => setMostrarEditarSuplidor(false)}
                permisos={permisos}
                onSubmit={guardarEditarSuplidor}
            /> 

        </div>
    )
}