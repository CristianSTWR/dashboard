import "../styles/clientes.css";
import VerClienteModal from "../components/VerClienteModal";
import EliminarClienteModal from "../components/EliminarClienteModal";
import EditarClienteModal from "../components/EditarClienteModal";
import RegistrarClienteModal from "../components/RegistrarClienteModal";
/* 
import RegistrarClienteModal from "../components/RegistrarClienteModal"; 

import VerCliente from "../components/VerCliente";

*/
import {
    Search,
    MoreVertical,
    Trash2,
    Pencil,
    Eye,
    X
} from "lucide-react";

import { usePermisos } from "../context/PermisosContext";

import React, { use, useEffect, useMemo, useState, useRef, useCallback } from "react";
import { formatoMoneda, formatearFechaHora, tiempoRelativo } from "../hooks/Helper";
import Paginacion from "../components/Paginacion";
import { data } from "react-router-dom";
import API, { apiFetch } from "../config/apiClient";
import useToast from "../hooks/useToast";
import Toast from "../components/Toast"
import useEmpresaWebSocket from "../hooks/useEmpresaWebSocket";
import { useEmpresaCompartida } from "../components/EmpresaContext";


export default function Clientes({ setEmpresaCache }) {


    const { empresa } = useEmpresaCompartida();

    const facturacionFiscalHabilitada = empresa?.ncf === true;

    const [mostrarRegistrarClientes, setMostrarRegistrarClientes] = useState(false);
    const [loaderRegistrarClientes, setLoaderRegistrarClientes] = useState(false)
    const [loadingTwo, setLoadingTwo] = useState(false)
    const [totalClientes, setTotalClientes] = useState(0);
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    const [toast, setToast] = useToast();

    /*  */

    const [clientes, setClientes] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);

    const [busqueda, setBusqueda] = useState("");
    const [estadoCredito, setEstadoCredito] = useState("");
    const [balanceFiltro, setBalanceFiltro] = useState("");
    const [actividad, setActividad] = useState("");
    const [ordenar, setOrdenar] = useState("nombre");

    const [menuClienteAbierto, setMenuClienteAbierto] = useState(null);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);
    const firstLoad = useRef(true);

    const [menuClientePosicion, setMenuClientePosicion] = useState("abajo");
    const [menuClienteLateral, setMenuClienteLateral] = useState("izquierda");

    const menuClienteRef = useRef(null);

    const [tab, setTab] = useState("clientes")

    function cambiarFiltro(setter, value) {
        setter(value);
        setPagina(1);
    }

    const { permisos } = usePermisos();

    /* Seleccionar */
    const [seleccionados, setSeleccionados] = useState(new Set());

    /* Permisos */
    const puedeVerClientes = permisos.includes("clientes.ver");
    const puedeRegistarClientes = permisos.includes("clientes.crear");
    const puedeEditarClientes = permisos.includes("clientes.editar")
    const puedeEliminarClientes = permisos.includes("clientes.eliminar")



    function limpiarSeleccion() {
        setSeleccionados(new Set());
    }

    function toggleSeleccion(id) {
        setSeleccionados((prev) => {
            const nuevo = new Set(prev);
            if (nuevo.has(id)) {
                nuevo.delete(id);
            } else {
                nuevo.add(id);
            }
            return nuevo;
        });
    }


    const cargarClientes = useCallback(async ({ silencioso = false } = {}) => {
        if (!silencioso) setLoading(true);


        try {
            const parametros = new URLSearchParams({
                pagina: String(pagina),
                limite: String(porPagina),
                busqueda: busqueda.trim(),
                estado_credito: estadoCredito,
                balance: balanceFiltro,
                actividad,
                ordenar
            });

            const response = await apiFetch(
                `${API}/clientes/cargar?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudieron cargar los clientes"
                );
            }

            setClientes(Array.isArray(data.data) ? data.data : []);
            setTotal(Number(data.total) || 0);
            setTotalClientes(Number(data.total) || 0);

            const paginaRespuesta = Number(data.pagina);

            if (Number.isInteger(paginaRespuesta) && paginaRespuesta > 0) {
                setPagina(paginaRespuesta);
            }

        } catch (error) {
            console.error("ERROR CARGANDO CLIENTES:", error);


            if (!silencioso) {
                setClientes([]);
                setTotal(0);
                setTotalClientes(0);
            }
        } finally {
            if (!silencioso) setLoading(false);
        }
    }, [
        busqueda,
        estadoCredito,
        balanceFiltro,
        actividad,
        ordenar,
        pagina,
        porPagina
    ]);


    /* const cargarClientesTwo = async () => {
        setLoadingTwo(true);

        const res = await window.clientes.getall({
            busqueda: busqueda.trim(),
            estado_credito: estadoCredito,
            balance: balanceFiltro,
            actividad,
            ordenar,
            pagina,
            porPagina,
            limite: porPagina
        });

        if (res.ok) {
            setClientes(res.clientes);
            setTotal(res.total);

            setTotalClientes(Number(res.total || 0));


        }

        setLoadingTwo(false);
    }; */

    useEffect(() => {
        if (firstLoad.current) {
            firstLoad.current = false;
            cargarClientes();
            return;
        }
        cargarClientes();
    }, [busqueda, estadoCredito, balanceFiltro, actividad, ordenar, pagina, porPagina]);


    /*  */

    /* Registrar clientes */
    async function registrarCliente(data) {
        try {
            if (loaderRegistrarClientes) return;

            setLoaderRegistrarClientes(true);

            const response = await apiFetch(`${API}/clientes`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nombre: data.nombre,
                    telefono: data.telefono,
                    email: data.correo,
                    direccion: data.direccion,
                    ciudad: data.ciudad,
                    sector: data.sector,
                    documento: data.documento,
                    limite_credito: data.creditos,
                    cliente_fiscal: data.cliente_fiscal
                })
            });

            const res = await response.json();

            if (!response.ok) {
                const mensaje = Array.isArray(res.detail)
                    ? res.detail.map(error => error.msg).join(", ")
                    : res.detail || "No se pudo registrar el cliente";

                throw new Error(mensaje);
            }

            if (!res.ok) {
                throw new Error(
                    res.message || "No se pudo registrar el cliente"
                );
            }

            setToast({
                msg: "Cliente registrado con éxito",
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

            setMostrarRegistrarClientes(false);

            if (res.data) {
                setClientes(prev => [res.data, ...prev].slice(0, porPagina));
                setTotal(prev => prev + 1);
                setTotalClientes(prev => prev + 1);
            }

        } catch (error) {
            console.error("ERROR REGISTRANDO CLIENTE:", error);

            setToast({
                msg: error.message || "Ocurrió un error al registrar el cliente",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

        } finally {
            setLoaderRegistrarClientes(false);
        }
    }

    /* Menu */

    const abrirMenuCliente = (id, elemento) => {
        if (menuClienteAbierto === id) {
            setMenuClienteAbierto(null);
            return;
        }

        const rect = elemento.getBoundingClientRect();
        const viewport = window.visualViewport;

        const limiteSuperior = viewport?.offsetTop ?? 0;
        const limiteInferior =
            limiteSuperior + (viewport?.height ?? window.innerHeight);

        const espacioArriba = rect.top - limiteSuperior;
        const espacioAbajo = limiteInferior - rect.bottom;

        const alturaMenu = 250;
        const anchoMenu = 210;

        const posicion =
            espacioAbajo >= alturaMenu
                ? "abajo"
                : espacioArriba >= alturaMenu
                    ? "arriba"
                    : espacioArriba > espacioAbajo
                        ? "arriba"
                        : "abajo";

        const espacioDerecha = window.innerWidth - rect.right;

        const lateral =
            espacioDerecha < anchoMenu + 12
                ? "izquierda"
                : "derecha";

        setMenuClientePosicion(posicion);
        setMenuClienteLateral(lateral);
        setMenuClienteAbierto(id);
    };


    const renderMenuAccionesCliente = (cliente) => (
        <div className="inventario-menu-acciones" ref={menuClienteRef}>
            <button onClick={() => verDetallesCliente(cliente)}>
                <Eye size={17} />
                Ver detalles
            </button>

            <button onClick={() => editarCliente(cliente)}>
                <Pencil size={17} />
                Editar cliente
            </button>

            <button
                className="inventario-accion-eliminar"
                onClick={() => eliminarCliente(cliente)}
            >
                <Trash2 size={17} />
                Eliminar cliente
            </button>
        </div>
    );


    useEffect(() => {
        const cerrarMenu = (e) => {
            if (
                menuClienteRef.current &&
                !menuClienteRef.current.contains(e.target) &&
                !e.target.closest(".clientes-acciones-wrapper")
            ) {
                setMenuClienteAbierto(null);
            }
        };

        document.addEventListener("mousedown", cerrarMenu);
        document.addEventListener("touchstart", cerrarMenu);

        return () => {
            document.removeEventListener("mousedown", cerrarMenu);
            document.removeEventListener("touchstart", cerrarMenu);
        };
    }, []);

    /*  */

    const [mostrarEditarCliente, setMostrarEditarCliente] = useState(false)

    function editarCliente(cliente) {
        setMenuClienteAbierto(null);
        setMostrarEditarCliente(cliente)

    }

    /* Guardar editar cliente */

    const guardarEditarCliente = async (data) => {
        if (!mostrarEditarCliente) return;

        try {
            const response = await apiFetch(`${API}/clientes/${data.id}`, {
                method: "PUT",
                body: JSON.stringify({
                    nombre: data.nombre,
                    documento: data.documento,
                    telefono: data.telefono,
                    correo: data.correo,
                    direccion: data.direccion,
                    ciudad: data.ciudad,
                    sector: data.sector,
                    limite_credito: data.limite_credito,
                    cliente_fiscal: data.cliente_fiscal
                })
            });

            const res = await response.json();

            if (!response.ok) {
                throw new Error(
                    res.detail || res.message || "Error al actualizar el cliente"
                );
            }

            const clienteActualizado = res.data;

            setClientes(prev =>
                prev.map(cliente =>
                    cliente.id === clienteActualizado.id
                        ? {
                            ...cliente,
                            ...clienteActualizado,
                            email: clienteActualizado.email
                        }
                        : cliente
                )
            );

            setMostrarEditarCliente(false);

            setToast({
                msg: "Cliente actualizado con éxito",
                type: "success",
                visible: true
            });

            return res;

        } catch (error) {
            console.error("ERROR ACTUALIZANDO CLIENTE:", error);

            setToast({
                msg: error.message || "Error al actualizar el cliente",
                type: "error",
                visible: true
            });

            return {
                ok: false,
                message: error.message
            };
        }
    };



    /* Ver cliente */

    const [mostrarVerCliente, setMostrarVerCliente] = useState(false)

    function verDetallesCliente(cliente) {
        setMostrarVerCliente(cliente)
        setMenuClienteAbierto(null)
    }

    function actualizarClienteTrasAbono(clienteId, montoAbono) {
        const actualizar = (cliente) => cliente?.id === clienteId
            ? {
                ...cliente,
                balance: Math.max(0, Number(cliente.balance || 0) - Number(montoAbono || 0)),
                estado_credito: Math.max(0, Number(cliente.balance || 0) - Number(montoAbono || 0)) > 0 ? "con_saldo" : "al_dia"
            }
            : cliente;

        setClientes(actuales => actuales.map(actualizar));
        setMostrarVerCliente(actualizar);
    }

    /* Eliminar clientes */

    const [mostrarEliminarCliente, setMostrarEliminarCliente] = useState(false)
    const [loaderEliminarCliente, setLoaderEliminarCliente] = useState(false)

    async function eliminarCliente(cliente) {

        setMostrarEliminarCliente(cliente)
        setMenuClienteAbierto(null)

    }

    async function eliminarClienteConfirmar({ cliente, contraseña }) {
        try {
            if (loaderEliminarCliente) return;

            setLoaderEliminarCliente(true);

            if (!cliente?.id) {
                throw new Error("No se ha seleccionado un cliente válido");
            }

            if (!contraseña?.trim()) {
                throw new Error("Por favor, ingresa tu contraseña para confirmar");
            }

            const response = await apiFetch(
                `${API}/clientes/${cliente.id}`,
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
                    : res.detail || "No se pudo eliminar el cliente";

                throw new Error(mensaje);
            }

            if (!res.ok) {
                throw new Error(
                    res.message || "No se pudo eliminar el cliente"
                );
            }

            setToast({
                msg: res.message || "Cliente eliminado correctamente",
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

            setMostrarEliminarCliente(false);

            setClientes(prev =>
                prev.filter(item => item.id !== cliente.id)
            );

            setTotal(prev => Math.max(0, prev - 1));
            setTotalClientes(prev => Math.max(0, prev - 1));

        } catch (error) {
            console.error("ERROR ELIMINANDO CLIENTE:", error);

            setToast({
                msg: error.message || "Ocurrió un error al eliminar el cliente",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

        } finally {
            setLoaderEliminarCliente(false);
        }
    }

    return (
        <div className="pagina-web">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h1 className="pagina-titulo">Clientes</h1>
                <button
                    className="boton-general boton-registrar-clientes"
                    style={{ width: "auto", marginTop: 0, opacity: puedeRegistarClientes ? 1 : 0.8 }}
                    onClick={() => setMostrarRegistrarClientes(true)}
                    disabled={!puedeRegistarClientes}
                >
                    Registrar cliente
                </button>
            </div>

            <div className="contenedor-herramientas" >


                <div className="tabs-clientes" style={{ marginBottom: 10 }}>
                    <button
                        className={`${tab === "clientes" ? "activo" : ""}`}
                        onClick={() => setTab("clientes")}
                    >
                        Clientes
                    </button>
                    <button
                        className={`${tab === "cuentaxcobrar" ? "activo" : ""}`}
                        onClick={() => setTab("cuentaxcobrar")}
                    >
                        Cuenta por cobrar
                    </button>
                </div>

                {tab === "clientes" && (

                    <>

                        <div className="buscador-web" style={{ marginBottom: "1rem" }}>
                            <Search size={19} aria-hidden="true" />
                            <input
                                type="text"
                                placeholder="Buscar por código, nombre"
                                value={busqueda}
                                onChange={(e) => cambiarFiltro(setBusqueda, e.target.value)}
                            />

                            {busqueda && (
                                <button
                                    type="button"
                                    onClick={() => cambiarFiltro(setBusqueda, "")}
                                    aria-label="Limpiar búsqueda"
                                >
                                    <X size={17} />
                                </button>
                            )}

                        </div>

                        <div className="filtros-web">

                            <select
                                value={estadoCredito}
                                onChange={(e) => cambiarFiltro(setEstadoCredito, e.target.value)}
                            >
                                <option value="">Crédito: Todos</option>
                                <option value="al_dia">Crédito: Al día</option>
                                <option value="con_saldo">Crédito: Con saldo</option>
                                <option value="moroso">Crédito: Moroso</option>
                                <option value="bloqueado">Crédito: Bloqueado</option>
                            </select>

                            <select
                                value={balanceFiltro}
                                onChange={(e) => cambiarFiltro(setBalanceFiltro, e.target.value)}
                            >
                                <option value="">Balance: Todos</option>
                                <option value="sin_deuda">Sin deuda</option>
                                <option value="con_deuda">Con deuda</option>
                            </select>

                            <select
                                value={actividad}
                                onChange={(e) => cambiarFiltro(setActividad, e.target.value)}
                            >
                                <option value="">Actividad: Todos</option>
                                <option value="activos">Activos</option>
                                <option value="inactivos">Inactivos</option>
                            </select>

                            <select
                                value={ordenar}
                                onChange={(e) => cambiarFiltro(setOrdenar, e.target.value)}
                            >
                                <option value="nombre">Ordenar: Nombre</option>
                                <option value="total-desc">Ordenar: Más compra</option>
                                <option value="total-asc">Ordenar: Menos compra</option>
                                <option value="fecha-desc">Ordenar: Última compra</option>
                                <option value="balance-desc">Ordenar: Más deuda</option>
                            </select>

                        </div>

                        <div className="botones-movil" style={{ display: "none", alignItems: "center", gap: 5, width: "100%" }}>
                            <button className="boton-general" style={{ width: "100%", marginTop: "0.5rem" }} onClick={() => setMostrarAgregarProducto(true)}>
                                Registrar cliente
                            </button>

                        </div>
                    </>

                )

                }

            </div>










            {tab === "clientes" && (
                <>





                    <div className="pagina-listado-resumen">
                        <p>Resultados: {totalClientes}</p>
                        <button onClick={cargarClientes} type="button" className="pagina-actualizar" /* onClick={cargarProductosTwo} */>
                            Actualizar
                        </button>
                    </div>


                    <div className="tabla-dashboard-wrap inventario-tabla-contenedor">

                        <table className="tabla-dashboard inventario-tabla-web">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Clientes</th>
                                    <th>Documento</th>
                                    {facturacionFiscalHabilitada && <th>Tipo</th>}
                                    <th>Total comprado</th>
                                    <th>Balance</th>
                                    <th>Crédito</th>
                                    <th>Última compra</th>
                                    <th>Estado crédito</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loadingTwo && (
                                    <tr className="tabla-fila-estado">
                                        <td colSpan={facturacionFiscalHabilitada ? 10 : 9}>
                                            <div className="loader-two"></div>
                                        </td>
                                    </tr>
                                )}

                                {!loading && clientes.length > 0 ? (
                                    clientes.map((item) => (
                                        <tr key={item.id}>

                                            <td data-label="#">
                                                {item.codigo}
                                            </td>

                                            <td data-label="Clientes" style={{ fontWeight: "bold" }}>
                                                {item.nombre}
                                            </td>

                                            <td data-label="Documento">
                                                {item.documento || "-"}
                                            </td>

                                            {facturacionFiscalHabilitada && (
                                                <td data-label="Tipo">
                                                    {item.cliente_fiscal ? "Fiscal" : "Consumidor final"}
                                                </td>
                                            )}

                                            <td data-label="Total comprado">
                                                {formatoMoneda(item.total_comprado) || "$0.00"}
                                            </td>

                                            <td data-label="Balance">
                                                {formatoMoneda(item.balance) || "$0.00"}
                                            </td>

                                            <td data-label="Crédito">
                                                {formatoMoneda(item.creditos) || "$0.00"}
                                            </td>

                                            <td data-label="Última compra">
                                                {item.ultima_compra
                                                    ? tiempoRelativo(item.ultima_compra)
                                                    : "Sin compras"}
                                            </td>

                                            <td data-label="Estado crédito">
                                                {item.estado_credito === "al_dia" && "Al día"}
                                                {item.estado_credito === "con_saldo" && "Con saldo"}
                                                {item.estado_credito === "moroso" && "Moroso"}
                                                {item.estado_credito === "bloqueado" && "Bloqueado"}
                                            </td>

                                            <td data-label="Acciones">
                                                <div className="clientes-acciones-wrapper">

                                                    <button
                                                        type="button"
                                                        className="inventario-acciones"
                                                        onClick={(e) => abrirMenuCliente(item.id, e.currentTarget)}
                                                        aria-label={`Acciones de ${item.nombre}`}
                                                        aria-expanded={menuClienteAbierto === item.id}
                                                    >
                                                        <MoreVertical size={19} />
                                                    </button>

                                                    {menuClienteAbierto === item.id && (
                                                        <div className={`inventario-menu-contenedor ${menuClientePosicion} ${menuClienteLateral}`}>
                                                            {renderMenuAccionesCliente(item)}
                                                        </div>
                                                    )}

                                                </div>
                                            </td>

                                        </tr>
                                    ))
                                ) : !loading && clientes.length === 0 ? (
                                    <tr className="tabla-fila-estado">
                                        <td
                                            colSpan={facturacionFiscalHabilitada ? 10 : 9}
                                            className="tabla-celda-vacia"
                                        >
                                            <div>
                                                <strong>No hay clientes</strong>
                                                <span>No se encontraron clientes para mostrar.</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : loading ? (
                                    <tr className="tabla-fila-estado">
                                        <td
                                            colSpan={facturacionFiscalHabilitada ? 10 : 9}
                                            className="tabla-celda-vacia"
                                        >
                                            <span className="loader-card"></span>
                                        </td>
                                    </tr>
                                ) : null}
                            </tbody>
                        </table>

                        <div className="inventario-tarjetas">
                            {clientes.map((cliente) => (
                                <article
                                    className={`inventario-producto-card ${menuClienteAbierto === cliente.id ? "menu-activo" : ""
                                        }`}
                                    key={cliente.id}
                                >
                                    <div className="inventario-card-superior">

                                        <strong>{cliente.codigo}</strong>

                                        <button
                                            type="button"
                                            className="inventario-acciones"
                                            onClick={(e) =>
                                                abrirMenuCliente(cliente.id, e.currentTarget)
                                            }
                                            aria-label={`Acciones de ${cliente.nombre}`}
                                            aria-expanded={menuClienteAbierto === cliente.id}
                                        >
                                            <MoreVertical size={19} />
                                        </button>

                                        {menuClienteAbierto === cliente.id && (
                                            <div
                                                className={`inventario-menu-contenedor ${menuClientePosicion} ${menuClienteLateral}`}
                                            >
                                                {renderMenuAccionesCliente(cliente)}
                                            </div>
                                        )}

                                    </div>

                                    <h3>{cliente.nombre}</h3>

                                    <span className="inventario-card-codigo">
                                        {cliente.documento || "Sin documento"}
                                    </span>

                                    <div className="inventario-card-datos">
                                        <div>
                                            <span>Total comprado</span>
                                            <strong>{formatoMoneda(cliente.total_comprado)}</strong>
                                        </div>

                                        <div>
                                            <span>Balance</span>
                                            <strong>{formatoMoneda(cliente.balance)}</strong>
                                        </div>

                                        <div>
                                            <span>Crédito</span>
                                            <strong>{formatoMoneda(cliente.creditos)}</strong>
                                        </div>

                                        <div>
                                            <span>Estado crédito</span>
                                            <strong>
                                                {cliente.estado_credito === "al_dia" && "Al día"}
                                                {cliente.estado_credito === "con_saldo" && "Con saldo"}
                                                {cliente.estado_credito === "moroso" && "Moroso"}
                                                {cliente.estado_credito === "bloqueado" && "Bloqueado"}
                                                {!cliente.estado_credito && "Sin estado"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Última compra</span>
                                            <strong>
                                                {cliente.ultima_compra
                                                    ? tiempoRelativo(cliente.ultima_compra)
                                                    : "Sin compras"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Tipo</span>
                                            <strong>
                                                {cliente.cliente_fiscal
                                                    ? "Fiscal"
                                                    : "Consumidor final"}
                                            </strong>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                    </div>


                    <Paginacion
                        pagina={pagina}
                        setPagina={setPagina}
                        porPagina={porPagina}
                        setPorPagina={setPorPagina}
                        total={totalClientes}
                    />

                </>

            )

            }

            <VerClienteModal
                mostrar={mostrarVerCliente}
                cliente={mostrarVerCliente}
                onClose={() => setMostrarVerCliente(false)}
                permisos={permisos}
                setToast={setToast}
                empresaCache={empresa}
                onClienteActualizado={actualizarClienteTrasAbono}
            />

            <EditarClienteModal
                mostrar={mostrarEditarCliente}
                cliente={mostrarEditarCliente}
                onClose={() => setMostrarEditarCliente(false)}
                permisos={permisos}
                mostrarClienteFiscal={facturacionFiscalHabilitada}
                onSubmit={guardarEditarCliente}
            />

            <RegistrarClienteModal
                mostrar={mostrarRegistrarClientes}
                loader={loaderRegistrarClientes}
                permisos={permisos}
                mostrarClienteFiscal={facturacionFiscalHabilitada}
                onClose={() => setMostrarRegistrarClientes(false)}
                onSubmit={registrarCliente}
            />

            <EliminarClienteModal
                mostrar={mostrarEliminarCliente}
                cliente={mostrarEliminarCliente}
                onClose={() => setMostrarEliminarCliente(false)}
                onSubmit={eliminarClienteConfirmar}
                permisos={permisos}
                loader={loaderEliminarCliente}

            />


            {/* 

      

      */}

            <Toast
                visible={toast.visible}
                type={toast.type}
                msg={toast.msg}
            />




        </div>

    );
}
