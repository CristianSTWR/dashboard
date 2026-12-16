import { useState, useEffect, useRef, useMemo, use } from "react";
import { formatearFechaHora, formatoMoneda, formatearIdCorto, tiempoRelativo } from "../hooks/Helper";
import { createPortal } from "react-dom";
import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";
import VerVentaModal from "./VerVentaModal";
import API, { apiFetch } from "../config/apiClient";
import VentaAbonarModal from "../components/VentaAbonarModal";
import AbonosClienteContenido from "./AbonosClienteContenido";
/* import VentaAbonarModal from "./VentaAbonarModal";

import AbonoGlobalModal from "./AbonoGlobalModal"; */

/* import "../styles/config.css"; */

function VerClienteModal({ mostrar, cliente, onClose, setToast, permisos = [], empresaCache, onClienteActualizado, cajaActual, impresoraSeleccionada }) {


    const [tabActiva, setTabActiva] = useState("general")
    const [ventas, setVentas] = useState([]);
    const [cargandoVentas, setCargandoVentas] = useState(false);
    const [ventaAbonar, setVentaAbonar] = useState(false);
    useBloqueoModal(mostrar);
    const puedeAbonar = permisos.includes("ventas.abonar.pago");
    const esPWA = useEsPWA();
    const contenidoRef = useRef(null);

    const cerrarModal = useModalDismiss(
        mostrar,
        onClose,
        contenidoRef,
        () => {
            if (menuAbierto) {
                setMenuAbierto(false);
                return true;
            }

            return false;
        }
    );

    const cargarVentas = async () => {
        if (!cliente?.id || !puedeAbonar) return;

        setCargandoVentas(true);

        try {
            const response = await apiFetch(`${API}/clientes/${cliente.id}/ventas`);

            const res = await response.json();

            if (!response.ok) {
                throw new Error(
                    res.detail || res.message || "No se pudieron cargar las ventas"
                );
            }

            setVentas(Array.isArray(res.ventas) ? res.ventas : []);

            return res;

        } catch (error) {
            console.error("ERROR CARGANDO VENTAS DEL CLIENTE:", error);

            setToast?.({
                msg: error.message || "No se pudieron cargar las ventas",
                type: "error",
                visible: true
            });

            return {
                ok: false,
                message: error.message
            };

        } finally {
            setCargandoVentas(false);
        }
    };



    useEffect(() => {
        setTabActiva("general");
        setVentas([]);
        setVentaAbonar(false);
        setMenuAbierto(false)
    }, [cliente?.id]);


    const [ventasPendientes, setVentasPendientes] = useState([]);

    const cargarVentasPendientes = async () => {
        if (!cliente?.id) return [];

        const res = await window.clientes.ventas(cliente.id);


        if (!res?.ok) {
            setToast?.({
                msg: res?.message || "No se pudieron cargar las ventas pendientes",
                type: "error",
                visible: true
            });
            return [];
        }

        const pendientes = (res.ventas || []).filter(venta =>
            !venta.devolucion_total &&
            Number(venta.monto_pendiente || 0) > 0.01
        );

        console.log(
            "SALDOS REALES DE VENTAS:",
            ventasPendientes.map(v => ({
                id: v.id,
                total: v.total,
                monto_pagado: v.monto_pagado,
                monto_pendiente: v.monto_pendiente
            }))
        );

        setVentas(res.ventas || []);

        return pendientes;
    };

    /* Menu */

    const botonMenuRef = useRef(null);
    const menuRef = useRef(null);

    const [menuAbierto, setMenuAbierto] = useState(false)

    useEffect(() => {
        function handleClickFuera(e) {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target) &&
                botonMenuRef.current &&
                !botonMenuRef.current.contains(e.target)
            ) {
                setMenuAbierto(false);
            }
        }

        document.addEventListener("mousedown", handleClickFuera);
        return () => document.removeEventListener("mousedown", handleClickFuera);
    }, []);

    useEffect(() => {
        function handleClickFuera(e) {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target) &&
                botonMenuRef.current &&
                !botonMenuRef.current.contains(e.target)
            ) {
                setMenuAbierto(false);
            }
        }

        document.addEventListener("mousedown", handleClickFuera);
        return () => document.removeEventListener("mousedown", handleClickFuera);
    }, []);

    /* Abono global */

    const [mostrarAbonoGlobal, setMostrarAbonoGlobal] = useState(false)

    async function registrarAbonoGlobal(data) {
        const res = await window.clientes.abonoGlobal(data);

        if (!res?.ok) {
            setToast?.({
                msg: res?.message || "No se pudo registrar el abono global",
                type: "error",
                visible: true
            });
            return;
        }

        setMostrarAbonoGlobal(false);

        const ventasRes = await window.clientes.ventas(cliente.id);

        if (ventasRes?.ok) {
            setVentas(ventasRes.ventas || []);

            setVentasPendientes(
                (ventasRes.ventas || []).filter(venta =>
                    !venta.devolucion_total &&
                    Number(venta.monto_pendiente || 0) > 0.01
                )
            );
        }

        onClienteActualizado?.(cliente.id, res.monto_abono);

        setToast?.({
            msg: "Abono global registrado correctamente",
            type: "success",
            visible: true
        });
    }

    const [ventaAbierta, setVentaAbierta] = useState(null);
    const [ventasActualizadas, setVentasActualizadas] = useState([]);
    const [cargandoVentaId, setCargandoVentaId] = useState(null);

    const obtenerCliente = (venta) =>
        venta?.cliente_nombre ||
        venta?.nombre_cliente ||
        venta?.cliente ||
        "Consumidor Final";

    const obtenerMetodoPago = (venta) =>
        venta?.tipo_pago ||
        venta?.metodo_pago_nombre ||
        "—";

    const obtenerEstado = (venta) =>
        String(venta?.estado || "pendiente").toLowerCase();

    const abrirVenta = async (venta) => {
        if (!venta?.id || cargandoVentaId) return;

        const ventaId = venta.id;

        setCargandoVentaId(ventaId);

        try {
            const parametros = new URLSearchParams({
                busqueda: String(ventaId),
                estado: "Todos",
                tipo_pago: "Todos",
                pagina: "1",
                por_pagina: "10"
            });

            const response = await apiFetch(
                `${API}/ventas?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const resultado = await response.json();

            if (!response.ok || !resultado?.ok) {
                throw new Error(
                    resultado?.detail ||
                    resultado?.message ||
                    "No se pudo buscar la venta"
                );
            }

            const ventaEncontrada = resultado.ventas?.find(
                item => String(item.id) === String(ventaId)
            );

            if (!ventaEncontrada) {
                throw new Error("No se encontró la venta");
            }

            setVentasActualizadas(actuales => [
                ...actuales.filter(
                    item => String(item.id) !== String(ventaEncontrada.id)
                ),
                ventaEncontrada
            ]);

            setVentaAbierta(ventaEncontrada);

        } catch (error) {
            console.error("ERROR ABRIENDO VENTA:", error);

            setToast?.({
                msg: error.message || "No se pudo abrir la venta",
                type: "error",
                visible: true
            });

        } finally {
            setCargandoVentaId(null);
        }
    };

    const abonarVenta = async ({
        venta_id,
        monto,
        metodo_pago_id
    }) => {
        if (!venta_id) {
            throw new Error("No se recibió el ID de la venta");
        }

        const response = await apiFetch(
            `${API}/ventas/${venta_id}/abonar`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    monto: Number(monto),
                    metodo_pago_id
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            const mensaje = Array.isArray(data.detail)
                ? data.detail.map(error => error.msg).join(", ")
                : data.detail || "No se pudo registrar el abono";

            throw new Error(mensaje);
        }

        return data;
    };

    const confirmarAbonoVenta = async (data) => {
        try {
            const res = await abonarVenta(data);

            const ventaLocal = ventas.find(
                v => String(v.id) === String(data.venta_id)
            ) || ventaAbonar;

            if (!ventaLocal) {
                throw new Error("No se encontró la venta que se está abonando");
            }

            const pagoNuevo = {
                id: res.pago_id,
                metodo_pago_id: data.metodo_pago_id,
                metodo_pago_nombre: data.metodo_pago_nombre || "Sin método",
                monto: Number(res.monto_abono),
                estado: "aprobado",
                fecha: new Date().toISOString()
            };

            const ventaActualizada = {
                ...ventaLocal,
                monto_pagado: Number(res.monto_pagado),
                monto_pendiente: Number(res.monto_pendiente),
                saldo_pendiente: Number(res.monto_pendiente),
                estado: res.estado,
                sync_cursor: res.sync_cursor,
                pagos: [
                    ...(ventaLocal.pagos || []),
                    pagoNuevo
                ]
            };

            setVentas(prev =>
                prev.map(v =>
                    String(v.id) === String(ventaActualizada.id)
                        ? ventaActualizada
                        : v
                )
            );

            setVentaAbonar(null);

            onClienteActualizado?.(cliente.id, res.monto_abono);

            setToast?.({
                msg: "Abono registrado con éxito",
                type: "success",
                visible: true
            });

            return res;

        } catch (error) {
            console.error("ERROR REGISTRANDO ABONO:", error);

            setToast?.({
                msg: error.message || "No se pudo registrar el abono",
                type: "error",
                visible: true
            });

            throw error;
        }
    };


    if (!mostrar) return

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div ref={contenidoRef} className={`blur-contenedor ${tabActiva === "ventas" || tabActiva === "abonos" ? "modal-web-expandido" : ""
                }`}>
                <div className="blur-encabezado">
                    <div style={{ width: "100%" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                            <h2>{cliente?.nombre}</h2>
                            <div className="acciones-header">
                                {/* <button
                                    ref={botonMenuRef}
                                    className="boton-menu"
                                    onClick={() => setMenuAbierto(prev => !prev)}
                                    title="Acciones"
                                >
                                    <svg width={19} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M96 320C96 289.1 121.1 264 152 264C182.9 264 208 289.1 208 320C208 350.9 182.9 376 152 376C121.1 376 96 350.9 96 320zM264 320C264 289.1 289.1 264 320 264C350.9 264 376 289.1 376 320C376 350.9 350.9 376 320 376C289.1 376 264 350.9 264 320zM488 264C518.9 264 544 289.1 544 320C544 350.9 518.9 376 488 376C457.1 376 432 350.9 432 320C432 289.1 457.1 264 488 264z" /></svg>
                                </button> */}
                                <button className="boton-cerrar" onClick={() => {
                                    cerrarModal()
                                }} title="Cerrar">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                                        <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                                    </svg>
                                </button>

                                {menuAbierto && (
                                    <div ref={menuRef} className="menu-acciones">


                                        <button
                                            onClick={async () => {
                                                setMenuAbierto(false);

                                                const pendientes = await cargarVentasPendientes();

                                                setVentasPendientes(pendientes);
                                                setMostrarAbonoGlobal(true);
                                            }}
                                            style={{ opacity: !puedeAbonar ? 0.6 : 1 }}
                                            disabled={!puedeAbonar}
                                        >
                                            Abonar global
                                        </button>

                                    </div>
                                )}
                            </div>
                        </div>
                        <p style={{
                            padding: 0, margin: 0, color: "var(--muted)",
                            fontSize: ".8rem",
                        }}>
                            <em>Registrado el {
                                formatearFechaHora(
                                    cliente?.created_at
                                ) || "-"
                            }</em>
                        </p>
                    </div>
                </div>

                <div className="tabs">
                    <button
                        onClick={() => setTabActiva("general")}
                        className={tabActiva === "general" ? "activo" : ""}
                    >
                        General
                    </button>

                    <button
                        onClick={() => {

                            setTabActiva(
                                "estadistica"
                            );

                            /* cargarMovimientos(); */

                        }}

                        className={
                            tabActiva === "estadistica"
                                ? "activo"
                                : ""
                        }
                    >
                        Estadistica
                    </button>

                    {puedeAbonar && <button
                        onClick={() => {
                            setTabActiva("ventas");
                            cargarVentas();
                        }}
                        className={tabActiva === "ventas" ? "activo" : ""}
                    >
                        Ventas
                    </button>}

                    {puedeAbonar && <button
                        onClick={() => {
                            setTabActiva("abonos");
                        }}
                        className={tabActiva === "abonos" ? "activo" : ""}
                    >
                        Abonos
                    </button>}
                </div>

                <div className="contenido-scroll">
                    {tabActiva === "ventas" && puedeAbonar ? (
                        <section className="seccion-detalle" style={{padding: ".5rem .5rem 0 .5rem"}}>
                            <h3 className="titulo-seccion" style={{ marginBottom: ".5rem" }}>Ventas del cliente</h3>
                            {cargandoVentas ? <p>Cargando ventas...</p> : ventas.length === 0 ? <p>No hay ventas asociadas a este cliente.</p> : (
                                <div className="tabla-dashboard-wrap tabla-dashboard-wrap--movil-cards">
                                    <table className="tabla-dashboard tabla-dashboard--ventas tabla-dashboard--movil-cards" style={{ cursor: "pointer" }}>
                                        <thead>
                                            <tr>
                                                <th>Venta</th>
                                                <th>Fecha</th>
                                                <th>Total</th>
                                                <th>Abonado</th>
                                                <th>Balance</th>
                                                <th>Estado</th>
                                                <th></th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {cargandoVentas ? (
                                                <tr className="tabla-fila-estado">
                                                    <td colSpan="7" className="tabla-celda-vacia">
                                                        Cargando ventas...
                                                    </td>
                                                </tr>
                                            ) : ventas.length === 0 ? (
                                                <tr className="tabla-fila-estado">
                                                    <td colSpan="7" className="tabla-celda-vacia">
                                                        <div>
                                                            <strong>No hay ventas</strong>
                                                            <span>
                                                                Este cliente no tiene ventas registradas.
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : (
                                                ventas.map((venta) => {
                                                    const pendiente = Number(venta.monto_pendiente || 0);

                                                    const estado = venta.devolucion_total
                                                        ? "Devuelta"
                                                        : pendiente <= 0.01
                                                            ? "Pagada"
                                                            : "Pendiente";

                                                    return (
                                                        <tr
                                                            key={venta.id}
                                                            onClick={() => abrirVenta(venta)}
                                                            style={{
                                                                cursor: "pointer",
                                                                userSelect: "none"
                                                            }}
                                                        >
                                                            <td data-label="Venta">
                                                                #{formatearIdCorto(venta.id)}
                                                            </td>

                                                            <td data-label="Fecha">
                                                                {formatearFechaHora(venta.fecha)}
                                                            </td>

                                                            <td data-label="Total">
                                                                {formatoMoneda(Number(venta.total || 0))}
                                                            </td>

                                                            <td data-label="Abonado">
                                                                {formatoMoneda(Number(venta.monto_pagado || 0))}
                                                            </td>

                                                            <td data-label="Balance">
                                                                {formatoMoneda(pendiente)}
                                                            </td>

                                                            <td data-label="Estado">
                                                                <span className={`venta-estado ${venta.devolucion_total
                                                                    ? "estado-devuelta"
                                                                    : pendiente <= 0.01
                                                                        ? "estado-pagada"
                                                                        : "estado-pendiente"
                                                                    }`}>
                                                                    {estado}
                                                                </span>
                                                            </td>

                                                            <td data-label="">
                                                                {pendiente > 0.01 &&
                                                                    !venta.devolucion_total &&
                                                                    String(venta.estado || "").toLowerCase() !== "devuelta" &&
                                                                    (
                                                                        <button
                                                                            className="boton-general boton-abonar-tabla"
                                                                            type="button"
                                                                            style={{marginTop: 0}}
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                setVentaAbonar(venta);
                                                                            }}
                                                                        >
                                                                            Abonar
                                                                        </button>
                                                                    )
                                                                }
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ) : tabActiva === "estadistica" ? (
                        <div className="detalle-secciones">
                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion" style={{ marginBottom: "1rem" }}>Estadísticas del cliente</h3>
                                <div className="grid">
                                    <div className="card">
                                        <p className="label">Cantidad de compras</p>
                                        <p className="valor">{Number(cliente?.cantidad_compras || 0)}</p>
                                    </div>
                                    <div className="card">
                                        <p className="label">Total comprado</p>
                                        <p className="valor">{formatoMoneda(Number(cliente?.total_comprado || 0))}</p>
                                    </div>
                                    <div className="card">
                                        <p className="label">Ticket promedio</p>
                                        <p className="valor">{formatoMoneda(Number(cliente?.ticket_promedio || 0))}</p>
                                    </div>
                                    <div className="card">
                                        <p className="label">Última compra</p>
                                        <p className="valor">
                                            {cliente?.ultima_compra
                                                ? formatearFechaHora(cliente.ultima_compra)
                                                : "Sin compras"}
                                        </p>
                                    </div>
                                    <div className="card">
                                        <p className="label">Balance pendiente</p>
                                        <p className="valor">{formatoMoneda(Number(cliente?.balance || 0))}</p>
                                    </div>
                                </div>
                            </section>
                        </div>
                    ) : tabActiva === "abonos" ? (
                        <AbonosClienteContenido
                            mostrar={tabActiva === "abonos" && true}
                            cliente={cliente}
                            permisos={permisos}
                            empresaCache={empresaCache}
                            setToast={setToast}
                            puedeAbonar={puedeAbonar}
                            cajaActual={cajaActual}
                            impresoraSeleccionada={impresoraSeleccionada}
                        />
                    )


                        : <div className="detalle-secciones">

                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion" style={{ marginBottom: "1rem" }}>
                                    Información del cliente
                                </h3>

                                <div className="grid">

                                    <div className="card">
                                        <p className="label">ID</p>
                                        <p className="valor">
                                            {cliente?.codigo || "-"}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">RNC / Cédula</p>
                                        <p className="valor">
                                            {cliente?.documento || "-"}
                                        </p>
                                    </div>

                                    {empresaCache?.ncf === true && (
                                        <div className="card">
                                            <p className="label">Tipo de cliente</p>
                                            <p className="valor">
                                                {cliente?.cliente_fiscal
                                                    ? "Fiscal"
                                                    : "Consumidor final"}
                                            </p>
                                        </div>
                                    )}

                                    <div className="card">
                                        <p className="label">Estado</p>
                                        <p
                                            className="valor"
                                            style={{
                                                color: cliente?.activo
                                                    ? "#4ade80"
                                                    : "#f87171"
                                            }}
                                        >
                                            {cliente?.activo
                                                ? "Activo"
                                                : "Inactivo"}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Teléfono</p>
                                        <p className="valor">
                                            {cliente?.telefono || "-"}
                                        </p>
                                    </div>



                                    <div className="card">
                                        <p className="label">Balance</p>
                                        <p className="valor">
                                            {formatoMoneda(
                                                Number(cliente?.balance || 0)
                                            )}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Límite de crédito</p>
                                        <p className="valor">
                                            {formatoMoneda(
                                                Number(cliente?.limite_credito || 0)
                                            )}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Total comprado</p>
                                        <p className="valor">
                                            {formatoMoneda(cliente.total_comprado) || "$0.00"}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Última compra</p>
                                        <p className="valor">
                                            {cliente.ultima_compra
                                                ? tiempoRelativo(cliente.ultima_compra)
                                                : "Sin compras"}
                                        </p>
                                    </div>



                                </div>
                            </section>

                            <section className="seccion-detalle">
                                <div className="grid">
                                    <div className="card full">
                                        <p className="label">Correo eléctronico</p>
                                        <p className="valor">
                                            {cliente?.email || "-"}
                                        </p>
                                    </div>
                                    <div className="card full">
                                        <p className="label">Dirección</p>
                                        <p className="valor">
                                            {cliente?.direccion || "-"}
                                        </p>
                                    </div>
                                    <div className="card full">
                                        <p className="label">Ciudad</p>
                                        <p className="valor">
                                            {cliente?.ciudad || "-"}
                                        </p>
                                    </div>
                                    <div className="card full">
                                        <p className="label">Sector</p>
                                        <p className="valor">
                                            {cliente?.sector || "-"}
                                        </p>
                                    </div>
                                </div>
                            </section>

                        </div>}
                </div>
                {ventaAbonar && createPortal(
                    <VentaAbonarModal
                        mostrar={Boolean(ventaAbonar)}
                        venta={ventaAbonar}
                        permisos={permisos}
                        empresaCache={empresaCache}
                        setToast={setToast}
                        setMostrarAbonarVenta={setVentaAbonar}
                        onSubmit={confirmarAbonoVenta}
                        onClose={() => setMostrarAbonarVenta(false)}
                    />,
                    document.body
                )}

                {ventaAbierta && createPortal(
                    <VerVentaModal
                        mostrar={Boolean(ventaAbierta)}
                        venta={ventaAbierta}
                        setToast={setToast}
                        permisos={permisos}
                        setMostrarVerVenta={(mostrarVenta) => {
                            if (!mostrarVenta) {
                                setVentaAbierta(null);
                            }
                        }}
                        mostrarVerVenta={ventaAbierta}
                        obtenerEstado={obtenerEstado}
                        obtenerCliente={obtenerCliente}
                        obtenerMetodoPago={obtenerMetodoPago}
                        empresaCache={empresaCache}
                        setVentas={setVentasActualizadas}
                        cajaActual={cajaActual}
                    />,
                    document.body
                )}
            </div>
            {/*    

            <AbonoGlobalModal
                mostrar={mostrarAbonoGlobal}
                setMostrarAbonoGlobal={setMostrarAbonoGlobal}
                setToast={setToast}
                permisos={permisos}
                cliente={cliente}
                ventasPendientes={ventas.filter(
                    venta => Number(venta.monto_pendiente) > 0.01
                )}
                empresaCache={empresaCache}
                onSubmit={registrarAbonoGlobal}
            /> */}
        </div>,
        document.body
    )
}

export default VerClienteModal;
