import { useEffect, useState, useMemo } from "react";
import "../styles/cajas-config.css";
import { formatoMoneda, formatearFechaHora, formatearIdCorto } from "../hooks/Helper";
import Tooltip from "../components/Tooltip";
import Paginacion from "./Paginacion";
import { createPortal } from "react-dom";
import VerVentaModal from "./VerVentaModal";
import API, { apiFetch } from "../config/apiClient";

export default function AbonosClienteContenido({
    mostrar,
    cliente,
    puedeAbonar,
    permisos,
    empresaCache,
    setToast,
    cajaActual,
    impresoraSeleccionada
}) {

    const [cargandoAbonos, setCargandoAbonos] = useState(false)
    const [abonos, setAbonos] = useState([])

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

    const cargarAbonos = async () => {
        if (!cliente?.id || !puedeAbonar) return;

        setCargandoAbonos(true);

        try {
            const response = await apiFetch(
                `${API}/clientes/${cliente.id}/abonos`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                const mensaje = Array.isArray(data.detail)
                    ? data.detail.map(error => error.msg).join(", ")
                    : data.detail || "No se pudieron cargar los abonos";

                throw new Error(mensaje);
            }

            if (!data.ok || !Array.isArray(data.abonos)) {
                throw new Error("La respuesta del servidor no contiene los abonos");
            }

            setAbonos(data.abonos);

        } catch (error) {
            console.error("ERROR CARGANDO ABONOS DEL CLIENTE:", error);

            setAbonos([]);

            setToast?.({
                msg: error.message || "No se pudieron cargar los abonos",
                type: "error",
                visible: true
            });

        } finally {
            setCargandoAbonos(false);
        }
    };

    const [ventaAbierta, setVentaAbierta] = useState(null);
    const [ventasActualizadas, setVentasActualizadas] = useState([]);
    const [cargandoVentaId, setCargandoVentaId] = useState(null);

    const abrirVenta = async (venta) => {
        if (!venta?.id || !permisos.includes("ventas.ver")) return;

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


    useEffect(() => {
        cargarAbonos()
    }, [mostrar]);

    return (
        <div className="detalle-secciones">

            <h3 className="titulo-seccion">Abonos del cliente</h3>

            <div className="tabla-dashboard-wrap tabla-dashboard-wrap--movil-cards" style={{ overflowX: "hidden" }}>
                <table className="tabla-dashboard tabla-dashboard--ventas tabla-dashboard--movil-cards">
                    <thead><tr><th>ID</th><th>Fecha</th><th>Monto</th><th>Observación</th><th>Estado</th><th>Realizado por</th></tr></thead>
                    <tbody>
                        {abonos.map(abono => (
                            <tr key={abono.id}>
                                <td data-label="ID">#{formatearIdCorto(abono.id)}</td>

                                <td data-label="Fecha">{formatearFechaHora(abono.fecha)}</td>

                                <td data-label="Monto">
                                    {formatoMoneda(Number(abono.monto_total || 0))}
                                </td>

                                <td data-label="Observación">
                                    {abono.venta_id && permisos.includes("ventas.ver") ? (
                                        <>
                                            Abono de venta{" "}
                                            <button
                                                type="button"
                                                onClick={() => abrirVenta(abono)}
                                                disabled={cargandoVentaId !== null}
                                                title="Abrir venta"
                                                style={{
                                                    padding: 0,
                                                    border: 0,
                                                    background: "none",
                                                    color: "var(--card)",
                                                    font: "inherit",
                                                    cursor: "pointer",
                                                    textDecoration: "underline"
                                                }}
                                            >
                                                {cargandoVentaId === abono.venta_id
                                                    ? "Abriendo..."
                                                    : `#${formatearIdCorto(abono.venta_id)}`}
                                            </button>
                                        </>
                                    ) : abono.venta_id ? (
                                        `Abono de venta #${formatearIdCorto(abono.venta_id)}`
                                    ) : (
                                        abono.observacion || "Sin observación"
                                    )}
                                </td>

                                <td data-label="Estado" style={{ color: abono.estado === "completado" && "green" }}>
                                    {abono.estado === "completado"
                                        ? "Completado"
                                        : abono.estado}
                                </td>

                                <td data-label="Realizado por">
                                    {abono.usuario_id
                                        ? abono.usuario_nombre
                                        : "—"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {ventaAbierta &&
                createPortal(
                    <VerVentaModal
                        mostrar={Boolean(ventaAbierta)}
                        venta={ventaAbierta}
                        setToast={setToast}
                        permisos={permisos}
                        setMostrarVerVenta={(mostrarVenta) => {
                            if (!mostrarVenta) setVentaAbierta(null);
                        }}
                        mostrarVerVenta={ventaAbierta}
                        obtenerEstado={obtenerEstado}
                        obtenerCliente={obtenerCliente}
                        obtenerMetodoPago={obtenerMetodoPago}
                        empresaCache={empresaCache}
                        impresoraSeleccionada={impresoraSeleccionada}
                        setVentas={setVentasActualizadas}
                        cajaActual={cajaActual}
                    />,
                    document.body
                )}
        </div>
    )

}