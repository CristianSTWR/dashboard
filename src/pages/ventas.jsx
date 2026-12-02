import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Clock,
    DollarSign,
    Minus,
    Receipt,
    Search,
    TrendingDown,
    TrendingUp,
    Wallet,
    X
} from "lucide-react";
import "../styles/ventas.css";
import "../styles/pagina.css";
import { formatearFechaHora, formatoMoneda } from "../hooks/Helper";
/* import VerVentaModal from "../components/VerVentaModal"; */
import Paginacion from "../components/Paginacion";
import useEmpresaWebSocket from "../hooks/useEmpresaWebSocket";
import { useEmpresaCompartida } from "../components/EmpresaContext";

import API, { apiFetch } from "../config/apiClient";

function IconoTendencia({ value }) {
    const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;
    return <Icon aria-hidden="true" size={15} strokeWidth={2.5} />;
}

function TarjetaResumen({
    icon: Icon,
    tone,
    title,
    value,
    trend,
    comparison,
    invertedTrend = false
}) {
    const trendPositive = invertedTrend ? trend < 0 : trend > 0;
    const trendClass =
        trend === 0 ? "neutral" : trendPositive ? "positive" : "negative";

    return (
        <article className={`resumen-card resumen-card--${tone}`}>
            <div className="resumen-card-icon">
                <Icon aria-hidden="true" size={22} strokeWidth={2} />
            </div>
            <div className="resumen-card-content">
                <p className="resumen-card-label">{title}</p>
                <h2 className="resumen-card-value">{value}</h2>
                <div className={`resumen-card-comparacion is-${trendClass}`}>
                    <IconoTendencia value={trend} />
                    <span>{comparison}</span>
                </div>
            </div>
        </article>
    );
}

