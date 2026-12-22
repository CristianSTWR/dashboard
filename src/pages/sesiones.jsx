import React, { use, useEffect, useMemo, useCallback, useState, useRef } from "react";
import { formatearFechaHora, formatoMoneda } from "../hooks/Helper";
import {

    Search,

    X
} from "lucide-react";
/* import VerSesionModal from "../components/VerSesionModal.jsx" */
import Tooltip from "../components/Tooltip";
import Paginacion from "../components/Paginacion";
import API, { apiFetch } from "../config/apiClient";
import { useCajas } from "../context/CajasContext";
import VerSesionModal from "../components/VerSesionModal.jsx";
import { useEmpresaCompartida } from "../components/EmpresaContext";
import useToast from "../hooks/useToast";
import Toast from "../components/Toast";

export default function Sesiones() {

    const [busqueda, setBusqueda] = useState("");
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);
    const [loadingTwo, setLoadingTwo] = useState(false);
    const [loading, setLoading] = useState(false);
    const [sesiones, setSesiones] = useState(false);
    const [totalSesiones, setTotalSesiones] = useState(0);
    const [estado, setEstado] = useState("Todos");
    const [ordenar, setOrdenar] = useState("reciente");
    const { empresa } = useEmpresaCompartida();
    const [toast, setToast] = useToast();


    const [cajaFiltro, setCajaFiltro] = useState("");

    const { cajasConfig } = useCajas();

    function cambiarFiltro(setter, value) {
        setter(value);
        setPagina(1);
    }



    const cargarSesiones = useCallback(async ({ silencioso = false } = {}) => {
        if (!silencioso) setLoading(true);

        try {
            const parametros = new URLSearchParams({
                pagina: String(pagina),
                por_pagina: String(porPagina),
                busqueda,
                estado,
                ordenar
            });

            if (cajaFiltro) {
                parametros.set("caja_config_id", cajaFiltro);
            }

            const response = await apiFetch(
                `${API}/cajas/historial?${parametros.toString()}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok || !data.ok) {
                throw new Error(
                    data.detail ||
                    data.message ||
                    "Error cargando sesiones"
                );
            }

            setSesiones(
                Array.isArray(data.data) ? data.data : []
            );

            setTotalSesiones(Number(data.total) || 0);

            const paginaRespuesta = Number(data.pagina);

            if (Number.isInteger(paginaRespuesta) && paginaRespuesta > 0) {
                setPagina(paginaRespuesta);
            }

        } catch (error) {
            console.error("ERROR CARGANDO SESIONES:", error);

            if (!silencioso) {
                setSesiones([]);
                setTotalSesiones(0);
            }

        } finally {
            if (!silencioso) setLoading(false);
        }

    }, [
        busqueda,
        estado,
        ordenar,
        cajaFiltro,
        pagina,
        porPagina
    ]);


    useEffect(() => {
        cargarSesiones();
    }, [
        busqueda,
        estado,
        ordenar,
        cajaFiltro,
        pagina,
        porPagina
    ]);

    const [mostrarVerSesion, setMostrarVerSesion] = useState(false);

    const abrirSesion = (sesion) => {
        console.log("Abrir sesión:", sesion);
        setMostrarVerSesion(sesion);
    }

    return (
        <div className="pagina-web sesiones-web">
            <h1 className="pagina-titulo">Sesiones</h1>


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

                <div className="filtros-web">
                    <select
                        value={cajaFiltro}
                        onChange={(e) => cambiarFiltro(setCajaFiltro, e.target.value)}
                    >
                        <option value="">
                            Todas las cajas
                        </option>

                        {
                            cajasConfig.map((caja) => (

                                <option
                                    key={caja.id}
                                    value={caja.id}
                                >

                                    {caja.nombre}

                                </option>

                            ))
                        }
                    </select>
                    <select
                        value={estado}
                        onChange={(e) => cambiarFiltro(setEstado, e.target.value)}
                    >
                        <option value="Todos">Todos los estados</option>
                        <option value="Abierta">Abierta</option>
                        <option value="Cerrada">Cerrada</option>
                    </select>

                    <select
                        value={ordenar}
                        onChange={(e) => cambiarFiltro(setOrdenar, e.target.value)}
                    >
                        <option value="reciente">Más recientes</option>
                        <option value="antigua">Más antiguas</option>
                        <option value="esperado-desc">
                            Mayor monto
                        </option>

                        <option value="esperado-asc">
                            Menor monto
                        </option>
                    </select>


                </div>

            </div>




            <div className="tabla-dashboard-wrap tabla-dashboard-wrap--movil-cards">

                <table className="tabla-dashboard tabla-dashboard--sesiones tabla-dashboard--movil-cards" style={{ cursor: "pointer" }}>

                    <thead>
                        <tr>
                            <th>Sesión ID</th>
                            <th>Caja</th>
                            <th>Apertura</th>
                            <th>Cierre</th>
                            <th>Estado</th>
                            <th>Cajero</th>
                            <th>Cerrada por</th>
                            <th>Esperado</th>
                            <th>Contado</th>
                            <th>Diferencia</th>
                        </tr>
                    </thead>

                    <tbody>

                        {loadingTwo && (
                            <tr className="tabla-fila-estado">
                                <td colSpan="10">
                                    <div className="loader-two"></div>
                                </td>
                            </tr>
                        )}

                        {!loading && sesiones.length > 0 ? (

                            sesiones.map((h) => (

                                <tr
                                    key={h.id}
                                    onClick={() => abrirSesion(h)}
                                >

                                    <td data-label="Sesión ID">
                                        #{h.numero_sesion}
                                    </td>

                                    <td data-label="Caja">
                                        {h.caja_nombre}
                                    </td>

                                    <td data-label="Apertura">
                                        {formatearFechaHora(h.fecha_apertura)}
                                    </td>

                                    <td data-label="Cierre">
                                        {h.fecha_cierre
                                            ? formatearFechaHora(h.fecha_cierre)
                                            : "-"}
                                    </td>

                                    <td data-label="Estado">
                                        <span
                                            style={{
                                                color: h.abierta ? "#4ade80" : "#f87171",
                                                fontWeight: "600"
                                            }}
                                        >
                                            {h.abierta ? "Abierta" : "Cerrada"}
                                        </span>
                                    </td>

                                    <td data-label="Cajero">
                                        {h.usuario_nombre || "-"}
                                    </td>

                                    <td data-label="Cerrada por">
                                        {h.cerrada_por_nombre || "-"}
                                    </td>

                                    <td
                                        data-label="Esperado"
                                        style={{
                                            color: "#4ade80",
                                            fontWeight: "600"
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: ".4rem"
                                            }}
                                        >
                                            <Tooltip
                                                text={`Total vendido: ${formatoMoneda(h.total_vendido || 0)} | ${h.cantidad_ventas || 0} ventas`}
                                            >
                                                <span>
                                                    {formatoMoneda(h.monto_esperado || 0)}
                                                </span>
                                            </Tooltip>

                                            {Number(h.movimientos_pendientes_autorizacion || 0) > 0 && (
                                                <Tooltip
                                                    text={`${h.movimientos_pendientes_autorizacion} ${Number(h.movimientos_pendientes_autorizacion) === 1
                                                        ? "movimiento pendiente de autorización"
                                                        : "movimientos pendientes de autorización"
                                                        }`}
                                                >
                                                    <span
                                                        style={{
                                                            background: "#f59e0b",
                                                            color: "white",
                                                            fontSize: ".85rem",
                                                            whiteSpace: "nowrap",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            paddingLeft: ".2rem",
                                                            paddingRight: ".2rem",
                                                            borderRadius: ".2rem"
                                                        }}
                                                    >
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            width={13}
                                                            fill="currentColor"
                                                            viewBox="0 0 640 640"
                                                        >
                                                            <path d="M320 64C334.7 64 348.2 72.1 355.2 85L571.2 485C577.9 497.4 577.6 512.4 570.4 524.5C563.2 536.6 550.1 544 536 544L104 544C89.9 544 76.8 536.6 69.6 524.5C62.4 512.4 62.1 497.4 68.8 485L284.8 85C291.8 72.1 305.3 64 320 64zM320 416C302.3 416 288 430.3 288 448C288 465.7 302.3 480 320 480C337.7 480 352 465.7 352 448C352 430.3 337.7 416 319.9 416zM320 224C301.8 224 287.3 239.5 288.6 257.7L296 361.7C296.9 374.2 307.4 384 319.9 384C332.5 384 342.9 374.3 343.8 361.7L351.2 257.7C352.5 239.5 338.1 224 319.8 224z" />
                                                        </svg>
                                                        {" "}
                                                        {h.movimientos_pendientes_autorizacion}
                                                    </span>
                                                </Tooltip>
                                            )}
                                        </div>
                                    </td>

                                    <td data-label="Contado">
                                        {h.monto_contado !== null
                                            ? formatoMoneda(h.monto_contado)
                                            : "-"}
                                    </td>

                                    <td
                                        data-label="Diferencia"
                                        style={{
                                            color: Number(h.diferencia || 0) === 0
                                                ? "#4ade80"
                                                : "#f87171",
                                            fontWeight: "600"
                                        }}
                                    >
                                        {h.diferencia !== null
                                            ? formatoMoneda(h.diferencia)
                                            : "-"}
                                    </td>

                                </tr>

                            ))

                        ) : !loading ? (

                            <tr className="tabla-fila-estado">
                                <td colSpan="10" className="tabla-celda-vacia">
                                    No se encontraron sesiones
                                </td>
                            </tr>

                        ) : (

                            <tr className="tabla-fila-estado">
                                <td colSpan="10" className="tabla-celda-vacia">
                                    <span className="loader-card"></span>
                                </td>
                            </tr>

                        )}

                    </tbody>

                </table>

            </div>



            <Paginacion
                pagina={pagina}
                setPagina={setPagina}
                porPagina={porPagina}
                setPorPagina={setPorPagina}
                total={totalSesiones}
            />

            <VerSesionModal
                mostrar={mostrarVerSesion}
                sesion={mostrarVerSesion}
                mostrarVerSesion={mostrarVerSesion}
                setMostrarVerSesion={setMostrarVerSesion}
                cajasConfig={cajasConfig}
                setToast={setToast}
                /* permisos={permisos} */
                empresaCache={empresa}
                onClose={() => setMostrarVerSesion(false)}

            />

            <Toast
                visible={toast.visible}
                type={toast.type}
                msg={toast.msg}
            />


        </div>
    );
}