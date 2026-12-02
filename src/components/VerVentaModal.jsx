import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { formatoMoneda, formatearFechaHora, formatearSoloFecha, formatearStock } from "../hooks/Helper"; 
import useBloqueoModal from "../hooks/useBloqueoModal";
import useEsPWA from "../hooks/useEsPWA";
import "../styles/ver-venta-modal.css";
/* import Tooltip from "../components/Tooltip"
import VentaAbonarModal from "../components/VentaAbonarModal";
import VentaDevolucionModal from "../components/VentaDevolucionModal";
import VentaAnularModal from "../components/VentaAnularModal"; */
export default function VerVentaModal({
    mostrar,
    venta,
    setToast,
    /* permisos = [], */
    setMostrarVerVenta,
    mostrarVerVenta,
    obtenerCliente,
    obtenerMetodoPago,
    empresaCache,
    impresoraSeleccionada,
    setVentas,
    cajaActual
}) {


    const [tabActiva, setTabActiva] = useState("general");
    const [ventaLocal, setVentaLocal] = useState(venta);
    const [facturaElectronica, setFacturaElectronica] = useState(null);
    const [cargandoFacturaElectronica, setCargandoFacturaElectronica] = useState(false);
    const [emitiendoFacturaElectronica, setEmitiendoFacturaElectronica] = useState(false);
    const [imprimiendoFactura, setImprimiendoFactura] = useState(false);
    const [mostrarRespuestaCompleta, setMostrarRespuestaCompleta] = useState(false);
    const [mostrarXml, setMostrarXml] = useState(null);
    const esPWA = useEsPWA();

    useBloqueoModal(mostrar);

    useEffect(() => {
        setVentaLocal(venta);
        const fechaVenta = venta?.fecha
            ? new Date(venta.fecha)
            : null;

        const fechaValida =
            fechaVenta && !Number.isNaN(fechaVenta.getTime());

        console.log("FECHA VENTA:", {
            recibida: venta?.fecha,
            tipo: typeof venta?.fecha,
            ISO: fechaValida
                ? fechaVenta.toISOString()
                : "FECHA INVÁLIDA",
            dominicana: fechaValida
                ? formatearFechaHora(fechaVenta)
                : "FECHA INVÁLIDA"
        });
    }, [venta]);

    useEffect(() => {
        let activo = true;
        async function cargarFacturaElectronica() {
            if (!mostrar || !venta?.id || !window.facturacionElectronica?.getByVenta) return;
            setCargandoFacturaElectronica(true);
            const res = await window.facturacionElectronica.getByVenta(venta.id);
            if (activo && res?.ok) setFacturaElectronica(res.factura_electronica || null);
            if (activo) setCargandoFacturaElectronica(false);
        }
        cargarFacturaElectronica();
        return () => { activo = false; };
    }, [mostrar, venta?.id]);

    const emitirFacturaElectronica = async () => {
        if (!venta?.id || emitiendoFacturaElectronica) return;
        if (!window.confirm("¿Emitir factura electrónica? Esta acción generará y enviará el e-CF correspondiente a esta venta.")) return;
        setEmitiendoFacturaElectronica(true);
        try {
            const res = await window.facturacionElectronica.emitir(venta.id);
            if (res?.factura_electronica) setFacturaElectronica(res.factura_electronica);
            setToast({ msg: res?.ok ? "Facturación electrónica procesada" : (res?.message || "No se pudo emitir el e-CF"), type: res?.ok ? "success" : "error", visible: true });
            setTimeout(() => {
                setToast((t) => ({ ...t, visible: false }));
            }, 4000);
        } catch (error) {
            setToast({ msg: error?.message || "No se pudo emitir el e-CF", type: "error", visible: true });
        } finally {
            setEmitiendoFacturaElectronica(false);
        }
    };

    const imprimirFactura = async () => {
        if (imprimiendoFactura) return;
        if (!impresoraSeleccionada?.impresora_sistema) {
            setToast({ msg: "No hay una impresora configurada.", type: "error", visible: true });
            return;
        }
        if (typeof window.impresion?.imprimirFactura !== "function") {
            setToast({ msg: "El servicio de impresión no está disponible.", type: "error", visible: true });
            return;
        }

        const mostrarItbis = empresaCache?.ncf === true;
        const fechaVenta = ventaLocal?.fecha ? new Date(ventaLocal.fecha) : new Date();
        const pagos = Array.isArray(ventaLocal?.pagos) ? ventaLocal.pagos : [];
        const factura = {
            empresa: empresaCache?.nombre || "FACTUPLUS",
            rnc: empresaCache?.rnc || "",
            direccion: empresaCache?.direccion || "",
            telefono: empresaCache?.telefono || "",
            numeroFactura: String(ventaLocal?.id || venta?.id || "").slice(-6),
            ncf: facturaElectronica?.encf || ventaLocal?.encf || ventaLocal?.ncf || "",
            mostrarItbis,
            fecha: Number.isNaN(fechaVenta.getTime()) ? "" : fechaVenta.toLocaleDateString(),
            hora: Number.isNaN(fechaVenta.getTime()) ? "" : fechaVenta.toLocaleTimeString(),
            cliente: obtenerCliente(ventaLocal || venta),
            atendidoPor: ventaLocal?.atendido_por_nombre || "Desconocido",
            items: productosVenta.map((producto) => ({
                nombre: producto.producto_nombre || producto.nombre || "Producto",
                cantidad: producto.cantidad,
                cantidadFormateada: formatearStock(
                    producto.cantidad,
                    producto.permitir_decimal,
                    producto.es_balanza
                ),
                precio: producto.precio_unitario,
                itbis: producto.itbis_neto ?? producto.itbis ?? 0,
                total: producto.total ?? producto.subtotal ?? Number(producto.precio_unitario || 0) * Number(producto.cantidad || 0),
                unidad: producto.unidad_nombre || producto.unidad || ""
            })),
            subtotal: subtotalProductos,
            itbis: mostrarItbis ? itbis : 0,
            descuento: descuentoTotalAplicado,
            total: totalVenta,
            metodoPago: pagos.map((pago) => pago.metodo_pago_nombre).filter(Boolean).join(", ") || obtenerMetodoPago(ventaLocal || venta),
            recibido: montoPagado,
            cambio: Number(ventaLocal?.cambio || 0)
        };

        setImprimiendoFactura(true);
        try {
            const resultado = await window.impresion.imprimirFactura({
                impresora: impresoraSeleccionada.impresora_sistema,
                tipoPapel: impresoraSeleccionada.tipo_papel || "80mm",
                copias: impresoraSeleccionada.copias || 1,
                mostrarCodigoBarras:
                    impresoraSeleccionada.imprimir_codigo_barras === true ||
                    Number(impresoraSeleccionada.imprimir_codigo_barras) === 1,
                factura
            });
            if (resultado?.ok === false) {
                throw new Error(resultado.message || "No se pudo imprimir la factura.");
            }
            setToast({ msg: "Factura enviada a la impresora.", type: "success", visible: true });
            setTimeout(() => {
                setToast((t) => ({ ...t, visible: false }));
            }, 4000);
        } catch (error) {
            console.error("Error imprimiendo factura desde el detalle de venta:", error);
            setToast({ msg: error?.message || "No se pudo imprimir la factura.", type: "error", visible: true });
        } finally {
            setImprimiendoFactura(false);
        }
    };

    const estadoEcfColor = (estado) => {
        const value = String(estado || "").toUpperCase();
        if (value === "ACEPTADO") return "#22C55E";
        if (value === "RECHAZADO" || value === "ERROR") return "var(--error)";
        return "#F59E0B";
    };

    useEffect(() => {
        setMenuAbierto(false)
        setTabActiva("general")

    }, [
        mostrar, venta
    ]);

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



    const obtenerTextoEstado = (estado) => {
        switch (String(estado).toLowerCase()) {
            case "pagada":
            case "pagado":
                return "Pagada";

            case "completada":
            case "completado":
                return "Completada";

            case "pendiente":
                return "Pendiente";

            case "anulada":
            case "anulado":
                return "Anulada";

            case "cancelada":
            case "cancelado":
                return "Cancelada";

            default:
                return "Devuelta";
        }
    };

    const productosVenta = Array.isArray(ventaLocal?.productos)
        ? ventaLocal.productos
        : Array.isArray(venta?.productos)
            ? venta.productos
            : [];

    const pagosVenta = Array.isArray(ventaLocal?.pagos)
        ? ventaLocal.pagos
        : Array.isArray(venta?.pagos)
            ? venta.pagos
            : [];

    const subtotalCalculadoProductos = productosVenta.reduce(
        (total, producto) =>
            total +
            Number(producto.cantidad || 0) *
            Number(producto.precio_unitario || 0),
        0
    );
    const totalVenta = Number(ventaLocal?.total || 0);
    const montoPagado = Number(ventaLocal?.monto_pagado || 0);
    const montoPendiente = Number(ventaLocal?.monto_pendiente || 0);
    /* const puedeAbonar = permisos.includes("ventas.abonar.pago"); */
    const subtotalProductos = Number(ventaLocal?.subtotal ?? subtotalCalculadoProductos);
    // These header fields are persisted by ventas:crear and copied verbatim
    // through sync.  Do not infer a new tax rate or add its reduction again.
    const itbis = Number(ventaLocal?.itbis || 0);
    const descuentoTotalAplicado = Number(ventaLocal?.descuento_monto || 0);
    const [mostrarAbonarVenta, setMostrarAbonarVenta] = useState(false)

    async function confirmarAbonarVenta(data) {
        try {
            const res = await window.ventas.abonar({
                venta_id: data.venta.id,
                monto: data.monto,
                metodo_pago_id: data.metodo_pago
            });

            if (!res?.ok) {
                setToast({
                    msg: res.message || "No se pudo registrar el abono",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({ ...t, visible: false }));
                }, 4000);

                return;
            }

            const montoAbono = Number(data.monto || 0);

            const montoPagadoNuevo =
                Number(ventaLocal?.monto_pagado || 0) + montoAbono;

            const montoPendienteNuevo = Math.max(
                0,
                Number(ventaLocal?.monto_pendiente || 0) - montoAbono
            );

            const ventaActualizada = {
                ...ventaLocal,
                monto_pagado: montoPagadoNuevo,
                monto_pendiente: montoPendienteNuevo,
                saldo_pendiente: montoPendienteNuevo,
                estado: montoPendienteNuevo === 0
                    ? "pagada"
                    : "pendiente",
                pagos: [
                    ...(Array.isArray(ventaLocal?.pagos)
                        ? ventaLocal.pagos
                        : []),
                    {
                        id: `abono-${Date.now()}`,
                        metodo_pago_id: data.metodo_pago,
                        metodo_pago_nombre: data.metodo_pago_nombre,
                        monto: montoAbono
                    }
                ]
            };

            setVentaLocal(ventaActualizada);

            setVentas(prev =>
                prev.map(v =>
                    v.id === ventaActualizada.id
                        ? ventaActualizada
                        : v
                )
            );

            setToast({
                msg: "Abono registrado correctamente",
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

            setMostrarAbonarVenta(false);

        } catch (error) {
            console.error("Error registrando abono:", error);

            setToast({
                msg: error?.message || "No se pudo registrar el abono",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);
        }
    }

    /* Anular venta */

    const [mostrarAnularVenta, setMostrarAnularVenta] = useState(false)

    const [mostrarDevolucionVenta, setMostrarDevolucionVenta] = useState(false)


    async function confirmarAnularVenta(data) {
        try {
            const res = await window.ventas.anular({
                venta_id: data.venta_id,
                motivo: data.motivo
            });

            if (!res?.ok) {
                setToast({
                    msg: res.message || "No se pudo anular la venta",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({ ...t, visible: false }));
                }, 4000);

                return;
            }

            const ventaActualizada = {
                ...ventaLocal,
                estado: "anulada",
                motivo_anulacion: data.motivo || "",
                monto_pagado: 0,
                monto_pendiente: 0,
                saldo_pendiente: 0,
                cambio: 0
            };

            setVentaLocal(ventaActualizada);

            setVentas(prev =>
                prev.map(v =>
                    v.id === ventaActualizada.id
                        ? ventaActualizada
                        : v
                )
            );

            setToast({
                msg: "Venta anulada correctamente",
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);

            setMostrarAnularVenta(false);

        } catch (error) {
            console.error("Error anulando venta:", error);

            setToast({
                msg: error?.message || "No se pudo anular la venta",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({ ...t, visible: false }));
            }, 4000);
        }
    }

    async function confirmarDevolucionVenta(data) {
        try {
            const res = await window.ventas.devolver({
                venta_id: data.venta_id,
                items: data.items,
                motivo: data.motivo,
                caja: cajaActual?.caja_config_id
            });

            if (!res?.ok) {
                setToast({
                    msg:
                        res?.message ||
                        "No se pudo procesar la devolución",
                    type: "error",
                    visible: true
                });

                setTimeout(() => {
                    setToast(t => ({
                        ...t,
                        visible: false
                    }));
                }, 4000);

                return false;
            }

            const itemsDevueltos =
                Array.isArray(data.items)
                    ? data.items
                    : [];

            const productosActualizados =
                Array.isArray(ventaLocal?.productos)
                    ? ventaLocal.productos.map(producto => {
                        const itemDevuelto =
                            itemsDevueltos.find(
                                item =>
                                    item.venta_detalle_id ===
                                    producto.id
                            );

                        if (!itemDevuelto) {
                            return producto;
                        }

                        return {
                            ...producto,
                            cantidad_devuelta:
                                Number(
                                    producto.cantidad_devuelta || 0
                                ) +
                                Number(
                                    itemDevuelto.cantidad || 0
                                )
                        };
                    })
                    : [];

            const montoPendienteActual =
                Number(
                    ventaLocal?.monto_pendiente || 0
                );

            const montoAplicadoSaldo =
                Number(
                    res?.monto_aplicado_saldo || 0
                );

            const montoPendienteNuevo =
                Math.max(
                    0,
                    montoPendienteActual -
                    montoAplicadoSaldo
                );

            const estadoNuevo =
                montoPendienteNuevo === 0
                    ? "pagada"
                    : "pendiente";

            const ventaActualizada = {
                ...ventaLocal,

                productos:
                    productosActualizados,

                cantidad_devoluciones:
                    Number(
                        ventaLocal?.cantidad_devoluciones || 0
                    ) + 1,

                monto_pendiente:
                    montoPendienteNuevo,

                saldo_pendiente:
                    montoPendienteNuevo,

                estado:
                    ventaLocal?.estado === "anulada"
                        ? "anulada"
                        : estadoNuevo
            };

            setVentaLocal(ventaActualizada);

            setVentas(prev =>
                prev.map(v =>
                    v.id === ventaActualizada.id
                        ? ventaActualizada
                        : v
                )
            );

            setToast({
                msg:
                    "Devolución procesada correctamente",
                type: "success",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({
                    ...t,
                    visible: false
                }));
            }, 4000);

            setMostrarDevolucionVenta(false);

            return true;

        } catch (error) {
            console.error(
                "Error procesando devolución:",
                error
            );

            setToast({
                msg:
                    error?.message ||
                    "No se pudo procesar la devolución",
                type: "error",
                visible: true
            });

            setTimeout(() => {
                setToast(t => ({
                    ...t,
                    visible: false
                }));
            }, 4000);

            return false;
        }
    }

    const puedeDevolver = Array.isArray(ventaLocal?.productos)
        && ventaLocal.productos.some(producto =>
            Number(producto.cantidad || 0) >
            Number(producto.cantidad_devuelta || 0)
        );
    const estadoVenta = ventaLocal?.estado ?? venta?.estado;



    if (!mostrar /* || !permisos.includes("ventas.ver") */) return null


    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor ver-venta-modal" style={{ maxWidth: "1000px", width: "100%" }}>
                <div className="blur-encabezado">

                    <div style={{ width: "100%" }}>
                        <div className="ver-venta-header-row" style={{ display: "flex", alignItems: "center", margin: 0, justifyContent: "space-between", width: "100%" }}>
                            <div className="ver-venta-header-title" style={{ display: "flex", alignItems: "center", margin: 0, gap: 5 }}>
                                <h2 style={{ fontSize: "1.1rem", margin: 0, padding: 0, color: "var(--card)" }}>Venta #{String(venta.id).slice(-6)}</h2>
                                <p style={{ margin: 0, padding: 0, color: "gray" }}>•</p>
                                <p style={
                                    {
                                        padding: 0,
                                        margin: 0,

                                        color: "white",
                                        fontSize: ".8rem",
                                        display: "inline-block",
                                        borderRadius: "5px",
                                        padding: ".1rem .5rem",
                                        background:
                                            estadoVenta === "pagada"
                                                ? "green"
                                                : estadoVenta === "pendiente"
                                                    ? "orange"
                                                    : "rgb(250,75,75)"
                                    }
                                }>
                                    {obtenerTextoEstado(estadoVenta)}
                                </p>




                            </div>
                            {/* <div className="acciones-header">
                                <button
                                    ref={botonMenuRef}
                                    className="boton-menu"
                                    onClick={() => setMenuAbierto(prev => !prev)}
                                    title="Acciones"
                                >
                                    <svg width={19} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M96 320C96 289.1 121.1 264 152 264C182.9 264 208 289.1 208 320C208 350.9 182.9 376 152 376C121.1 376 96 350.9 96 320zM264 320C264 289.1 289.1 264 320 264C350.9 264 376 289.1 376 320C376 350.9 350.9 376 320 376C289.1 376 264 350.9 264 320zM488 264C518.9 264 544 289.1 544 320C544 350.9 518.9 376 488 376C457.1 376 432 350.9 432 320C432 289.1 457.1 264 488 264z" /></svg>
                                </button>
                                <button className="boton-cerrar" onClick={() => {
                                    if (mostrarVerVenta) {
                                        setMostrarVerVenta(false);
                                        return;
                                    }
                                }} title="Cerrar">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                                        <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                                    </svg>
                                </button>

                                {menuAbierto && (
                                    <div ref={menuRef} className="menu-acciones">

                                        <button
                                            onClick={() => {
                                                setMenuAbierto(false);
                                                void imprimirFactura();
                                            }}
                                            style={{
                                                opacity: impresoraSeleccionada?.activa === 0 || imprimiendoFactura ? 0.6 : 1, borderTopLeftRadius: 6,
                                                borderTopRightRadius: 6
                                            }}

                                            disabled={impresoraSeleccionada?.activa === 0 || imprimiendoFactura}
                                        >
                                            {imprimiendoFactura ? "Imprimiendo..." : "Imprimir factura"}
                                        </button>

                                        <button
                                            onClick={() => {
                                                setMenuAbierto(false);
                                                setTabActiva("facturacion-electronica");
                                            }}
                                            style={{ opacity: !empresaCache?.facturas_electronicas ? 0.6 : 1 }}
                                            disabled={!empresaCache?.facturas_electronicas}
                                        >
                                            Facturación electrónica
                                        </button>

                                        {puedeAbonar && <button
                                            onClick={() => {
                                                setMenuAbierto(false);
                                                setMostrarAbonarVenta(venta)

                                            }}

                                            style={{ opacity: montoPendiente == 0 ? 0.6 : 1 }}

                                            disabled={montoPendiente == 0}
                                        >
                                            Abonar pago
                                        </button>}


                                        <button
                                            onClick={() => {
                                                setMenuAbierto(false);
                                                setMostrarDevolucionVenta(ventaLocal);
                                            }}

                                            style={{
                                                opacity: !puedeDevolver ? 0.6 : 1
                                            }}

                                            disabled={!puedeDevolver}
                                        >
                                            Devolución
                                        </button>


                                        <button
                                            className="danger"
                                            onClick={() => {
                                                setMenuAbierto(false);
                                                setMostrarAnularVenta(ventaLocal);
                                            }}
                                            style={{
                                                borderBottomLeftRadius: 6,
                                                borderBottomRightRadius: 6,
                                                opacity: ventaLocal?.estado === "anulada" ? 0.6 : 1
                                            }}
                                            disabled={ventaLocal?.estado === "anulada"}
                                        >
                                            Anular venta
                                        </button>

                                    </div>
                                )}
                            </div> */}

                            <button
                                type="button"
                                className="ver-venta-modal-cerrar"
                                onClick={() => setMostrarVerVenta(false)}
                                aria-label="Cerrar detalle de venta"
                                title="Cerrar"
                            >
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    width="20"
                                    height="20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                >
                                    <path d="m18 6-12 12M6 6l12 12" />
                                </svg>
                            </button>

                        </div>
                        <em
                            className="ver-venta-fecha"
                            style={{
                                padding: 0,
                                margin: 0,

                                color: "var(--muted)",
                                fontSize: ".8rem",
                            }}
                        >
                            {formatearFechaHora(venta.created_at)}
                        </em>


                    </div>

                </div>


                <div className="tabs" style={{ margin: 0, marginTop: "1rem" }}>
                    <button
                        onClick={() => setTabActiva("general")}
                        className={tabActiva === "general" ? "activo" : ""}
                    >
                        General
                    </button>

                    {(empresaCache?.facturas_electronicas || facturaElectronica) && (


                        <button
                            onClick={() => {

                                setTabActiva("facturacion-electronica");

                            }}

                            className={
                                tabActiva === "facturacion-electronica"
                                    ? "activo"
                                    : ""
                            }
                        >
                            Facturación electrónica
                        </button>

                    )

                    }

                </div>

                {ventaLocal?.motivo_anulacion?.trim() && (
                    <div className="motivo-anulacion">
                        <strong style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width={19} fill="currentColor" viewBox="0 0 640 640"><path d="M320 576C178.6 576 64 461.4 64 320C64 178.6 178.6 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576zM320 384C302.3 384 288 398.3 288 416C288 433.7 302.3 448 320 448C337.7 448 352 433.7 352 416C352 398.3 337.7 384 320 384zM320 192C301.8 192 287.3 207.5 288.6 225.7L296 329.7C296.9 342.3 307.4 352 319.9 352C332.5 352 342.9 342.3 343.8 329.7L351.2 225.7C352.5 207.5 338.1 192 319.8 192z" /></svg>
                            Motivo de anulación:
                        </strong>{" "}
                        <span>{ventaLocal.motivo_anulacion}</span>
                    </div>
                )}

                {Number(ventaLocal?.cantidad_devoluciones || 0) > 0 && (
                    <div className="numero-devoluciones">
                        <strong style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "5px"
                        }}>

                            <svg width={19} fill="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M320 128C263.2 128 212.1 152.7 176.9 192L224 192C241.7 192 256 206.3 256 224C256 241.7 241.7 256 224 256L96 256C78.3 256 64 241.7 64 224L64 96C64 78.3 78.3 64 96 64C113.7 64 128 78.3 128 96L128 150.7C174.9 97.6 243.5 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576C233 576 156.1 532.6 109.9 466.3C99.8 451.8 103.3 431.9 117.8 421.7C132.3 411.5 152.2 415.1 162.4 429.6C197.2 479.4 254.8 511.9 320 511.9C426 511.9 512 425.9 512 319.9C512 213.9 426 128 320 128z" /></svg>

                            Devoluciones:
                        </strong>{" "}

                        <span>
                            {Number(ventaLocal?.cantidad_devoluciones || 0)}
                        </span>
                    </div>
                )}


                {venta?.observacion?.trim() && (
                    <div className="observacion-ventas">
                        <strong style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width={19} fill="currentColor" viewBox="0 0 640 640"><path d="M320 576C178.6 576 64 461.4 64 320C64 178.6 178.6 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576zM320 384C302.3 384 288 398.3 288 416C288 433.7 302.3 448 320 448C337.7 448 352 433.7 352 416C352 398.3 337.7 384 320 384zM320 192C301.8 192 287.3 207.5 288.6 225.7L296 329.7C296.9 342.3 307.4 352 319.9 352C332.5 352 342.9 342.3 343.8 329.7L351.2 225.7C352.5 207.5 338.1 192 319.8 192z" /></svg>
                            Observación:
                        </strong>{" "}
                        <span>{venta.observacion}</span>
                    </div>
                )}

                <div className="contenido-scroll">
                    <div className="tab-content">

                        {tabActiva === "general" ? (
                            <div>

                                <div className="venta-contenedor-arriba" style={{ padding: "0.5rem 1rem" }}>


                                    <section style={{ border: "2px solid var(--muted2)", height: "100%", padding: "10px", borderRadius: "var(--radius)" }}>

                                        <h3 style={{ marginTop: "0", fontSize: "1rem" }} className="titulo-seccion">Información de venta</h3>

                                        <div className="grid" style={{ marginTop: ".8rem" }}>

                                            <div className="card">
                                                <p className="label">Cliente</p>
                                                <p className="valor">
                                                    {obtenerCliente(venta)}
                                                </p>
                                            </div>


                                            <div className="card">
                                                <p className="label">Tipo de pago</p>
                                                <p className="valor">
                                                    {obtenerMetodoPago(venta)}
                                                </p>
                                            </div>


                                            <div className="card">
                                                <p className="label">Atendido por</p>
                                                <p className="valor">
                                                    {ventaLocal?.atendido_por_nombre || "N/A"}
                                                </p>
                                            </div>

                                            <div className="card">
                                                <p className="label">Estado</p>
                                                <p className="valor" style={{

                                                    color:
                                                        ventaLocal?.estado === "pagada"
                                                            ? "green"
                                                            : ventaLocal?.estado === "pendiente"
                                                                ? "orange"
                                                                : "rgb(250,75,75)"
                                                }}>
                                                    {obtenerTextoEstado(ventaLocal?.estado)}
                                                </p>
                                            </div>


                                            <div className="card">
                                                <p className="label">Caja</p>
                                                <p className="valor">
                                                    {ventaLocal?.caja_nombre || "N/A"}
                                                </p>
                                            </div>

                                        </div>
                                    </section>

                                    <section
                                        style={{
                                            border: "2px solid var(--muted2)",
                                            height: "100%",
                                            padding: "10px",
                                            borderRadius: "var(--radius)"
                                        }}
                                    >
                                        <h3
                                            style={{
                                                marginTop: "0",
                                                fontSize: "1rem"
                                            }}
                                            className="titulo-seccion"
                                        >
                                            Resumen de pago
                                        </h3>

                                        <div
                                            className="detalles-pago-ver-venta"
                                            style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems: "left",
                                                gap: 8,
                                                marginTop: 10
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    Subtotal
                                                </p>

                                                <p style={{ margin: 0 }}>
                                                    {formatoMoneda(subtotalProductos)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    ITBIS
                                                </p>

                                                <p style={{ margin: 0 }}>
                                                    {formatoMoneda(itbis)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    Descuento total aplicado
                                                </p>

                                                <p style={{ margin: 0 }}>
                                                    - {formatoMoneda(descuentoTotalAplicado)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0,
                                                    backgroundColor: "var(--muted2)",
                                                    padding: ".5rem .5rem"
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "var(--card)",
                                                        fontSize: "1.2rem",
                                                        margin: 0,
                                                        fontWeight: "bold"
                                                    }}
                                                >
                                                    Total
                                                </p>

                                                <p
                                                    style={{
                                                        color: "var(--card)",
                                                        margin: 0,
                                                        fontWeight: "bold",
                                                        fontSize: "1.2rem"
                                                    }}
                                                >
                                                    {formatoMoneda(totalVenta)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    Monto pagado
                                                </p>

                                                <p
                                                    style={{
                                                        margin: 0,
                                                        color: "#22C55E",
                                                        fontWeight: "bold"
                                                    }}
                                                >
                                                    {formatoMoneda(montoPagado)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    Monto pendiente
                                                </p>

                                                <p
                                                    style={{
                                                        margin: 0,
                                                        color: "var(--error)",
                                                        fontWeight: "bold"
                                                    }}
                                                >
                                                    {formatoMoneda(montoPendiente)}
                                                </p>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    margin: 0
                                                }}
                                            >
                                                <p
                                                    style={{
                                                        color: "gray",
                                                        fontSize: "0.86rem",
                                                        margin: 0
                                                    }}
                                                >
                                                    Cambio
                                                </p>

                                                <p style={{ margin: 0 }}>
                                                    {formatoMoneda(
                                                        venta.cambio
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </section>


                                </div>

                                <div className="venta-contenedor-abajo" style={{ padding: "0.5rem 1rem" }}>

                                    <section style={{ border: "2px solid var(--muted2)", height: "100%", padding: "10px", borderRadius: "var(--radius)" }}>
                                        <h3 className="titulo-seccion" style={{ marginTop: "0", fontSize: "1rem" }}>
                                            Productos ({productosVenta.length})
                                        </h3>
                                        <div className="tabla-dashboard-wrap" style={{ marginTop: 15 }}>
                                            <table className="ver-venta-tabla ver-venta-tabla-productos">
                                                <thead>
                                                    <tr>
                                                        <th>#</th>
                                                        <th>Producto</th>
                                                        <th>Cantidad</th>
                                                        <th>Precio</th>
                                                        <th>Subtotal</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {productosVenta.length > 0 ? (
                                                        productosVenta.map((producto, index) => (
                                                            <tr key={producto.id || index}>
                                                                <td data-label="#">{index + 1}</td>

                                                                <td data-label="Producto">
                                                                    {producto.producto_nombre || "Producto"}
                                                                </td>

                                                                <td data-label="Cantidad">
                                                                    <div style={{
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        gap: "6px"
                                                                    }}>
                                                                        <span>
                                                                            {formatearStock(producto.cantidad, producto.permitir_decimal, producto.es_balanza)}
                                                                        </span>

                                                                        {Number(producto.cantidad_devuelta || 0) > 0 && (
                                                                            <span
                                                                                title={`${formatearStock(producto.cantidad_devuelta, producto.permitir_decimal, producto.es_balanza)} devuelta(s)`}
                                                                                style={{
                                                                                    display: "inline-flex",
                                                                                    alignItems: "center",
                                                                                    justifyContent: "center",
                                                                                    gap: "2px",
                                                                                    width: "28px",
                                                                                    height: "22px",
                                                                                    borderRadius: "var(--radius)",
                                                                                    backgroundColor: "orange",
                                                                                    color: "#fff",
                                                                                    fontSize: "12px",
                                                                                    fontWeight: "600",
                                                                                    cursor: "default",
                                                                                    userSelect: "none"
                                                                                }}
                                                                            >
                                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" width={13} viewBox="0 0 640 640"><path d="M320 128C263.2 128 212.1 152.7 176.9 192L224 192C241.7 192 256 206.3 256 224C256 241.7 241.7 256 224 256L96 256C78.3 256 64 241.7 64 224L64 96C64 78.3 78.3 64 96 64C113.7 64 128 78.3 128 96L128 150.7C174.9 97.6 243.5 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576C233 576 156.1 532.6 109.9 466.3C99.8 451.8 103.3 431.9 117.8 421.7C132.3 411.5 152.2 415.1 162.4 429.6C197.2 479.4 254.8 511.9 320 511.9C426 511.9 512 425.9 512 319.9C512 213.9 426 128 320 128z" /></svg>
                                                                                {formatearStock(producto.cantidad_devuelta, producto.permitir_decimal, producto.es_balanza)}
                                                                            </span>
                                                                        )}


                                                                    </div>
                                                                </td>
                                                                <td data-label="Precio">
                                                                    {formatoMoneda(
                                                                        Number(producto.precio_unitario || 0)
                                                                    )}
                                                                </td>

                                                                <td data-label="Subtotal">
                                                                    {formatoMoneda(
                                                                        Number(producto.subtotal || 0)
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr className="ver-venta-fila-vacia">
                                                            <td
                                                                colSpan={5}
                                                                style={{
                                                                    textAlign: "center",
                                                                    color: "gray",
                                                                    padding: "1rem"
                                                                }}
                                                            >
                                                                No hay productos registrados
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>


                                            </table>
                                        </div>

                                    </section>

                                    <section
                                        style={{
                                            border: "2px solid var(--muted2)",
                                            height: "100%",
                                            padding: "10px",
                                            borderRadius: "var(--radius)"
                                        }}
                                    >
                                        <h3 className="titulo-seccion" style={{ marginTop: "0", fontSize: "1rem" }}>
                                            Métodos de pago ({pagosVenta.length})
                                        </h3>

                                        <div
                                            className="tabla-dashboard-wrap"
                                            style={{ marginTop: 15 }}
                                        >
                                            <table className="ver-venta-tabla ver-venta-tabla-pagos">
                                                <thead>
                                                    <tr>
                                                        <th>Método</th>
                                                        <th>Monto</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {Array.isArray(ventaLocal?.pagos) &&
                                                        ventaLocal.pagos.length > 0 ? (
                                                        ventaLocal.pagos.map((pago, index) => (
                                                            <tr key={pago.id || index}>
                                                                <td data-label="Método">
                                                                    <span
                                                                        title={`${ventaLocal?.estado || "Sin estado"} · ${formatearSoloFecha(pago?.fecha)}`}
                                                                    >
                                                                        {pago.metodo_pago_nombre || "Sin método"}
                                                                        <small className="ver-venta-pago-fecha">
                                                                            {formatearSoloFecha(pago?.fecha)}
                                                                        </small>
                                                                    </span>
                                                                </td>

                                                                <td data-label="Monto">
                                                                    {formatoMoneda(Number(pago.monto || 0))}
                                                                </td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr className="ver-venta-fila-vacia">
                                                            <td
                                                                colSpan={2}
                                                                style={{
                                                                    textAlign: "center",
                                                                    color: "gray",
                                                                    padding: "1rem"
                                                                }}
                                                            >
                                                                No hay pagos registrados
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                </div>



                            </div>

                        ) : null}

                        {tabActiva === "facturacion-electronica" && (
                            <section style={{ border: "2px solid var(--muted2)", padding: "1rem", borderRadius: "var(--radius)", margin: "0 .5rem" }}>
                                <h3 className="titulo-seccion" style={{ marginTop: 0 }}>Facturación Electrónica</h3>
                                {cargandoFacturaElectronica ? (
                                    <p style={{ color: "var(--muted)" }}>Consultando facturación electrónica…</p>
                                ) : !facturaElectronica ? (
                                    <div>
                                        <p style={{ color: "var(--muted)" }}>Esta venta aún no tiene una factura electrónica emitida.</p>
                                        <button onClick={emitirFacturaElectronica} disabled={emitiendoFacturaElectronica}>
                                            {emitiendoFacturaElectronica ? "Generando documento, firmando y procesando respuesta…" : "Emitir factura electrónica"}
                                        </button>
                                    </div>
                                ) : (
                                    <div style={{ display: "grid", gap: ".8rem" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: ".5rem", color: estadoEcfColor(facturaElectronica.estado), fontWeight: "bold" }}>
                                            <span>●</span> {facturaElectronica.estado || "PENDIENTE"}
                                        </div>
                                        <div className="grid">
                                            <div className="card"><p className="label">Tipo de e-CF</p><p className="valor">{facturaElectronica.tipo_ecf}</p></div>
                                            <div className="card"><p className="label">e-NCF</p><p className="valor">{facturaElectronica.encf}</p></div>
                                            <div className="card"><p className="label">Track ID</p><p className="valor">{facturaElectronica.track_id || "—"}</p></div>
                                            <div className="card"><p className="label">Fecha de emisión</p><p className="valor">{facturaElectronica.fecha_emision ? formatearFechaHora(facturaElectronica.fecha_emision) : "—"}</p></div>
                                        </div>
                                        <div className="card"><p className="label">Respuesta DGII</p><p className="valor">{facturaElectronica.mensaje_respuesta || "Sin respuesta todavía"}</p></div>
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}>
                                            {facturaElectronica.respuesta_dgii && <button onClick={() => setMostrarRespuestaCompleta((v) => !v)}>Ver respuesta completa</button>}
                                            {facturaElectronica.xml_generado && <button onClick={() => setMostrarXml("generado")}>Ver XML</button>}
                                            {facturaElectronica.xml_firmado && <button onClick={() => setMostrarXml("firmado")}>Ver XML firmado</button>}
                                        </div>
                                        {mostrarRespuestaCompleta && (
                                            <pre style={{ margin: 0, maxHeight: 260, overflow: "auto", whiteSpace: "pre-wrap", background: "var(--muted2)", padding: ".75rem", borderRadius: 6 }}>
                                                {(() => { try { return JSON.stringify(JSON.parse(facturaElectronica.respuesta_dgii), null, 2); } catch (_) { return facturaElectronica.respuesta_dgii; } })()}
                                            </pre>
                                        )}
                                        {mostrarXml && (
                                            <pre style={{ margin: 0, maxHeight: 360, overflow: "auto", whiteSpace: "pre-wrap", background: "var(--muted2)", padding: ".75rem", borderRadius: 6 }}>
                                                {mostrarXml === "firmado" ? facturaElectronica.xml_firmado : facturaElectronica.xml_generado}
                                            </pre>
                                        )}
                                    </div>
                                )}
                            </section>
                        )}

                    </div>
                </div>






            </div >

            {/* <VentaAbonarModal
                mostrar={mostrarAbonarVenta}
                setToast={setToast}
                permisos={permisos}
                venta={mostrarAbonarVenta}
                mostrarAbonarVenta={mostrarAbonarVenta}
                setMostrarAbonarVenta={setMostrarAbonarVenta}
                setMostrarVerVenta={setMostrarVerVenta}
                empresaCache={empresaCache}
                onSubmit={confirmarAbonarVenta}
            />

            <VentaAnularModal
                mostrar={mostrarAnularVenta}
                setToast={setToast}
                permisos={permisos}
                venta={mostrarAnularVenta}
                mostrarAnularVenta={mostrarAnularVenta}
                setMostrarAnularVenta={setMostrarAnularVenta}
                setMostrarVerVenta={setMostrarVerVenta}
                empresaCache={empresaCache}
                onSubmit={confirmarAnularVenta}
            />

            <VentaDevolucionModal
                mostrar={mostrarDevolucionVenta}
                setToast={setToast}
                permisos={permisos}
                venta={mostrarDevolucionVenta}
                mostrarDevolucionVenta={mostrarDevolucionVenta}
                setMostrarDevolucionVenta={setMostrarDevolucionVenta}
                setMostrarVerVenta={setMostrarVerVenta}
                empresaCache={empresaCache}
                onSubmit={confirmarDevolucionVenta}
                cajaActual={cajaActual}
            /> */}


        </div >,
        document.body
    );

}
