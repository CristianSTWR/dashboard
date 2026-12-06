import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { formatoMoneda, formatearFechaHora, formatearIdCorto, formatearUUIDsCortos } from "../hooks/Helper";
import Tooltip from "../components/Tooltip";
import VerVentaModal from "./VerVentaModal";
import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";

const esVentaACreditoSinCobro = (movimiento) =>
    movimiento?.tipo === "venta" &&
    Number(movimiento.monto || 0) === 0 &&
    /-\s*cr[eé]dito\b/i.test(String(movimiento.descripcion || ""));

export default function VerSesionModal({
    mostrar,
    sesion,
    mostrarVerSesion,
    setMostrarVerSesion,
    setToast,
    cajasConfig,
    permisos = [],
    empresaCache
}) {

    const [tabActiva, setTabActiva] = useState("general");
    const esPWA = useEsPWA();
    const [tipo, setTipo] =
        useState("Todos");

    const [ordenar, setOrdenar] =
        useState("reciente");

    const [estado, setEstado] =
        useState("Todos");

    const [cajaFiltro, setCajaFiltro] =
        useState("");

    const [movimientos, setMovimientos] =
        useState([]);

    const [pagina, setPagina] =
        useState(1);

    const [porPagina, setPorPagina] =
        useState(10);

    const [total, setTotal] =
        useState(0);

    const [cargandoMovimientos, setCargandoMovimientos] =
        useState(false);
    const [ventaAbierta, setVentaAbierta] = useState(null);
    const [ventasActualizadas, setVentasActualizadas] = useState([]);
    const [cargandoVentaId, setCargandoVentaId] = useState(null);
    useBloqueoModal(mostrar);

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

    const abrirVenta = async (movimiento) => {
        if (
            !permisos.includes("ventas.ver") ||
            movimiento?.tipo !== "venta" ||
            !movimiento.venta_id ||
            cargandoVentaId
        ) return;
        const ventaId = movimiento.venta_id;

        setCargandoVentaId(ventaId);
        try {
            if (!window.ventas?.getall) {
                throw new Error(
                    "El servicio de ventas no está disponible"
                );
            }

            const resultado = await window.ventas.getall({
                busqueda: String(ventaId),
                estado: "Todos",
                tipo_pago: "Todos",
                pagina: 1,
                porPagina: 10
            });

            if (!resultado?.ok) {
                throw new Error(
                    resultado?.message || "No se pudo buscar la venta"
                );
            }

            const venta = Array.isArray(resultado.data)
                ? resultado.data.find(
                    (item) => String(item.id) === String(ventaId)
                )
                : null;

            if (!venta) {
                throw new Error("No se encontró la venta asociada");
            }

            setVentasActualizadas((actuales) => [
                ...actuales.filter(
                    (item) => String(item.id) !== String(venta.id)
                ),
                venta
            ]);
            setVentaAbierta(venta);
        } catch (error) {
            console.error("Error abriendo venta desde movimientos:", error);
            setToast?.({
                msg: error?.message || "No se pudo abrir la venta",
                type: "error",
                visible: true
            });
        } finally {
            setCargandoVentaId(null);
        }
    };

    const cargarMovimientos = async () => {

        try {

            setCargandoMovimientos(true);

            const res =
                await window.cajas.movimientos({

                    caja_id: sesion?.id,

                    tipo,

                    estado,

                    ordenar,

                    pagina,

                    porPagina

                });

            if (!res.ok) {

                setToast({
                    tipo: "error",
                    mensaje:
                        res.message ||
                        "Error cargando movimientos"
                });

                return;

            }

            setMovimientos(
                res.data || []
            );

            console.log(res.data)

            setTotal(
                Number(res.total || 0)
            );

        } catch (error) {

            console.error(error);

            setToast({
                tipo: "error",
                mensaje:
                    "Error cargando movimientos"
            });

        } finally {

            setCargandoMovimientos(false);

        }

    };

    useEffect(() => {

        if (
            tabActiva !== "movimientos"
        ) return;

        cargarMovimientos();

    }, [
        tabActiva,

        tipo,
        estado,
        ordenar,
        pagina,
        porPagina
    ]);

    useEffect(() => {

        if (mostrar) {

            setTabActiva("general");

        }

    }, [sesion?.id]);

    const totalPaginas =
        Math.ceil(
            total / porPagina
        );
    const inicio = (pagina - 1) * porPagina;
    const fin = inicio + movimientos.length;

    useEffect(() => {
        cargarMovimientos();
    }, []);

    const balanceado = useMemo(() => {
        return Number(sesion?.diferencia || 0) === 0
    }, [sesion?.diferencia])

    const totalMovimientos = useMemo(() => {
        return movimientos.reduce((acc, m) => {
            const monto = Number(m.monto || 0)

            if (m.tipo === "egreso" || m.tipo === "devolucion") {
                return acc - monto
            }

            if (m.tipo === "cierre") {
                return acc
            }

            return acc + monto
        }, 0)
    }, [movimientos])

    const cajaActual = useMemo(() => {
        return cajasConfig?.find(c => c.id === sesion?.caja_config_id)
    }, [cajasConfig, sesion?.caja_config_id])

    const resumenMetodosPago = Array.isArray(sesion?.resumen_metodos_pago)
        ? sesion.resumen_metodos_pago.filter(m => Number(m.total || 0) > 0)
        : [];

    const totalCobrado = resumenMetodosPago.reduce(
        (total, metodo) => total + Number(metodo.total || 0),
        0
    );

    useEffect(() => {

        const handleEsc = (e) => {
            if (e.key === "Escape") {

                if (mostrarVerSesion) {
                    setMostrarVerSesion(false);
                    setTabActiva("general")
                    return;
                }

            }
        };

        window.addEventListener("keydown", handleEsc);

        return () => {
            window.removeEventListener("keydown", handleEsc);
        };
    }, [
        mostrarVerSesion,

    ]);

    if (!mostrar) return null



    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className={`blur-contenedor`} style={{ maxWidth: "500px", width: "100%" }}>
                <div className="blur-encabezado">

                    <div style={{ width: "100%" }}>
                        <div style={{ display: "flex", alignItems: "center", margin: 0, justifyContent: "space-between", width: "100%" }}>
                            <div style={{ display: "flex", alignItems: "center", margin: 0, gap: 5 }}>
                                <h2>Sesión #{sesion?.numero_sesion}</h2>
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
                                        background: sesion.estado === "abierta" ? "green" : "rgb(250,75,75)"

                                    }
                                }>
                                    {sesion.estado === "abierta" ? "Abierta" : "Cerrada"

                                    }
                                </p>

                            </div>
                            <button className="boton-cerrar" onClick={() => {
                                if (mostrarVerSesion) {
                                    setMostrarVerSesion(false);
                                    setTabActiva("general")
                                    return;
                                }
                            }} title="Cerrar">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                                    <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                                </svg>
                            </button>

                        </div>
                        <em
                            style={{
                                padding: 0,
                                margin: 0,

                                color: "var(--muted)",
                                fontSize: ".8rem",
                            }}
                        >
                            {cajaActual?.nombre || sesion?.caja_nombre} • {sesion?.total_movimientos}{" "}
                            {sesion?.total_movimientos === "1" ? "movimiento" : "movimientos"}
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

                    <button
                        onClick={() => {

                            setTabActiva(
                                "movimientos"
                            );

                            cargarMovimientos();

                        }}

                        className={
                            tabActiva === "movimientos"
                                ? "activo"
                                : ""
                        }
                    >
                        Movimientos
                    </button>
                </div>

                <div className="contenido-scroll">
                    <div className="tab-content">

                        {tabActiva === "general" ? (
                            <div className="detalle-secciones">



                                {
                                    sesion.estado !== "abierta" ? (
                                        Number(sesion?.diferencia || 0) === 0 ? (
                                            <div style={{
                                                background: "#4ade80",
                                                color: "white",
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: 5,
                                                padding: ".2rem 1rem .2rem .3rem",
                                                borderRadius: 5,
                                                width: "fit-content"
                                            }}>
                                                <svg xmlns="http://www.w3.org/2000/svg" width={15} fill="currentColor" viewBox="0 0 640 640">
                                                    <path d="M530.8 134.1C545.1 144.5 548.3 164.5 537.9 178.8L281.9 530.8C276.4 538.4 267.9 543.1 258.5 543.9C249.1 544.7 240 541.2 233.4 534.6L105.4 406.6C92.9 394.1 92.9 373.8 105.4 361.3C117.9 348.8 138.2 348.8 150.7 361.3L252.2 462.8L486.2 141.1C496.6 126.8 516.6 123.6 530.9 134z" />
                                                </svg>

                                                <span style={{ fontSize: ".9rem" }}>
                                                    Sesión balanceada
                                                </span>
                                            </div>
                                        ) : (
                                            <div style={{
                                                background: "rgb(250,75,75)",
                                                color: "white",
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: 5,
                                                padding: ".2rem 1rem .2rem .3rem",
                                                borderRadius: 5,
                                                width: "fit-content"
                                            }}>
                                                <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640">
                                                    <path d="M320 64C334.7 64 348.2 72.1 355.2 85L571.2 485C577.9 497.4 577.6 512.4 570.4 524.5C563.2 536.6 550.1 544 536 544L104 544C89.9 544 76.8 536.6 69.6 524.5C62.4 512.4 62.1 497.4 68.8 485L284.8 85C291.8 72.1 305.3 64 320 64zM320 416C302.3 416 288 430.3 288 448C288 465.7 302.3 480 320 480C337.7 480 352 465.7 352 448C352 430.3 337.7 416 320 416zM320 224C301.8 224 287.3 239.5 288.6 257.7L296 361.7C296.9 374.2 307.4 384 319.9 384C332.5 384 342.9 374.3 343.8 361.7L351.2 257.7C352.5 239.5 338.1 224 319.8 224z" />
                                                </svg>

                                                <span style={{ fontSize: ".9rem" }}>
                                                    Diferencia en sesión
                                                </span>
                                            </div>
                                        )
                                    ) : null
                                }
                                {Number(sesion?.movimientos_pendientes_autorizacion) > 0 && (
                                    <div
                                        style={{
                                            background: "#f59e0b",
                                            color: "white",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 5,
                                            padding: ".2rem 1rem .2rem .3rem",
                                            borderRadius: 5,
                                            width: "fit-content"
                                        }}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640">
                                            <path d="M320 64C334.7 64 348.2 72.1 355.2 85L571.2 485C577.9 497.4 577.6 512.4 570.4 524.5C563.2 536.6 550.1 544 536 544L104 544C89.9 544 76.8 536.6 69.6 524.5C62.4 512.4 62.1 497.4 68.8 485L284.8 85C291.8 72.1 305.3 64 320 64zM320 416C302.3 416 288 430.3 288 448C288 465.7 302.3 480 320 480C337.7 480 352 465.7 352 448C352 430.3 337.7 416 320 416zM320 224C301.8 224 287.3 239.5 288.6 257.7L296 361.7C296.9 374.2 307.4 384 319.9 384C332.5 384 342.9 374.3 343.8 361.7L351.2 257.7C352.5 239.5 338.1 224 319.8 224z" />
                                        </svg>

                                        <span style={{ fontSize: ".9rem" }}>
                                            Tienes {sesion?.movimientos_pendientes_autorizacion}{" "}
                                            {Number(sesion?.movimientos_pendientes_autorizacion) === 1
                                                ? "movimiento pendiente de aprobación"
                                                : "movimientos pendientes de aprobación"}
                                        </span>
                                    </div>
                                )}


                                <section className="seccion-detalle">
                                    <h3 className="titulo-seccion" style={{ marginBottom: ".8rem" }}>
                                        Información de sesión
                                    </h3>

                                    <div className="grid">

                                        <div className="card">
                                            <p className="label">Caja</p>
                                            <p className="valor">
                                                {cajaActual?.nombre || sesion?.caja_nombre || "-"}
                                            </p>
                                        </div>

                                        <div className="card">
                                            <p className="label">Cerrada por</p>
                                            <p className="valor">{sesion?.cerrada_por_nombre || "-"}</p>
                                        </div>

                                        <div className="card">
                                            <p className="label">Fecha apertura</p>

                                            <p className="valor">{formatearFechaHora(sesion?.fecha_apertura) || "-"}</p>
                                        </div>


                                        <div className="card">
                                            <p className="label">Fecha cierre</p>
                                            <p className="valor">
                                                {formatearFechaHora(sesion?.fecha_cierre) || "-"}
                                            </p>
                                        </div>

                                        <div className="card">
                                            <p className="label">Monto inicial</p>
                                            <p className="valor">
                                                {formatoMoneda(Number(sesion?.monto_inicial || 0))}
                                            </p>
                                        </div>



                                        <div className="card">
                                            <p className="label">Monto esperado</p>
                                            <p className="valor">{formatoMoneda(Number(sesion?.monto_esperado || 0))}</p>
                                        </div>



                                        <div className="card">
                                            <p className="label">Monto contado</p>

                                            <p className="valor">{formatoMoneda(Number(sesion?.monto_contado || 0))}</p>
                                        </div>

                                        <div
                                            className="card"
                                            style={{
                                                background:
                                                    Number(sesion?.diferencia || 0) === 0
                                                        ? ""
                                                        : "rgba(248, 113, 113, 0.12)",

                                            }}
                                        >

                                            <p className="label">
                                                Diferencia
                                            </p>

                                            <p
                                                className="valor"
                                                style={{
                                                    color:
                                                        Number(sesion?.diferencia || 0) === 0
                                                            ? ""
                                                            : "#f87171"
                                                }}
                                            >

                                                {
                                                    Number(sesion?.diferencia || 0) > 0
                                                        ? "+"
                                                        : ""
                                                }

                                                {
                                                    formatoMoneda(
                                                        Number(
                                                            sesion?.diferencia || 0
                                                        )
                                                    )
                                                }

                                            </p>

                                        </div>


                                        <div className="card">
                                            <p className="label">Tipo de cierre</p>
                                            <p
                                                className="valor"
                                                style={{

                                                    color:
                                                        !sesion?.tipo_cierre
                                                            ? "inherit"
                                                            : sesion.tipo_cierre ===
                                                                "forzado"
                                                                ? "#f87171"
                                                                : sesion.tipo_cierre ===
                                                                    "administrativo"
                                                                    ? "#fbbf24"
                                                                    : "#4ade80"

                                                }}
                                            >

                                                {
                                                    !sesion?.tipo_cierre
                                                        ? "-"
                                                        : sesion.tipo_cierre ===
                                                            "forzado"
                                                            ? "Forzado"
                                                            : sesion.tipo_cierre ===
                                                                "administrativo"
                                                                ? "Administrativo"
                                                                : "Normal"
                                                }

                                            </p>

                                        </div>


                                        <div className="card">
                                            <p className="label">
                                                {
                                                    sesion?.fecha_cierre
                                                        ? "Último cajero"
                                                        : "Cajero actual"
                                                }
                                            </p>

                                            <p className="valor">
                                                {sesion?.usuario_nombre || "-"}
                                            </p>
                                        </div>

                                    </div>


                                </section>



                                {resumenMetodosPago.length > 0 && (
                                    <section className="seccion-detalle" style={{ marginTop: "1rem", marginLeft: ".5rem", marginRight: ".5rem" }}>

                                        <div
                                            className="card full"
                                            style={{
                                                padding: "1rem",
                                                gap: ".8rem",
                                                display: "flex",
                                                flexDirection: "column"
                                            }}
                                        >

                                            <div style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: ".5rem"
                                            }}>


                                                <h3 style={{
                                                    margin: 0,
                                                    fontSize: "1rem",
                                                    color: "var(--card)"
                                                }}>
                                                    Resumen de métodos de pago
                                                </h3>
                                            </div>

                                            <div style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                background: "var(--input, rgba(255,255,255,.5))",
                                                borderRadius: "10px",
                                                overflow: "hidden"
                                            }}>

                                                {resumenMetodosPago.map((metodo, index) => (
                                                    <div
                                                        key={metodo.metodo_pago_id}
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "space-between",
                                                            gap: "1rem",
                                                            padding: ".85rem 1rem",
                                                            borderBottom:
                                                                index !== resumenMetodosPago.length - 1
                                                                    ? "1px solid var(--border, rgba(128,128,128,.15))"
                                                                    : "none"
                                                        }}
                                                    >

                                                        <span style={{
                                                            color: "var(--card)",
                                                            fontWeight: 500
                                                        }}>
                                                            {metodo.metodo_pago}
                                                        </span>

                                                        <strong style={{
                                                            color: "var(--card)",
                                                            whiteSpace: "nowrap"
                                                        }}>
                                                            {formatoMoneda(Number(metodo.total || 0))}
                                                        </strong>

                                                    </div>
                                                ))}

                                            </div>

                                            <div style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                gap: "1rem",
                                                padding: ".9rem 1rem",
                                                borderRadius: "9px",
                                                background: "rgba(74, 222, 128, .15)"
                                            }}>

                                                <strong style={{ color: "var(--card)" }}>
                                                    Total cobrado
                                                </strong>

                                                <strong style={{
                                                    color: "#16a34a",
                                                    fontSize: "1.1rem",
                                                    whiteSpace: "nowrap"
                                                }}>
                                                    {formatoMoneda(totalCobrado)}
                                                </strong>

                                            </div>

                                            <div style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                padding: "0 .2rem"
                                            }}>
                                                <span className="label">
                                                    Total vendido
                                                </span>

                                                <strong className="valor">
                                                    {formatoMoneda(Number(sesion?.total_vendido || 0))}
                                                </strong>
                                            </div>

                                        </div>

                                    </section>
                                )}

                                <section className="seccion-detalle">

                                    <div className="grid">
                                        <div className="card full">
                                            <p className="label">Motivo de cierre</p>
                                            <p className="valor">{sesion?.motivo_cierre || "-"}</p>
                                        </div>


                                    </div>
                                </section>


                            </div>
                        ) : tabActiva === "movimientos" ? (
                            <div>
                                <div className="sesiones-filtros" style={{ marginLeft: ".5rem", marginTop: ".5rem" }}>

                                    {/* ========================= */}
                                    {/* FILTRO TIPO */}
                                    {/* ========================= */}

                                    <select
                                        value={tipo}
                                        onChange={(e) => {

                                            setTipo(
                                                e.target.value
                                            );

                                            setPagina(1);

                                        }}
                                    >

                                        <option value="Todos">
                                            Todos los movimientos
                                        </option>

                                        <option value="apertura">
                                            Aperturas
                                        </option>

                                        <option value="venta">
                                            Ventas
                                        </option>

                                        <option value="ingreso">
                                            Ingresos
                                        </option>

                                        <option value="egreso">
                                            Egresos
                                        </option>

                                        <option value="devolucion">
                                            Devoluciones
                                        </option>

                                        <option value="cierre">
                                            Cierres
                                        </option>

                                    </select>

                                    <select
                                        value={estado}
                                        onChange={(e) => {

                                            setEstado(
                                                e.target.value
                                            );

                                            setPagina(1);

                                        }}
                                    >

                                        <option value="Todos">
                                            Todos los estados
                                        </option>

                                        <option value="Pendientes">
                                            Pendientes
                                        </option>

                                        <option value="Aprobados">
                                            Aprobados
                                        </option>

                                        <option value="Rechazados">
                                            Rechazados
                                        </option>

                                    </select>

                                    {/* ========================= */}
                                    {/* ORDENAR */}
                                    {/* ========================= */}

                                    <select
                                        value={ordenar}
                                        onChange={(e) => {

                                            setOrdenar(
                                                e.target.value
                                            );

                                            setPagina(1);

                                        }}
                                    >

                                        <option value="reciente">
                                            Más recientes
                                        </option>

                                        <option value="antiguo">
                                            Más antiguos
                                        </option>

                                        <option value="monto-desc">
                                            Mayor monto
                                        </option>

                                        <option value="monto-asc">
                                            Menor monto
                                        </option>

                                    </select>



                                </div>
                                <div className="sesiones-resumen" style={{ marginLeft: ".5rem" }}>

                                    <div>
                                        <p>Total: {formatoMoneda(totalMovimientos)}{" "}</p>
                                        <div style={{

                                            fontWeight: 600,
                                            color: balanceado ? "#4ade80" : "#f87171",
                                        }}>
                                            {sesion?.estado === "cerrada" ? (
                                                balanceado ? (
                                                    <div style={{
                                                        background: "#4ade80",
                                                        color: "white",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 5,
                                                        padding: ".2rem 1rem .2rem .3rem",
                                                        borderRadius: 5,
                                                        marginTop: ".5rem"
                                                    }}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width={15} fill="currentColor" viewBox="0 0 640 640">
                                                            <path d="M530.8 134.1C545.1 144.5 548.3 164.5 537.9 178.8L281.9 530.8C276.4 538.4 267.9 543.1 258.5 543.9C249.1 544.7 240 541.2 233.4 534.6L105.4 406.6C92.9 394.1 92.9 373.8 105.4 361.3C117.9 348.8 138.2 348.8 150.7 361.3L252.2 462.8L486.2 141.1C496.6 126.8 516.6 123.6 530.9 134z" />
                                                        </svg>
                                                        <span style={{ fontSize: ".9rem" }}>Sesión balanceada</span>
                                                    </div>
                                                ) : (
                                                    <div style={{
                                                        background: "rgb(250,75,75)",
                                                        color: "white",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: 5,
                                                        padding: ".2rem 1rem .2rem .3rem",
                                                        borderRadius: 5,
                                                        marginTop: ".5rem"
                                                    }}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width={15} fill="currentColor" viewBox="0 0 640 640">
                                                            <path d="M320 64C334.7 64 348.2 72.1 355.2 85L571.2 485C577.9 497.4 577.6 512.4 570.4 524.5C563.2 536.6 550.1 544 536 544L104 544C89.9 544 76.8 536.6 69.6 524.5C62.4 512.4 62.1 497.4 68.8 485L284.8 85C291.8 72.1 305.3 64 320 64zM320 416C302.3 416 288 430.3 288 448C288 465.7 302.3 480 320 480C337.7 480 352 465.7 352 448C352 430.3 337.7 416 320 416zM320 224C301.8 224 287.3 239.5 288.6 257.7L296 361.7C296.9 374.2 307.4 384 319.9 384C332.5 384 342.9 374.3 343.8 361.7L351.2 257.7C352.5 239.5 338.1 224 319.8 224z" />
                                                        </svg>
                                                        <span style={{ fontSize: ".9rem" }}>Diferencia en sesión</span>
                                                    </div>
                                                )
                                            ) : null}
                                        </div>

                                        {Number(sesion?.movimientos_pendientes_autorizacion) > 0 && (
                                            <div
                                                style={{
                                                    background: "#f59e0b",
                                                    color: "white",
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: 5,
                                                    padding: ".2rem 1rem .2rem .3rem",
                                                    borderRadius: 5,
                                                    width: "fit-content",
                                                    marginTop: ".5rem"
                                                }}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640">
                                                    <path d="M320 64C334.7 64 348.2 72.1 355.2 85L571.2 485C577.9 497.4 577.6 512.4 570.4 524.5C563.2 536.6 550.1 544 536 544L104 544C89.9 544 76.8 536.6 69.6 524.5C62.4 512.4 62.1 497.4 68.8 485L284.8 85C291.8 72.1 305.3 64 320 64zM320 416C302.3 416 288 430.3 288 448C288 465.7 302.3 480 320 480C337.7 480 352 465.7 352 448C352 430.3 337.7 416 320 416zM320 224C301.8 224 287.3 239.5 288.6 257.7L296 361.7C296.9 374.2 307.4 384 319.9 384C332.5 384 342.9 374.3 343.8 361.7L351.2 257.7C352.5 239.5 338.1 224 319.8 224z" />
                                                </svg>

                                                <span style={{ fontSize: ".9rem" }}>
                                                    Tienes {sesion?.movimientos_pendientes_autorizacion}{" "}
                                                    {Number(sesion?.movimientos_pendientes_autorizacion) === 1
                                                        ? "movimiento pendiente de aprobación"
                                                        : "movimientos pendientes de aprobación"}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="tabla-wrap" style={{ boxShadow: "none", margin: ".5rem" }}>

                                    <table className="tabla-config">
                                        <thead>
                                            <tr>

                                                <th>ID</th>

                                                <th>Fecha</th>

                                                <th>Tipo</th>

                                                <th>Monto</th>

                                                <th>Descripción</th>

                                                <th>Usuario</th>

                                                <th>Autorizado por</th>

                                                <th>Factura</th>

                                            </tr>
                                        </thead>

                                        <tbody>

                                            {
                                                movimientos.length === 0 ? (

                                                    <tr>

                                                        <td
                                                            colSpan={8}
                                                            style={{
                                                                textAlign: "center",
                                                                padding: "2rem",
                                                                color: "var(--muted)"
                                                            }}
                                                        >

                                                            No hay movimientos

                                                        </td>

                                                    </tr>

                                                ) : (

                                                    movimientos.map((m) => (

                                                        <tr key={m.id}>

                                                            <td>
                                                                #{formatearIdCorto(m.id)}
                                                            </td>

                                                            <td>
                                                                {
                                                                    formatearFechaHora(
                                                                        m.created_at
                                                                    )
                                                                }
                                                            </td>

                                                            <td>

                                                                <span
                                                                    style={{
                                                                        padding: "3px 8px",
                                                                        borderRadius: "999px",
                                                                        fontSize: ".75rem",
                                                                        fontWeight: 600,

                                                                        color:
                                                                            m.tipo === "venta"
                                                                                ? "#4ade80"
                                                                                : m.tipo === "egreso"
                                                                                    ? "#f87171"
                                                                                    : m.tipo === "apertura"
                                                                                        ? "#60a5fa"
                                                                                        : m.tipo === "devolucion"
                                                                                            ? "#facc15"
                                                                                            : "#c084fc",

                                                                        background:
                                                                            m.tipo === "venta"
                                                                                ? "rgba(74,222,128,.12)"
                                                                                : m.tipo === "egreso"
                                                                                    ? "rgba(248,113,113,.12)"
                                                                                    : m.tipo === "apertura"
                                                                                        ? "rgba(96,165,250,.12)"
                                                                                        : m.tipo === "devolucion"
                                                                                            ? "rgba(250,204,21,.12)"
                                                                                            : "rgba(192,132,252,.12)"
                                                                    }}
                                                                >

                                                                    {
                                                                        m.tipo.charAt(0).toUpperCase() +
                                                                        m.tipo.slice(1)
                                                                    }

                                                                </span>

                                                            </td>

                                                            <td
                                                                style={{
                                                                    fontWeight: 600,
                                                                    color:
                                                                        m.tipo === "egreso" || m.tipo === "devolucion"
                                                                            ? "#f87171"
                                                                            : m.tipo === "cierre"
                                                                                ? "#c084fc"
                                                                                : "#4ade80"
                                                                }}
                                                            >

                                                                {
                                                                    esVentaACreditoSinCobro(m)
                                                                        ? ""
                                                                        : m.tipo === "egreso" || m.tipo === "devolucion"
                                                                            ? "-"
                                                                            : m.tipo === "cierre"
                                                                                ? ""
                                                                                : "+"
                                                                }

                                                                {
                                                                    esVentaACreditoSinCobro(m)
                                                                        ? "Venta a crédito"
                                                                        : m.tipo === "cierre"
                                                                            ? "CIERRE"
                                                                            : formatoMoneda(Number(m.monto || 0))
                                                                }

                                                            </td>

                                                            <td>
                                                                {
                                                                    formatearUUIDsCortos(m.descripcion || "-")
                                                                }
                                                            </td>

                                                            <td>
                                                                {
                                                                    m.usuario_nombre || "-"
                                                                }
                                                            </td>

                                                            <td>
                                                                {m.autorizado_por_nombre}
                                                            </td>

                                                            <td>
                                                                {
                                                                    m.tipo === "venta" && m.venta_id && permisos.includes("ventas.ver")
                                                                        ? (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => abrirVenta(m)}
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
                                                                                {cargandoVentaId === m.venta_id
                                                                                    ? "Abriendo..."
                                                                                    : `#${formatearIdCorto(m.venta_id)}`}
                                                                            </button>
                                                                        )
                                                                        : m.tipo === "venta" && m.venta_id
                                                                            ? `#${formatearIdCorto(m.venta_id)}`
                                                                            : "-"
                                                                }

                                                            </td>

                                                        </tr>

                                                    ))

                                                )
                                            }

                                        </tbody>

                                    </table>
                                </div>

                                <div className="footer-page" style={{ marginLeft: ".5rem" }}>


                                    <div className="paginacion">
                                        <button
                                            type="button"
                                            onClick={() => setPagina((p) => Math.max(p - 1, 1))}
                                            disabled={pagina === 1}
                                        >
                                            Anterior
                                        </button>

                                        {Array.from({ length: totalPaginas || 1 }, (_, i) => i + 1).map((num) => (
                                            <button
                                                type="button"
                                                key={num}
                                                className={pagina === num ? "activo" : ""}
                                                onClick={() => setPagina(num)}
                                            >
                                                {num}
                                            </button>
                                        ))}

                                        <button
                                            type="button"
                                            onClick={() => setPagina((p) => Math.min(p + 1, totalPaginas || 1))}
                                            disabled={pagina === totalPaginas || totalPaginas === 0}
                                        >
                                            Siguiente
                                        </button>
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
                                                setVentas={setVentasActualizadas}
                                                cajaActual={cajaActual}
                                            />,
                                            document.body
                                        )}
                                </div>

                            </div>



                        ) : null

                        }

                    </div>
                </div>






            </div >
        </div >,
        document.body
    )

}
