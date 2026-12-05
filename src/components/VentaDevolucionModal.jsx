import { useEffect, useMemo, useState, useRef } from "react";
import { MoreVertical, X } from "lucide-react";
import { createPortal } from "react-dom";
import { formatoMoneda, formatearStock } from "../hooks/Helper";
import Tooltip from "../components/Tooltip"
import useEsPWA from "../hooks/useEsPWA";
import useModalDismiss from "../hooks/useModalDismiss";
import "../styles/ventas.css";
import API, { apiFetch } from "../config/apiClient";

export default function VentaDevolucionModal({
    mostrar,
    venta,
    setToast,
    permisos,
    mostrarDevolucionVenta,
    setMostrarDevolucionVenta,
    setMostrarVerVenta,
    empresaCache,
    onSubmit,
    cajaActual,
    onClose
}) {
    const [productos, setProductos] = useState([]);
    const [motivo, setMotivo] = useState("");
    const [procesando, setProcesando] = useState(false);
    const [cargandoVistaPrevia, setCargandoVistaPrevia] = useState(false);
    const [errorVistaPrevia, setErrorVistaPrevia] = useState("");

    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(mostrar, onClose, contenidoRef);

    const esPWA = useEsPWA();

    useEffect(() => {
        let cancelado = false;

        if (!mostrar || !venta?.id) {
            setProductos([]);
            setCargandoVistaPrevia(false);
            setErrorVistaPrevia("");
            setMotivo("");
            setProcesando(false);

            return () => {
                cancelado = true;
            };
        }

        setProductos([]);
        setCargandoVistaPrevia(true);
        setErrorVistaPrevia("");
        setMotivo("");
        setProcesando(false);

        const previsualizarDevolucion = async () => {
            try {
                const response = await apiFetch(
                    `${API}/ventas/${venta.id}/previsualizar-devolucion`,
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    const mensaje = Array.isArray(data.detail)
                        ? data.detail.map(error => error.msg).join(", ")
                        : data.detail || "No se pudo reconstruir el importe de esta venta";

                    throw new Error(mensaje);
                }

                if (!data.ok || !Array.isArray(data.productos)) {
                    throw new Error("La respuesta del servidor no contiene los productos");
                }

                if (!cancelado) {
                    setProductos(
                        data.productos.map(producto => ({
                            ...producto,
                            cantidad_devolver: ""
                        }))
                    );
                }

            } catch (error) {
                console.error(
                    "ERROR CARGANDO VISTA PREVIA DE DEVOLUCIÓN:",
                    error
                );

                if (!cancelado) {
                    setErrorVistaPrevia(
                        error.message || "No se pudo cargar la vista previa"
                    );
                }

            } finally {
                if (!cancelado) {
                    setCargandoVistaPrevia(false);
                }
            }
        };

        previsualizarDevolucion();

        return () => {
            cancelado = true;
        };

    }, [mostrar, venta?.id]);

    const cambiarCantidad = (id, valor) => {
        setProductos(prev =>
            prev.map(producto => {
                if (producto.id !== id) {
                    return producto;
                }

                if (valor === "") {
                    return {
                        ...producto,
                        cantidad_devolver: ""
                    };
                }

                valor = valor.replace(/^0+(?=\d)/, "");

                if (valor === "") {
                    return {
                        ...producto,
                        cantidad_devolver: ""
                    };
                }

                const cantidadVendida =
                    Number(producto.cantidad || 0);

                const cantidadDevuelta =
                    Number(producto.cantidad_devuelta || 0);

                const cantidadDisponible =
                    Math.max(
                        cantidadVendida -
                        cantidadDevuelta,
                        0
                    );

                let cantidad =
                    Number(valor);

                if (Number.isNaN(cantidad)) {
                    return {
                        ...producto,
                        cantidad_devolver: ""
                    };
                }

                cantidad = Math.min(
                    cantidad,
                    cantidadDisponible
                );

                if (cantidad <= 0) {
                    return {
                        ...producto,
                        cantidad_devolver: ""
                    };
                }

                return {
                    ...producto,
                    cantidad_devolver: String(cantidad)
                };
            })
        );
    };

    const calcularDetalleDevolucion = producto => {
        const cantidadVendida =
            Number(producto.cantidad || 0);

        const cantidadDevolver =
            Number(producto.cantidad_devolver || 0);

        const cantidadDevuelta =
            Number(producto.cantidad_devuelta || 0);

        const cantidadDisponible =
            Math.max(cantidadVendida - cantidadDevuelta, 0);

        const subtotalOriginal = redondear(
            producto.base_imponible ??
            producto.subtotal_reembolsable
        );

        const itbisOriginal = redondear(
            producto.itbis_reembolsable ??
            producto.itbis_neto ??
            producto.itbis
        );

        const totalOriginal = redondear(
            producto.total_reembolsable ??
            subtotalOriginal + itbisOriginal
        );
        const subtotalYaDevuelto =
            redondear(producto.subtotal_devuelto);
        const itbisYaDevuelto =
            redondear(producto.itbis_devuelto);
        const totalYaDevuelto =
            redondear(producto.total_devuelto);

        if (
            subtotalYaDevuelto > subtotalOriginal + 0.001 ||
            itbisYaDevuelto > itbisOriginal + 0.001 ||
            totalYaDevuelto > totalOriginal + 0.001
        ) {
            return {
                subtotal: 0,
                itbis: 0,
                total: 0,
                error:
                    "Las devoluciones anteriores exceden el importe reembolsable de esta línea"
            };
        }

        const agotaLinea =
            Math.abs(cantidadDevolver - cantidadDisponible) < 0.000001;
        const proporcional = importe =>
            redondear(importe * cantidadDevolver / cantidadVendida);
        const subtotal = agotaLinea
            ? redondear(subtotalOriginal - subtotalYaDevuelto)
            : Math.min(
                proporcional(subtotalOriginal),
                redondear(subtotalOriginal - subtotalYaDevuelto)
            );
        const itbis = agotaLinea
            ? redondear(itbisOriginal - itbisYaDevuelto)
            : Math.min(
                proporcional(itbisOriginal),
                redondear(itbisOriginal - itbisYaDevuelto)
            );
        const total = redondear(subtotal + itbis);

        return {
            subtotal,
            itbis,
            total,
            error: ""
        };
    };

    const redondear = valor =>
        Math.round((Number(valor) || 0) * 100) / 100;

    const resumenDevolucion = useMemo(() => {
        return productos.reduce(
            (acumulado, producto) => {
                const detalle =
                    calcularDetalleDevolucion(producto);

                acumulado.subtotal += detalle.subtotal;
                acumulado.itbis += detalle.itbis;
                acumulado.total += detalle.total;

                return acumulado;
            },
            {
                subtotal: 0,
                itbis: 0,
                total: 0
            }
        );
    }, [productos]);

    const errorEnLineaSeleccionada = productos.find(producto =>
        Number(producto.cantidad_devolver || 0) > 0 &&
        calcularDetalleDevolucion(producto).error
    );

    const productosSeleccionados = useMemo(() => {
        return productos
            .filter(
                producto =>
                    Number(
                        producto.cantidad_devolver || 0
                    ) > 0
            )
            .map(producto => ({
                venta_detalle_id: producto.id,
                producto_id: producto.producto_id,
                cantidad: Number(
                    producto.cantidad_devolver
                )
            }));
    }, [productos]);

    const cerrar = () => {
        if (procesando) {
            return;
        }

        setMostrarDevolucionVenta(false);
    };

    const enviarDevolucion = async () => {
        if (procesando) {
            return;
        }

        if (cargandoVistaPrevia || errorVistaPrevia) {
            return;
        }

        if (!venta?.id) {
            setToast?.({
                msg: "No se encontró la venta",
                type: "error",
                visible: true
            });

            return;
        }

        if (
            productosSeleccionados.length === 0
        ) {
            setToast?.({
                msg: "Selecciona al menos un producto para devolver",
                type: "error",
                visible: true
            });

            return;
        }

        if (
            resumenDevolucion.total <= 0
        ) {
            setToast?.({
                msg: "El total de la devolución debe ser mayor que cero",
                type: "error",
                visible: true
            });

            return;
        }

        if (
            typeof onSubmit !== "function"
        ) {
            setToast?.({
                msg: "No se configuró la función para procesar la devolución",
                type: "error",
                visible: true
            });

            return;
        }

        try {
            setProcesando(true);

            const data = {
                venta_id: venta.id,
                items: productosSeleccionados,
                motivo: String(
                    motivo || ""
                ).trim()
            };

            const resultado =
                await onSubmit(data);

            if (
                resultado &&
                resultado.ok === false
            ) {
                throw new Error(
                    resultado.message ||
                    "No se pudo procesar la devolución"
                );
            }

            setToast?.({
                msg: "Devolución procesada correctamente",
                type: "success",
                visible: true
            });

            setMostrarDevolucionVenta(false);

        } catch (error) {
            console.error(
                "Error procesando devolución:",
                error
            );

            setToast?.({
                msg:
                    error?.message ||
                    "Error procesando la devolución",
                type: "error",
                visible: true
            });

        } finally {
            setProcesando(false);
        }
    };

    if (!mostrar) return null;

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div
                className="blur-contenedor"
                ref={contenidoRef}
                style={{
                    maxWidth: "950px"
                }}
            >
                <div className="blur-encabezado">
                    <div>
                        <h2 style={{ margin: 0 }}>
                            Devolución de venta #
                            {venta?.numero_factura ||
                                String(
                                    venta?.id
                                ).slice(-6)}
                        </h2>

                        <p
                            style={{
                                padding: 0,
                                margin: 0,

                                color: "var(--muted)",
                                fontSize: ".8rem",
                            }}
                        >
                            Selecciona los productos y cantidades que deseas devolver
                        </p>
                    </div>

                    <button
                        className="boton-cerrar"
                        onClick={cerrarModal}
                        title="Cerrar"
                        disabled={procesando}
                    >
                        <X size={26} color="var(--muted)" />
                    </button>
                </div>

                <div className="contenido-scroll">
                    <div className="cuerpo devolucion-cuerpo" style={{ padding: "0.5rem 1rem" }}>
                        <div
                            style={{
                                border: "2px solid var(--muted2)",
                                borderRadius: "var(--radius)",
                                padding: "10px"
                            }}
                        >
                            <h3
                                className="titulo-seccion"
                                style={{
                                    marginTop: 0,
                                    marginBottom: ".5rem"
                                }}
                            >
                                Productos
                            </h3>

                            <div className="tabla-dashboard-wrap">
                                <table className="ver-venta-tabla">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Producto</th>
                                            <th>Vendido</th>
                                            <th>Precio original</th>
                                            <th>Descuento asignado</th>
                                            <th>Devolver</th>
                                            <th>Subtotal neto a devolver</th>
                                            <th>ITBIS a devolver</th>
                                            <th>Total a devolver</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {cargandoVistaPrevia && (
                                            <tr>
                                                <td colSpan={9} style={{ textAlign: "center", padding: "1rem" }}>
                                                    Calculando importes originales de la venta...
                                                </td>
                                            </tr>
                                        )}

                                        {errorVistaPrevia && (
                                            <tr>
                                                <td colSpan={9} role="alert" style={{ color: "var(--danger, #b42318)", padding: "1rem" }}>
                                                    {errorVistaPrevia}
                                                </td>
                                            </tr>
                                        )}

                                        {productos.map(
                                            (
                                                producto,
                                                index
                                            ) => {
                                                const detalleDevolucion =
                                                    calcularDetalleDevolucion(producto);
                                                const promociones =
                                                    Array.isArray(producto.descuentos_promocionales)
                                                        ? producto.descuentos_promocionales
                                                            .map(descuento => descuento?.nombre)
                                                            .filter(Boolean)
                                                        : [];

                                                return (
                                                    <tr
                                                        key={
                                                            producto.id ||
                                                            index
                                                        }
                                                    >
                                                        <td>
                                                            {index + 1}
                                                        </td>

                                                        <td>
                                                            {producto.producto_nombre ||
                                                                "Producto"}
                                                        </td>

                                                        <td>
                                                            <div style={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                                gap: "6px"
                                                            }}>
                                                                <span>
                                                                    {formatearStock(producto.cantidad, producto.permitir_decimal, producto.es_balanza)}
                                                                </span>

                                                                <Tooltip
                                                                    text={`${formatearStock(producto.cantidad_devuelta, producto.permitir_decimal, producto.es_balanza)} devuelta(s)`}
                                                                >
                                                                    {Number(producto.cantidad_devuelta || 0) > 0 && (
                                                                        <span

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
                                                                </Tooltip>
                                                            </div>
                                                        </td>

                                                        <td>
                                                            {formatoMoneda(
                                                                Number(
                                                                    producto.precio_unitario ||
                                                                    0
                                                                )
                                                            )}
                                                        </td>

                                                        <td>
                                                            <div>
                                                                <small style={{ display: "block" }}>
                                                                    Individual/promoción:{" "}
                                                                    {producto.descuento_individual_reconstruible
                                                                        ? formatoMoneda(producto.descuento_monto)
                                                                        : "No reconstruible"}
                                                                </small>
                                                                <small style={{ display: "block" }}>
                                                                    General asignado:{" "}
                                                                    {formatoMoneda(producto.descuento_global_asignado)}
                                                                </small>
                                                                {promociones.length > 0 && (
                                                                    <small style={{ display: "block" }}>
                                                                        Promoción: {promociones.join(", ")}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </td>

                                                        <td>
                                                            <input
                                                                type="number"
                                                                inputMode="decimal"
                                                                className="numero-cantidad-devolver"
                                                                min="0"
                                                                max={Math.max(
                                                                    Number(producto.cantidad || 0) -
                                                                    Number(producto.cantidad_devuelta || 0),
                                                                    0
                                                                )}
                                                                step="any"
                                                                value={
                                                                    producto.cantidad_devolver
                                                                }
                                                                onChange={e =>
                                                                    cambiarCantidad(
                                                                        producto.id,
                                                                        e.target.value
                                                                    )
                                                                }
                                                                disabled={
                                                                    procesando ||
                                                                    cargandoVistaPrevia ||
                                                                    Boolean(errorVistaPrevia)
                                                                }

                                                            />
                                                        </td>

                                                        <td>
                                                            {formatoMoneda(
                                                                detalleDevolucion.subtotal
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatoMoneda(
                                                                detalleDevolucion.itbis
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatoMoneda(
                                                                detalleDevolucion.total
                                                            )}
                                                            {detalleDevolucion.error && Number(producto.cantidad_devolver || 0) > 0 && (
                                                                <small role="alert" style={{ display: "block", color: "var(--danger, #b42318)" }}>
                                                                    {detalleDevolucion.error}
                                                                </small>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            }
                                        )}

                                        {!cargandoVistaPrevia &&
                                            !errorVistaPrevia &&
                                            productos.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={9}
                                                        style={{
                                                            textAlign:
                                                                "center",
                                                            padding:
                                                                "1rem",
                                                            color:
                                                                "gray"
                                                        }}
                                                    >
                                                        No hay productos para devolver
                                                    </td>
                                                </tr>
                                            )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div
                            style={{
                                marginTop: "1rem",
                                border: "2px solid var(--muted2)",
                                borderRadius: "var(--radius)",
                                padding: "10px"
                            }}
                        >
                            <h3
                                className="titulo-seccion"
                                style={{
                                    marginTop: 0,
                                    marginBottom: ".5rem"
                                }}
                            >
                                Motivo de devolución
                            </h3>

                            <textarea
                                value={motivo}
                                onChange={e => setMotivo(e.target.value)}
                                className="input-field-two"
                                placeholder="Indica el motivo de la devolución"
                                rows={3}
                                disabled={procesando}
                                style={{
                                    width: "100%",
                                    maxHeight: "150px",
                                    overflowY: "auto",
                                    resize: "none"
                                }}
                            />
                        </div>

                        {errorEnLineaSeleccionada && (
                            <div
                                role="alert"
                                style={{
                                    marginTop: ".75rem",
                                    color: "var(--danger, #b42318)"
                                }}
                            >
                                {errorEnLineaSeleccionada.producto_nombre || "Producto"}:{" "}
                                {calcularDetalleDevolucion(errorEnLineaSeleccionada).error}
                            </div>
                        )}


                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: "30px",
                        marginTop: "1rem",
                        backgroundColor: "var(--muted2)",
                        textAlign: "center",
                        paddingTop: ".5rem",
                        paddingBottom: ".5rem",
                        marginLeft: "1rem",
                        marginRight: "1rem",
                        borderRadius: "var(--radius)"
                    }}
                >
                    <div style={{
                        borderRight: "2px solid var(--muted2)",
                        paddingRight: "30px"
                    }}>
                        <span
                            style={{
                                color: "gray",
                                fontSize: "14px"
                            }}
                        >
                            Subtotal a devolver
                        </span>

                        <strong
                            style={{
                                display: "block",
                                fontSize: "1.3rem"
                            }}
                        >
                            {formatoMoneda(
                                resumenDevolucion.subtotal
                            )}
                        </strong>
                    </div>

                    <div style={{
                        borderRight: "2px solid var(--muted2)",
                        paddingRight: "30px"
                    }}>
                        <span
                            style={{
                                color: "gray",
                                fontSize: "14px"
                            }}
                        >
                            ITBIS a devolver
                        </span>

                        <strong
                            style={{
                                display: "block",
                                fontSize: "1.3rem"
                            }}
                        >
                            {formatoMoneda(
                                resumenDevolucion.itbis
                            )}
                        </strong>
                    </div>

                    <div>
                        <span
                            style={{
                                color: "gray",
                                fontSize: "14px"
                            }}
                        >
                            Total a devolver
                        </span>

                        <strong
                            style={{
                                display: "block",
                                fontSize: "1.3rem"
                            }}
                        >
                            {formatoMoneda(
                                resumenDevolucion.total
                            )}
                        </strong>
                    </div>


                </div>

                <div className="acciones-form" style={{ width: "100%", padding: "0 1rem", textAlign: "right", marginTop: "1rem", display: "flex", justifyContent: "flex-end" }}>
                    <button
                        className="boton-general"
                        style={{
                            width: "auto", margin: 0, opacity: resumenDevolucion.total > 0 ? 1 : 0.5,
                        }}
                        onClick={
                            enviarDevolucion
                        }
                        disabled={
                            procesando ||
                            cargandoVistaPrevia ||
                            Boolean(errorVistaPrevia) ||
                            Boolean(errorEnLineaSeleccionada) ||
                            resumenDevolucion.total <=
                            0
                        }

                    >
                        {procesando
                            ? "Procesando..."
                            : "Procesar devolución"}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}