export default function Ventas({
    setToast,
    permisos,
    empresaCache,
    impresoraSeleccionada,
    cajaActual,
    ventaParaAbrir,
    onVentaParaAbrirCompleta,
    setCajaActual
}) {
    const { empresa } = useEmpresaCompartida();
    const [ventas, setVentas] = useState([]);
    const [total, setTotal] = useState(0);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("Todos");
    const [filtroPago, setFiltroPago] = useState("Todos");

    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);

    const [ventaSeleccionada, setVentaSeleccionada] = useState(null);

    const [mostrarVerVenta, setMostrarVerVenta] = useState(false)

    const [filtroResumen, setFiltroResumen] = useState("Este mes");



    function cambiarFiltro(setter, value) {
        setter(value);
        setPagina(1);
    }


    const cargarVentas = useCallback(async ({ silencioso = false } = {}) => {
        if (!silencioso) setCargando(true);
        setError("");

        try {
            const parametros = new URLSearchParams({
                pagina: String(pagina),
                por_pagina: String(porPagina),
                busqueda,
                estado: filtroEstado,
                tipo_pago: filtroPago
            });

            const response = await apiFetch(
                `${API}/ventas?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudieron cargar las ventas"
                );
            }

            setVentas(data.ventas || []);
            setTotal(data.paginacion?.total || 0);

        } catch (error) {
            console.error("ERROR CARGANDO VENTAS:", error);

            setError(error.message);

            if (!silencioso) {
                setVentas([]);
                setTotal(0);
            }

        } finally {
            if (!silencioso) setCargando(false);
        }
    }, [
        busqueda,
        filtroEstado,
        filtroPago,
        pagina,
        porPagina
    ]);

    useEffect(() => {
        const temporizador = setTimeout(
            () => cargarVentas(),
            busqueda ? 350 : 0
        );

        return () => clearTimeout(temporizador);
    }, [cargarVentas, busqueda]);


    useEffect(() => {
        if (!ventaParaAbrir?.id) return undefined;

        let activo = true;

        async function cargarYMostrarVenta() {
            try {
                if (!window.ventas?.getall) {
                    throw new Error(
                        "El método window.ventas.getall todavía no está disponible"
                    );
                }

                const resultado = await window.ventas.getall({
                    busqueda: String(ventaParaAbrir.id),
                    estado: "Todos",
                    tipo_pago: "Todos",
                    pagina: 1,
                    porPagina: 10
                });

                if (!resultado?.ok) {
                    throw new Error(
                        resultado?.message || "No se pudo buscar la venta asociada"
                    );
                }

                const venta = Array.isArray(resultado.data)
                    ? resultado.data.find(
                        (item) => String(item.id) === String(ventaParaAbrir.id)
                    )
                    : null;

                if (!venta) {
                    if (activo) {
                        setToast({
                            msg: "No se encontró la venta asociada.",
                            type: "error",
                            visible: true
                        });
                    }
                    return;
                }

                if (activo) abrirVenta(venta);
            } catch (err) {
                console.error("Error abriendo la venta asociada:", err);

                if (activo) {
                    setToast({
                        msg: err?.message || "No se pudo abrir la venta asociada.",
                        type: "error",
                        visible: true
                    });
                }
            } finally {
                if (activo) onVentaParaAbrirCompleta?.();
            }
        }

        cargarYMostrarVenta();

        return () => {
            activo = false;
        };
    }, [ventaParaAbrir, onVentaParaAbrirCompleta, setToast]);

    const formatearMoneda = (valor) => {
        const numero =
            Number(valor) || 0;

        return numero.toLocaleString(
            "es-DO",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        );
    };

    const formatearFecha = (fecha) => {
        if (!fecha) return "—";

        const fechaObj = new Date(fecha);

        /*  console.log("COMPROBANDO FECHA:", {
             recibida: fecha,
             fechaISO: fechaObj.toISOString(),
             zonaSistema: Intl.DateTimeFormat().resolvedOptions().timeZone,
             horaLocal: fechaObj.toLocaleString(),
             horaDominicana: fechaObj.toLocaleString("es-DO", {
                 timeZone: "America/Santo_Domingo",
                 dateStyle: "short",
                 timeStyle: "short"
             })
         }); */

        return fechaObj.toLocaleString("es-DO", {
            timeZone: "America/Santo_Domingo",
            dateStyle: "short",
            timeStyle: "short"
        });
    };

    const obtenerCliente = (venta) => {
        return (
            venta.cliente_nombre ||
            venta.nombre_cliente ||
            venta.cliente ||
            "Consumidor Final"
        );
    };

    const obtenerMetodoPago = (venta) => {
        return (
            venta.tipo_pago ||
            venta.metodo_pago_nombre ||
            "—"
        );
    };

    const obtenerEstado = (venta) => {
        return String(
            venta.estado ||
            "pendiente"
        ).toLowerCase();
    };

    const obtenerClaseEstado = (estado) => {
        switch (
        String(
            estado
        ).toLowerCase()
        ) {
            case "pagada":
            case "pagado":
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

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltroEstado("Todos");
        setFiltroPago("Todos");
        setFiltroResumen("Este mes");
        setPagina(1);
    };

    const totalFacturado =
        useMemo(() => {
            return ventas.reduce(
                (
                    acumulado,
                    venta
                ) =>
                    acumulado +
                    (
                        Number(
                            venta.total
                        ) || 0
                    ),
                0
            );
        }, [ventas]);

    const totalPagado =
        useMemo(() => {
            return ventas.reduce(
                (
                    acumulado,
                    venta
                ) =>
                    acumulado +
                    (
                        Number(
                            venta.monto_pagado
                        ) || 0
                    ),
                0
            );
        }, [ventas]);

    const totalPendiente =
        useMemo(() => {
            return ventas.reduce(
                (
                    acumulado,
                    venta
                ) =>
                    acumulado +
                    (
                        Number(
                            venta.monto_pendiente
                        ) || 0
                    ),
                0
            );
        }, [ventas]);

    const [resumenVentas, setResumenVentas] = useState({
        total: 0,
        totalAnterior: 0,
        facturado: 0,
        facturadoAnterior: 0,
        pagado: 0,
        pagadoAnterior: 0,
        pendiente: 0,
        pendienteAnterior: 0
    });

    const obtenerRangosResumen = useCallback((filtro) => {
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

                inicioAnterior = new Date(ahora);
                inicioAnterior.setDate(inicioAnterior.getDate() - 1);
                inicioAnterior.setHours(0, 0, 0, 0);

                finAnterior = new Date(ahora);
                finAnterior.setDate(finAnterior.getDate() - 1);
                finAnterior.setHours(23, 59, 59, 999);
                break;

            case "Ayer":
                inicio = new Date(ahora);
                inicio.setDate(inicio.getDate() - 1);
                inicio.setHours(0, 0, 0, 0);

                fin = new Date(ahora);
                fin.setDate(fin.getDate() - 1);
                fin.setHours(23, 59, 59, 999);

                inicioAnterior = new Date(ahora);
                inicioAnterior.setDate(inicioAnterior.getDate() - 2);
                inicioAnterior.setHours(0, 0, 0, 0);

                finAnterior = new Date(ahora);
                finAnterior.setDate(finAnterior.getDate() - 2);
                finAnterior.setHours(23, 59, 59, 999);
                break;

            case "Esta semana": {
                const dia = ahora.getDay();
                const diferencia = dia === 0 ? 6 : dia - 1;

                inicio = new Date(ahora);
                inicio.setDate(inicio.getDate() - diferencia);
                inicio.setHours(0, 0, 0, 0);

                fin = new Date(ahora);
                fin.setHours(23, 59, 59, 999);

                inicioAnterior = new Date(inicio);
                inicioAnterior.setDate(inicioAnterior.getDate() - 7);
                inicioAnterior.setHours(0, 0, 0, 0);

                finAnterior = new Date(inicio);
                finAnterior.setDate(finAnterior.getDate() - 1);
                finAnterior.setHours(23, 59, 59, 999);

                break;
            }

            case "Mes pasado":
                inicio = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth() - 1,
                    1,
                    0,
                    0,
                    0,
                    0
                );

                fin = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth(),
                    0,
                    23,
                    59,
                    59,
                    999
                );

                inicioAnterior = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth() - 2,
                    1,
                    0,
                    0,
                    0,
                    0
                );

                finAnterior = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth() - 1,
                    0,
                    23,
                    59,
                    59,
                    999
                );
                break;

            case "Este año":
                inicio = new Date(
                    ahora.getFullYear(),
                    0,
                    1,
                    0,
                    0,
                    0,
                    0
                );

                fin = new Date(
                    ahora.getFullYear(),
                    11,
                    31,
                    23,
                    59,
                    59,
                    999
                );

                inicioAnterior = new Date(
                    ahora.getFullYear() - 1,
                    0,
                    1,
                    0,
                    0,
                    0,
                    0
                );

                finAnterior = new Date(
                    ahora.getFullYear() - 1,
                    11,
                    31,
                    23,
                    59,
                    59,
                    999
                );
                break;

            case "Este mes":
            default:
                inicio = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth(),
                    1,
                    0,
                    0,
                    0,
                    0
                );

                fin = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth() + 1,
                    0,
                    23,
                    59,
                    59,
                    999
                );

                inicioAnterior = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth() - 1,
                    1,
                    0,
                    0,
                    0,
                    0
                );

                finAnterior = new Date(
                    ahora.getFullYear(),
                    ahora.getMonth(),
                    0,
                    23,
                    59,
                    59,
                    999
                );
                break;
        }

        return {
            inicio,
            fin,
            inicioAnterior,
            finAnterior
        };
    }, []);

    const cargarResumenVentas = useCallback(async (filtro = filtroResumen) => {
        try {
            const todasLasVentas = [];
            let paginaResumen = 1;
            let totalPaginasResumen = 1;

            while (paginaResumen <= totalPaginasResumen) {
                const parametros = new URLSearchParams({
                    pagina: String(paginaResumen),
                    por_pagina: "100",
                    busqueda,
                    estado: filtroEstado,
                    tipo_pago: filtroPago
                });

                const response = await apiFetch(
                    `${API}/ventas?${parametros.toString()}`
                );
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "No se pudo cargar el resumen de ventas"
                    );
                }

                if (Array.isArray(data.ventas)) {
                    todasLasVentas.push(...data.ventas);
                }

                totalPaginasResumen = Math.max(
                    1,
                    Number(data.paginacion?.total_paginas) || 1
                );
                paginaResumen += 1;
            }

            const {
                inicio,
                fin,
                inicioAnterior,
                finAnterior
            } = obtenerRangosResumen(filtro);

            const ventasPeriodo = todasLasVentas.filter((venta) => {
                if (!venta.fecha) return false;

                const fecha = new Date(venta.fecha);

                if (Number.isNaN(fecha.getTime())) {
                    return false;
                }

                return fecha >= inicio && fecha <= fin;
            });

            const ventasPeriodoAnterior = todasLasVentas.filter((venta) => {
                if (!venta.fecha) return false;

                const fecha = new Date(venta.fecha);

                if (Number.isNaN(fecha.getTime())) {
                    return false;
                }

                return fecha >= inicioAnterior && fecha <= finAnterior;
            });

            const facturado = ventasPeriodo.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.total) || 0),
                0
            );

            const facturadoAnterior = ventasPeriodoAnterior.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.total) || 0),
                0
            );

            const pagado = ventasPeriodo.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.monto_pagado) || 0),
                0
            );

            const pagadoAnterior = ventasPeriodoAnterior.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.monto_pagado) || 0),
                0
            );

            const pendiente = ventasPeriodo.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.monto_pendiente) || 0),
                0
            );

            const pendienteAnterior = ventasPeriodoAnterior.reduce(
                (acumulado, venta) =>
                    acumulado + (Number(venta.monto_pendiente) || 0),
                0
            );

            setResumenVentas({
                total: ventasPeriodo.length,
                totalAnterior: ventasPeriodoAnterior.length,
                facturado,
                facturadoAnterior,
                pagado,
                pagadoAnterior,
                pendiente,
                pendienteAnterior,
            });

        } catch (err) {
            console.error(
                "Error cargando resumen de ventas:",
                err
            );
        }
    }, [
        busqueda,
        filtroEstado,
        filtroPago,
        filtroResumen,
        obtenerRangosResumen
    ]);


    useEmpresaWebSocket({
        empresaUuid: empresa?.uuid,
        onMessage: (data) => {
            if (data?.tipo !== "venta_actualizada") return;

            const ventaRecibida = data.venta;

            if (!ventaRecibida?.id) return;

            setVentas((prev) => {
                const existe = prev.some(
                    (venta) => String(venta.id) === String(ventaRecibida.id)
                );

                if (existe) {
                    return prev.map((venta) =>
                        String(venta.id) === String(ventaRecibida.id)
                            ? {
                                ...venta,
                                ...ventaRecibida,
                                pagos: data.pagos ?? venta.pagos ?? [],
                                detalles: data.detalles ?? venta.detalles ?? []
                            }
                            : venta
                    );
                }

                if (pagina === 1) {
                    return [
                        {
                            ...ventaRecibida,
                            pagos: data.pagos ?? [],
                            detalles: data.detalles ?? []
                        },
                        ...prev
                    ].slice(0, porPagina);
                }

                return prev;
            });

            if (data.accion === "crear_venta") {
                setTotal((prev) => prev + 1);
            }

            void cargarResumenVentas();
        }
    });


    useEffect(() => {
        const temporizador = setTimeout(
            () => cargarResumenVentas(),
            busqueda ? 350 : 0
        );

        return () => clearTimeout(temporizador);
    }, [busqueda, cargarResumenVentas]);

    function abrirVenta(venta) {

        console.log(venta)

        setMostrarVerVenta(venta)

    }

    const obtenerTextoVS = (filtro) => {
        switch (filtro) {
            case "Hoy":
                return "ayer";

            case "Ayer":
                return "anteayer";

            case "Esta semana":
                return "semana pasada";

            case "Este mes":
                return "mes pasado";

            case "Mes pasado":
                return "mes anterior";

            case "Este año":
                return "año pasado";

            default:
                return "período anterior";
        }
    };

    const diferenciaFacturado =
        resumenVentas.facturado - resumenVentas.facturadoAnterior;

    const ventasProcesadasRef = useRef(new Set());

    const diferenciaVentas =
        resumenVentas.total - resumenVentas.totalAnterior;

    const diferenciaPagado =
        resumenVentas.pagado - resumenVentas.pagadoAnterior;

    const diferenciaPendiente =
        resumenVentas.pendiente - resumenVentas.pendienteAnterior;








    return (
        <div className="pagina-web ventas-web">


            <h1 className="pagina-titulo">Ventas</h1>

            <div className="contenedor-herramientas">

                <div className="buscador-web">
                    <Search size={19} aria-hidden="true" />
                    <input
                        type="search"
                        placeholder="Buscar por número, cliente o método de pago"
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
                        title={<>Ventas realizadas <span className="resumen-card-periodo">- {filtroResumen}</span></>}
                        value={resumenVentas.total}
                        trend={diferenciaVentas}
                        comparison={
                            <>
                                {diferenciaVentas > 0 ? "+" : ""}
                                {diferenciaVentas} vs {obtenerTextoVS(filtroResumen)}
                            </>
                        }
                    />
                    <TarjetaResumen
                        icon={DollarSign}
                        tone="facturado"
                        title="Total facturado"
                        value={formatearMoneda(resumenVentas.facturado)}
                        trend={diferenciaFacturado}
                        comparison={
                            <>
                                {diferenciaFacturado > 0 ? "+" : diferenciaFacturado < 0 ? "-" : ""}
                                {"$"}{formatearMoneda(Math.abs(diferenciaFacturado))} vs {obtenerTextoVS(filtroResumen)}
                            </>
                        }
                    />
                    <TarjetaResumen
                        icon={Wallet}
                        tone="pagado"
                        title="Total pagado"
                        value={formatearMoneda(resumenVentas.pagado)}
                        trend={diferenciaPagado}
                        comparison={
                            <>
                                {diferenciaPagado > 0 ? "+" : diferenciaPagado < 0 ? "-" : ""}
                                {formatearMoneda(Math.abs(diferenciaPagado))} vs {obtenerTextoVS(filtroResumen)}
                            </>
                        }
                    />
                    <TarjetaResumen
                        icon={Clock}
                        tone="pendiente"
                        title="Total pendiente"
                        value={formatearMoneda(resumenVentas.pendiente)}
                        trend={diferenciaPendiente}
                        invertedTrend
                        comparison={
                            <>
                                {diferenciaPendiente > 0 ? "+" : diferenciaPendiente < 0 ? "-" : ""}
                                {"$"}{formatearMoneda(Math.abs(diferenciaPendiente))} vs {obtenerTextoVS(filtroResumen)}
                            </>
                        }
                    />
                </div>

                <div className="filtros-web">



                    <select
                        aria-label="Filtrar por período del resumen"
                        value={filtroResumen}
                        onChange={(e) => setFiltroResumen(e.target.value)}
                    >
                        <option value="Hoy">Hoy</option>
                        <option value="Ayer">Ayer</option>
                        <option value="Esta semana">Esta semana</option>
                        <option value="Este mes">Este mes</option>
                        <option value="Mes pasado">Mes pasado</option>
                        <option value="Este año">Este año</option>
                    </select>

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

                        <option value="pagada">
                            Pagada
                        </option>

                        <option value="pendiente">
                            Pendiente
                        </option>

                        <option value="anulada">
                            Anulada
                        </option>
                    </select>

                    <select
                        value={filtroPago}
                        onChange={(e) => {
                            setFiltroPago(
                                e.target.value
                            );
                            setPagina(1);
                        }}
                    >
                        <option value="Todos">
                            Todos los pagos
                        </option>

                        <option value="Efectivo">
                            Efectivo
                        </option>

                        <option value="Tarjeta">
                            Tarjeta
                        </option>

                        <option value="Cheque">
                            Cheque
                        </option>


                        <option value="Pago mixto">
                            Pago mixto
                        </option>
                    </select>

                    {(busqueda ||
                        filtroEstado !== "Todos" ||
                        filtroPago !== "Todos" ||
                        filtroResumen !== "Este mes") && (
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



            <div className="pagina-listado-resumen">
                <p>
                    Total filtrado: <strong>{total}</strong>
                </p>

                <button
                    onClick={cargarVentas}
                    type="button"
                    className="pagina-actualizar"
                >
                    Actualizar
                </button>
            </div>



            <div className="tabla-dashboard-wrap tabla-dashboard-wrap--movil-cards">

                <table className="tabla-dashboard tabla-dashboard--ventas tabla-dashboard--movil-cards">

                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Cliente</th>
                            <th>Total</th>
                            <th>Pagado</th>
                            <th>Pendiente</th>
                            <th>Método de pago</th>
                            <th>Fecha</th>
                            <th>Estado</th>

                        </tr>
                    </thead>

                    <tbody>

                        {cargando ? (
                            <tr className="tabla-fila-estado">
                                <td
                                    colSpan="8"
                                    className="tabla-celda-vacia"
                                >
                                    Cargando ventas...
                                </td>
                            </tr>
                        ) : ventas.length === 0 ? (
                            <tr className="tabla-fila-estado">
                                <td
                                    colSpan="8"
                                    className="tabla-celda-vacia"
                                >
                                    <div>
                                        <strong>
                                            No hay ventas
                                        </strong>

                                        <span>
                                            No se encontraron
                                            ventas para mostrar.
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            ventas.map(
                                (venta) => {
                                    const estado =
                                        obtenerEstado(
                                            venta
                                        );

                                    return (
                                        <tr
                                            key={
                                                venta.id
                                            }
                                            onClick={() => {
                                                abrirVenta(venta)
                                            }}
                                            className="tr-historial-caja"
                                        >

                                            <td data-label="ID">
                                                {String(venta.id).slice(-6)}
                                            </td>

                                            <td data-label="Cliente" style={{ fontWeight: "bold" }}>
                                                <div className="venta-cliente">


                                                    {obtenerCliente(
                                                        venta
                                                    )}




                                                </div>
                                            </td>

                                            <td data-label="Total">

                                                $
                                                {formatearMoneda(
                                                    venta.total
                                                )}

                                            </td>

                                            <td data-label="Pagado">
                                                $
                                                {formatearMoneda(
                                                    venta.monto_pagado
                                                )}
                                            </td>

                                            <td data-label="Pendiente">
                                                $
                                                {formatearMoneda(
                                                    venta.monto_pendiente
                                                )}
                                            </td>

                                            <td data-label="Método de pago">
                                                <span className="venta-metodo">
                                                    {obtenerMetodoPago(
                                                        venta
                                                    )}
                                                </span>
                                            </td>

                                            <td data-label="Fecha">
                                                {formatearFechaHora(
                                                    venta.fecha
                                                )}
                                            </td>

                                            <td data-label="Estado">
                                                <span
                                                    className={`venta-estado ${obtenerClaseEstado(
                                                        estado
                                                    )}`}
                                                >
                                                    {estado
                                                        .charAt(
                                                            0
                                                        )
                                                        .toUpperCase() +
                                                        estado.slice(
                                                            1
                                                        )}
                                                </span>
                                            </td>


                                        </tr>
                                    );
                                }
                            )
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

            {/*    <VerVentaModal
                setToast={setToast}
                permisos={permisos}
                venta={mostrarVerVenta}
                setMostrarVerVenta={setMostrarVerVenta}
                mostrarVerVenta={mostrarVerVenta}
                obtenerEstado={obtenerEstado}
                mostrar={mostrarVerVenta}
                obtenerCliente={obtenerCliente}
                obtenerMetodoPago={obtenerMetodoPago}
                empresaCache={empresaCache}
                impresoraSeleccionada={impresoraSeleccionada}
                setVentas={setVentas}
                cajaActual={cajaActual}
            /> */}





            {ventaSeleccionada && (
                <div
                    className="ventas-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            setVentaSeleccionada(
                                null
                            );
                        }
                    }}
                >

                    <div className="ventas-modal">

                        <div className="ventas-modal-header">

                            <div>
                                <span>
                                    Venta
                                </span>

                                <h2>
                                    #
                                    {
                                        ventaSeleccionada.id
                                    }
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setVentaSeleccionada(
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
                                    Cliente
                                </span>

                                <strong>
                                    {obtenerCliente(
                                        ventaSeleccionada
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Total
                                </span>

                                <strong>
                                    $
                                    {formatearMoneda(
                                        ventaSeleccionada.total
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Monto pagado
                                </span>

                                <strong>
                                    $
                                    {formatearMoneda(
                                        ventaSeleccionada.monto_pagado
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Monto pendiente
                                </span>

                                <strong>
                                    $
                                    {formatearMoneda(
                                        ventaSeleccionada.monto_pendiente
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Método de pago
                                </span>

                                <strong>
                                    {obtenerMetodoPago(
                                        ventaSeleccionada
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Estado
                                </span>

                                <strong>
                                    {obtenerEstado(
                                        ventaSeleccionada
                                    )}
                                </strong>
                            </div>

                            <div className="venta-detalle-item">
                                <span>
                                    Fecha
                                </span>

                                <strong>
                                    {formatearFecha(
                                        ventaSeleccionada.fecha
                                    )}
                                </strong>
                            </div>

                            {ventaSeleccionada.fecha_vencimiento && (
                                <div className="venta-detalle-item">
                                    <span>
                                        Vencimiento
                                    </span>

                                    <strong>
                                        {formatearFecha(
                                            ventaSeleccionada.fecha_vencimiento
                                        )}
                                    </strong>
                                </div>
                            )}

                        </div>

                        <div className="ventas-modal-footer">

                            <button
                                type="button"
                                onClick={() =>
                                    setVentaSeleccionada(
                                        null
                                    )
                                }
                            >
                                Cerrar
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
}