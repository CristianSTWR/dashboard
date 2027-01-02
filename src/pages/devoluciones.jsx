import { useEffect, useMemo, useState } from "react";
import "../styles/ventas.css";
import { formatoMoneda, formatearFechaHora } from "../hooks/Helper";
import API, { apiFetch } from "../config/apiClient";

import {
    Search,
    MoreVertical,
    Trash2,
    Pencil,
    Eye,
    X
} from "lucide-react";

import {
    Receipt,
    DollarSign,
    Package
} from "lucide-react";

import TarjetaResumen from "../components/TarjetaResumen";

import Paginacion from "../components/Paginacion";

export default function Devoluciones({
    setToast,
    permisos,
    empresaCache,
    cajaActual
}) {
    const [devoluciones, setDevoluciones] = useState([]);
    const [total, setTotal] = useState(0);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("Todos");

    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    const [devolucionSeleccionada, setDevolucionSeleccionada] =
        useState(null);


    const [resumenDevoluciones, setResumenDevoluciones] = useState({
        total: 0,
        totalAnterior: 0,
        monto: 0,
        montoAnterior: 0,
        productos: 0,
        productosAnterior: 0
    });

    function cambiarFiltro(setter, value) {
        setter(value);
        setPagina(1);
    }

    const [mostrarVerDevolucion, setMostrarVerDevolucion] =
        useState(null);

const cargarDevoluciones = async (
    paginaActual = pagina,
    cantidad = porPagina
) => {
    try {
        setCargando(true);
        setError("");

        const params = new URLSearchParams({
            busqueda: busqueda || "",
            estado: filtroEstado || "Todos",
            pagina: String(paginaActual),
            por_pagina: String(cantidad)
        });

        const response = await apiFetch(
            `${API}/devoluciones?${params.toString()}`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        const resultado = await response.json();

        if (!response.ok || !resultado.ok) {
            throw new Error(
                resultado.detail ||
                resultado.message ||
                "No se pudieron cargar las devoluciones"
            );
        }

        setDevoluciones(
            Array.isArray(resultado.data)
                ? resultado.data
                : []
        );

        setTotal(Number(resultado.total) || 0);

        if (resultado.pagina) {
            setPagina(Number(resultado.pagina));
        }

    } catch (err) {
        console.error("ERROR CARGANDO DEVOLUCIONES:", err);

        setError(
            err?.message ||
            "No se pudieron cargar las devoluciones"
        );

        setDevoluciones([]);
        setTotal(0);

    } finally {
        setCargando(false);
    }
};

    useEffect(() => {
        cargarDevoluciones(
            pagina,
            porPagina
        );
    }, [
        pagina,
        porPagina,
        filtroEstado
    ]);

    useEffect(() => {
        const temporizador = setTimeout(() => {
            setPagina(1);

            cargarDevoluciones(
                1,
                porPagina
            );
        }, 350);

        return () =>
            clearTimeout(temporizador);
    }, [busqueda]);

    const totalPaginas = Math.max(
        1,
        Math.ceil(
            total / porPagina
        )
    );

    const obtenerCliente = (devolucion) => {
        return (
            devolucion.cliente_nombre ||
            devolucion.nombre_cliente ||
            devolucion.cliente ||
            "Consumidor Final"
        );
    };

    const obtenerEstado = (devolucion) => {
        return String(
            devolucion.estado ||
            "completada"
        ).toLowerCase();
    };

    const obtenerClaseEstado = (estado) => {
        switch (
        String(
            estado
        ).toLowerCase()
        ) {
            case "completada":
            case "completado":
                return "estado-pagada";

            case "pendiente":
                return "estado-pendiente";

            case "anulada":
            case "anulado":
            case "cancelada":
            case "cancelado":
                return "estado-anulada";

            default:
                return "estado-default";
        }
    };

    const paginaAnterior = () => {
        setPagina((actual) =>
            Math.max(
                1,
                actual - 1
            )
        );
    };

    const paginaSiguiente = () => {
        setPagina((actual) =>
            Math.min(
                totalPaginas,
                actual + 1
            )
        );
    };

    const cambiarPorPagina = (valor) => {
        const cantidad =
            Number(valor);

        setPorPagina(cantidad);
        setPagina(1);
    };

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltroEstado("Todos");
        setPagina(1);
    };

    const totalDevuelto =
        useMemo(() => {
            return devoluciones.reduce(
                (
                    acumulado,
                    devolucion
                ) =>
                    acumulado +
                    (
                        Number(
                            devolucion.total
                        ) || 0
                    ),
                0
            );
        }, [devoluciones]);

    const totalProductos =
        useMemo(() => {
            return devoluciones.reduce(
                (
                    acumulado,
                    devolucion
                ) =>
                    acumulado +
                    (
                        Number(
                            devolucion.cantidad_productos
                        ) || 0
                    ),
                0
            );
        }, [devoluciones]);

    const obtenerRangosResumen = (filtro) => {
    const ahora = new Date();

    let inicio;
    let fin;
    let inicioAnterior;
    let finAnterior;

    switch (filtro) {
        case "Hoy":
            inicio = new Date(ahora);
            inicio.setHours(0, 0, 0, 0);

            fin = new Date(ahora);
            fin.setHours(23, 59, 59, 999);

            inicioAnterior = new Date(inicio);
            inicioAnterior.setDate(inicioAnterior.getDate() - 1);

            finAnterior = new Date(inicioAnterior);
            finAnterior.setHours(23, 59, 59, 999);
            break;

        case "Esta semana":
            const dia = ahora.getDay();
            inicio = new Date(ahora);
            inicio.setDate(ahora.getDate() - (dia === 0 ? 6 : dia - 1));
            inicio.setHours(0, 0, 0, 0);

            fin = new Date(ahora);
            fin.setHours(23, 59, 59, 999);

            inicioAnterior = new Date(inicio);
            inicioAnterior.setDate(inicio.getDate() - 7);

            finAnterior = new Date(inicio);
            finAnterior.setMilliseconds(-1);
            break;

        case "Este año":
            inicio = new Date(ahora.getFullYear(), 0, 1);
            fin = new Date(ahora.getFullYear(), 11, 31, 23, 59, 59, 999);

            inicioAnterior = new Date(ahora.getFullYear() - 1, 0, 1);
            finAnterior = new Date(ahora.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
            break;

        case "Mes pasado":
            inicio = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1);
            fin = new Date(ahora.getFullYear(), ahora.getMonth(), 0, 23, 59, 59, 999);

            inicioAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 2, 1);
            finAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 0, 23, 59, 59, 999);
            break;

        case "Ayer":
            inicio = new Date(ahora);
            inicio.setDate(inicio.getDate() - 1);
            inicio.setHours(0, 0, 0, 0);

            fin = new Date(inicio);
            fin.setHours(23, 59, 59, 999);

            inicioAnterior = new Date(inicio);
            inicioAnterior.setDate(inicioAnterior.getDate() - 1);

            finAnterior = new Date(inicioAnterior);
            finAnterior.setHours(23, 59, 59, 999);
            break;

        default:
            inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
            fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59, 999);

            inicioAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1);
            finAnterior = new Date(ahora.getFullYear(), ahora.getMonth(), 0, 23, 59, 59, 999);
    }

    return { inicio, fin, inicioAnterior, finAnterior };
};

const cargarResumenDevoluciones = async () => {
    try {
        const params = new URLSearchParams({
            estado: filtroEstado,
            solo_resumen: "true"
        });

        const response = await apiFetch(
            `${API}/devoluciones?${params.toString()}`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        const resultado = await response.json();

        if (!response.ok || !resultado.ok) {
            throw new Error(
                resultado.detail || "Error cargando resumen"
            );
        }

        setResumenDevoluciones({
            total: Number(resultado.resumen.total) || 0,
            monto: Number(resultado.resumen.monto) || 0,
            productos: Number(resultado.resumen.productos) || 0
        });


    } catch (error) {
        console.error("ERROR RESUMEN DEVOLUCIONES:", error);
    }
};


useEffect(() => {
    cargarResumenDevoluciones();
}, [filtroEstado]);


    return (
        <div className="pagina-web">

            <h1
                
                className="pagina-titulo"
            >
                Devoluciones
            </h1>

            

            <div className="contenedor-herramientas" >

                 <div className="buscador-web" style={{ marginBottom: "1rem" }}>
                            <Search size={19} aria-hidden="true" />
                            <input
                                type="text"
                                placeholder="Buscar por ID"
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

            <div className="resumen-dashboard">

    <TarjetaResumen
        icon={Receipt}
        tone="ventas"
        title="Total devoluciones"
        value={resumenDevoluciones.total}
        trend={0}
        comparison="Total según filtro"
    />

    <TarjetaResumen
        icon={DollarSign}
        tone="facturado"
        title="Total devuelto"
        value={formatoMoneda(resumenDevoluciones.monto)}
        trend={0}
        comparison="Monto según filtro"
    />

    <TarjetaResumen
        icon={Package}
        tone="pagado"
        title="Productos devueltos"
        value={resumenDevoluciones.productos}
        trend={0}
        comparison="Cantidad según filtro"
    />

</div>

            <div className="filtros-web">

                <select
                    value={filtroEstado}
                    onChange={(e) => {
                        setFiltroEstado(
                            e.target.value
                        );
                        setPagina(1);
                    }}
                >
                    <option value="Todos">
                        Todos los estados
                    </option>

                    <option value="completada">
                        Completadas
                    </option>

                    <option value="pendiente">
                        Pendientes
                    </option>

                    <option value="anulada">
                        Anuladas
                    </option>
                </select>

                {(busqueda ||
                    filtroEstado !== "Todos") && (
                        <button
                            type="button"
                            
                                className="filtros-limpiar"
                            onClick={
                                limpiarFiltros
                            }
                        >
                            Limpiar
                        </button>
                    )}

            </div>

            </div>

              

            <div className="ventas-resumen">

                <p>
                    Total filtrado: {total}
                </p>

            

            </div>

            <div className="tabla-dashboard-wrap tabla-dashboard-wrap--movil-cards">

                <table className="tabla-dashboard tabla-dashboard--ventas tabla-dashboard--movil-cards" style={{ cursor: "pointer" }}>
    <thead>
        <tr>
            <th>ID devolución</th>
            <th>Venta</th>
            <th>Cliente</th>
            <th>Productos</th>
            <th>Total</th>
            <th>Fecha</th>
            <th>Estado</th>
        </tr>
    </thead>

    <tbody>
        {cargando ? (
            <tr className="tabla-fila-estado">
                <td colSpan="7" className="tabla-celda-vacia">
                    Cargando devoluciones...
                </td>
            </tr>
        ) : devoluciones.length === 0 ? (
            <tr className="tabla-fila-estado">
                <td colSpan="7" className="tabla-celda-vacia">
                    <div>
                        <strong>No hay devoluciones</strong>
                        <span>No se encontraron devoluciones para mostrar.</span>
                    </div>
                </td>
            </tr>
        ) : (
            devoluciones.map((devolucion) => {
                const estado = obtenerEstado(devolucion);

                return (
                    <tr
                        key={devolucion.id}
                        onClick={() => setMostrarVerDevolucion(devolucion)}
                        className="tr-historial-caja"
                    >
                        <td data-label="ID devolución">
                            {String(devolucion.id).slice(-6)}
                        </td>

                        <td data-label="Venta">
                            {devolucion.venta_id
                                ? String(devolucion.venta_id).slice(-6)
                                : "—"}
                        </td>

                        <td data-label="Cliente" style={{ fontWeight: "bold" }}>
                            <div className="venta-cliente">
                                {obtenerCliente(devolucion)}
                            </div>
                        </td>

                        <td data-label="Productos">
                            {Number(devolucion.cantidad_productos) || 0}
                        </td>

                        <td data-label="Total">
                            ${formatoMoneda(devolucion.total)}
                        </td>

                        <td data-label="Fecha">
                            {formatearFechaHora(devolucion.fecha)}
                        </td>

                        <td data-label="Estado">
                            <span
                                className={`venta-estado ${obtenerClaseEstado(estado)}`}
                            >
                                {estado.charAt(0).toUpperCase() + estado.slice(1)}
                            </span>
                        </td>
                    </tr>
                );
            })
        )}
    </tbody>
</table>

            </div>

            <Paginacion
                            pagina={pagina}
                            setPagina={setPagina}
                            porPagina={porPagina}
                            setPorPagina={setPorPagina}
                            total={total}
                        />

            {/* {devolucionSeleccionada && (

                <div
                    className="ventas-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            setDevolucionSeleccionada(
                                null
                            );
                        }
                    }}
                >

                    <div className="ventas-modal">

                        <div className="ventas-modal-header">

                            <div>
                                <span>
                                    Devolución
                                </span>

                                <h2>
                                    #
                                    {
                                        devolucionSeleccionada.id
                                    }
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setDevolucionSeleccionada(
                                        null
                                    )
                                }
                            >
                                ×
                            </button>

                        </div>

                        <div className="ventas-modal-contenido">

                            <div className="venta-detalle-item">
                                <span>
                                    Venta original
                                </span>

                                <strong>
                                    {devolucionSeleccionada.venta_id
                                        ? String(
                                            devolucionSeleccionada.venta_id
                                        )
                                        : "—"}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Cliente
                                </span>

                                <strong>
                                    {obtenerCliente(
                                        devolucionSeleccionada
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Total devuelto
                                </span>

                                <strong>
                                    ${
                                        formatoMoneda(
                                            devolucionSeleccionada.total
                                        )
                                    }
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Estado
                                </span>

                                <strong>
                                    {obtenerEstado(
                                        devolucionSeleccionada
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Fecha
                                </span>

                                <strong>
                                    {formatearFecha(
                                        devolucionSeleccionada.fecha
                                    )}
                                </strong>
                            </div>

                            {devolucionSeleccionada.motivo && (
                                <div className="venta-detalle-item">
                                    <span>
                                        Motivo
                                    </span>

                                    <strong>
                                        {devolucionSeleccionada.motivo}
                                    </strong>
                                </div>
                            )}

                        </div>

                        <div className="ventas-modal-footer">

                            <button
                                type="button"
                                onClick={() =>
                                    setDevolucionSeleccionada(
                                        null
                                    )
                                }
                            >
                                Cerrar
                            </button>

                        </div>

                    </div>



                </div>

            )} */}

            {/* <VerDevolucionModal
                mostrar={!!mostrarVerDevolucion}
                devolucion={mostrarVerDevolucion}
                setMostrarDevolucion={() =>
                    setMostrarVerDevolucion(null)
                }
            /> */}

        </div>
    );
}