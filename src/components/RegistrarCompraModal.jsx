import { useEffect, useState, useRef, useMemo } from "react";
import "../styles/registrar-compra.css";
import { inputStyles, capitalizarCadaPalabra, formatoMoneda, formatearStock, tiempoRelativo, formatearFechaHora } from "../hooks/Helper";
/* import Tooltip from "../components/Tooltip"; */
import { createPortal } from "react-dom";
import API, { apiFetch } from "../config/apiClient";
import AgregarProductosModal from "../components/AgregarProductosModal";
import useModalDismiss from "../hooks/useModalDismiss";
import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";

export default function RegistrarCompraModal({
    mostrar,
    suplidores,
    suplidor = null,
    permisos,
    empresaCache,
    mostrarVerSuplidor,
    setMostrarRegistrarCompra,
    mostrarRegistrarCompra,
    setMostrarVerSuplidor,
    setToast,
    onClose,
    cajasConfig
}) {

    const thStyle = {
        padding: "5px",
        textAlign: "left",
        borderBottom: "1px solid #ddd",
        background: "#f8f9fa",
        fontWeight: 600
    };

    const tdStyle = {
        padding: "5px",
        borderBottom: "1px solid #eee"
    };

    const puedeAgregarProducto = permisos.includes("productos.crear");

    const [suplidorId, setSuplidorId] = useState("");
    const [cantidad, setCantidad] = useState("");
    const [costo, setCosto] = useState("");
    const [factura, setFactura] = useState("");

    const [busqueda, setBusqueda] = useState("");
    const [productos, setProductos] = useState([]);
    const [mostrarProductos, setMostrarProductos] =
        useState(false);

    const [graficaCompras, setGraficaCompras] =
        useState([]);

    const [calcularAutomaticamente, setCalcularAutomaticamente] = useState(true);


    const productosRef = useRef(null);

    const [precioVenta, setPrecioVenta] = useState("");
    const [margen, setMargen] = useState("");

    const [productoSeleccionado, setProductoSeleccionado] =
        useState(null);

    const [detalleCompra, setDetalleCompra] = useState([]);


    const [productoId, setProductoId] =
        useState("");

    const [mostrarAgregarProducto, setMostrarAgregarProducto] = useState(false);
    const [loaderAgregarProducto, setLoaderAgregarProducto] = useState(false);
    const contenidoRef = useRef(null);
    const esPWA = useEsPWA();
    useBloqueoModal(mostrar);

    const cerrarModal = useModalDismiss(
            mostrar && !!suplidor,
            onClose,
            contenidoRef
        );

    useEffect(() => {

        if (!mostrar) return;

        setSuplidorId(
            suplidor?.id || ""
        );

    }, [
        mostrar,
        suplidor
    ]);

    useEffect(() => {
        if (!mostrarProductos) return;

        const cargarProductos = async () => {
            try {
                const parametros = new URLSearchParams({
                    pagina: "1",
                    por_pagina: "50",
                    busqueda
                });

                const response = await apiFetch(
                    `${API}/productos?${parametros.toString()}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "No se pudieron cargar los productos"
                    );
                }

                setProductos(data.productos || []);
                console.log(data.productos);

            } catch (error) {
                console.error("ERROR CARGANDO PRODUCTOS:", error);
                setProductos([]);
            }
        };

        const timer = setTimeout(cargarProductos, 250);

        return () => clearTimeout(timer);
    }, [busqueda, mostrarProductos]);

    useEffect(() => {
        function handleClickOutside(e) {
            if (
                productosRef.current &&
                !productosRef.current.contains(e.target)
            ) {
                setMostrarProductos(false);
            }
        }

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    function agregarProducto() {
        if (!productoSeleccionado) {
            setToast({ msg: "Seleccione un producto", type: "error" });
            return;
        }

        if (!cantidad || Number(cantidad) <= 0) {
            setToast({ msg: "Ingrese una cantidad válida", type: "error" });
            return;
        }

        if (costo === "" || Number(costo) < 0) {
            setToast({ msg: "Ingrese un costo válido", type: "error" });
            return;
        }

        if (precioFinal === "" || !Number.isFinite(Number(precioFinal))) {
            setToast({ msg: "Ingrese un precio de venta válido", type: "error" });
            return;
        }

        setDetalleCompra(prev => [
            {
                producto_id: productoSeleccionado.id,
                nombre: productoSeleccionado.nombre,
                codigo: productoSeleccionado.es_balanza
                    ? productoSeleccionado.codigo_balanza
                    : productoSeleccionado.codigo_barras ||
                    productoSeleccionado.codigo_interno,
                cantidad: Number(cantidad),
                unidad_nombre: productoSeleccionado.unidad_nombre,
                costo: Number(costo),
                margen: Number(margen),
                precio_venta: Number(precioFinal),
                subtotal: Number(cantidad) * Number(costo)
            },
            ...prev
        ]);

        setProductoSeleccionado(null);
        setBusqueda("");
        setCantidad("");
        setCosto("");
        setMargen("");
        setPrecioVenta("");
    }


    const totalCompra =
        detalleCompra.reduce(
            (acc, item) =>
                acc + Number(item.subtotal || 0),
            0
        );


    async function registrarCompra() {
        try {
            if (!suplidorId) {
                setToast({
                    msg: "Seleccione un suplidor",
                    type: "error",
                    visible: true
                });
                return;
            }

            if (!detalleCompra.length) {
                setToast({
                    msg: "Debe agregar al menos un producto",
                    type: "error",
                    visible: true
                });
                return;
            }

            const suplidorSeleccionado = suplidores.find(
                s => s.id === suplidorId
            );

            if (!suplidorSeleccionado) {
                setToast({
                    msg: "El suplidor seleccionado no existe",
                    type: "error",
                    visible: true
                });
                return;
            }

            const subtotal = detalleCompra.reduce(
                (acc, item) => acc + Number(item.subtotal || 0),
                0
            );

            const compra = {
                suplidor_id: suplidorId,
                nombre_suplidor: suplidorSeleccionado.nombre,
                factura: factura || null,
                subtotal,
                total: subtotal,
                detalles: detalleCompra.map(item => ({
                    producto_id: item.producto_id,
                    cantidad: Number(item.cantidad),
                    costo: Number(item.costo),
                    precio_venta: Number(item.precio_venta),
                    margen: item.margen !== null && item.margen !== undefined
                        ? Number(item.margen)
                        : null,
                    subtotal: Number(item.subtotal)
                }))
            };

            const response = await apiFetch(`${API}/compras`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(compra)
            });

            const data = await response.json();

            if (!response.ok || !data.ok) {
                throw new Error(
                    data.detail ||
                    data.message ||
                    "No se pudo registrar la compra"
                );
            }

            setToast({
                msg: "Compra registrada correctamente",
                type: "success",
                visible: true
            });

            setDetalleCompra([]);
            setFactura("");

            if (!suplidor?.id) {
                setSuplidorId("");
            }

            setMostrarRegistrarCompra(false);

        } catch (error) {
            console.error("ERROR REGISTRANDO COMPRA:", error);

            setToast({
                msg: error.message || "Error al registrar la compra",
                type: "error",
                visible: true
            });
        }
    }



    const precioCalculado = useMemo(() => {
        const costoNum = Number(costo);
        const margenNum = Number(margen);

        if (
            costo === "" ||
            margen === "" ||
            !Number.isFinite(costoNum) ||
            !Number.isFinite(margenNum) ||
            costoNum <= 0 ||
            margenNum < 0
        ) {
            return "";
        }

        return (costoNum * (1 + margenNum / 100)).toFixed(2);
    }, [costo, margen]);

    const precioFinal = calcularAutomaticamente
        ? precioCalculado
        : precioVenta;


    function agregarProducto() {

        if (!productoSeleccionado) {
            setToast({
                msg: "Seleccione un producto",
                type: "error"
            });
            return;
        }

        if (!cantidad || Number(cantidad) <= 0) {
            setToast({
                msg: "Ingrese una cantidad válida",
                type: "error"
            });
            return;
        }

        if (costo === "" || !Number.isFinite(Number(costo)) || Number(costo) < 0) {
            setToast({
                msg: "Ingrese un costo válido",
                type: "error"
            });
            return;
        }

        if (
            precioFinal === "" ||
            !Number.isFinite(Number(precioFinal)) ||
            Number(precioFinal) < 0
        ) {
            setToast({
                msg: "Ingrese un precio de venta válido",
                type: "error"
            });
            return;
        }

        if (calcularAutomaticamente && (margen === "" || Number(margen) < 0)) {
            setToast({
                msg: "Ingrese un margen válido",
                type: "error"
            });
            return;
        }

        setDetalleCompra(prev => [
            {
                producto_id: productoSeleccionado.id,
                nombre: productoSeleccionado.nombre,
                codigo: productoSeleccionado.es_balanza
                    ? productoSeleccionado.codigo_balanza
                    : productoSeleccionado.codigo_barras ||
                    productoSeleccionado.codigo_interno,
                cantidad: Number(cantidad),
                unidad_nombre: productoSeleccionado.unidad_nombre,
                costo: Number(costo),
                margen: calcularAutomaticamente ? Number(margen) : null,
                precio_venta: Number(precioFinal),
                subtotal: Number(cantidad) * Number(costo)
            },
            ...prev
        ]);

        setProductoSeleccionado(null);
        setBusqueda("");
        setCantidad("");
        setCosto("");
        setMargen("");
        setPrecioVenta("");
    }

    const agregarProductos = async (data) => {

        if (loaderAgregarProducto) return
        setLoaderAgregarProducto(true)

        const listaProductos = Array.isArray(data) ? data : [data];
        let registrados = 0;

        for (const prod of listaProductos) {
            const res = await window.productos.registrar({
                nombre: prod.nombre,
                es_balanza: prod.es_balanza,
                codigo_barra: !prod.es_balanza ? (prod.codigo_barra || null) : null,
                codigo_balanza: prod.es_balanza ? (prod.codigo_balanza || null) : null,
                precio: Number(prod.precio) || 0,
                margen: Number(prod.margen) || 0,
                costo: Number(prod.costo) || 0,
                stock: Number(prod.stock) || 0,
                stock_minimo: Number(prod.stock_alerta) || 0,
                itbis: Number(prod.itbis) || 0,
                unidad_id: prod.unidad_id
            });

            if (res?.ok && res?.data) {
                registrados++;
            }
            console.log(res)
            console.log(res?.data)
        }

        setToast({
            msg: `Se registraron ${registrados} producto(s)`,
            type: "success",
            visible: true
        });

        setTimeout(() => {
            setToast((t) => ({ ...t, visible: false }));
        }, 4000);


        setMostrarAgregarProducto(false)
        setLoaderAgregarProducto(false)
    };




    if (!mostrar) return null;
    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>


            <div className="blur-contenedor"
                ref={contenidoRef}
                style={{
                    maxWidth: "950px",

                }}
            >
                <div className="blur-encabezado">
                    <h2>Registrar compra</h2>
                    <button className="boton-cerrar" onClick={() => {
                        cerrarModal()
                    }} title="Cerrar">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>

                <div className="contenido-scroll">
                    <div className="cuerpo" style={{ display: "flex", flexDirection: "column", paddingLeft: ".5rem", paddingRight: ".5rem" }}>
                        <div
                            className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15,
                                marginTop: 10
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5
                                }}
                            >
                                Suplidor
                            </label>

                            <select
                                className="input-field-two nombre-input"
                                style={{ width: "100%" }}
                                value={suplidorId}
                                onChange={(e) =>
                                    setSuplidorId(e.target.value)
                                }
                            >
                                <option value="">
                                    Seleccionar suplidor
                                </option>

                                {
                                    suplidores.map((s) => (
                                        <option
                                            key={s.id}
                                            value={s.id}
                                        >
                                            {s.nombre}
                                        </option>
                                    ))
                                }
                            </select>
                        </div>

                        <div className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15

                            }}>
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5
                                }}
                            >
                                Número de factura (opcional)
                            </label>
                            <input
                                type="number"
                                min="1"
                                style={{ width: "100%" }}
                                className="input-field-two nombre-input"
                                value={
                                    factura
                                }
                                onChange={e =>
                                    setFactura(
                                        e.target
                                            .value
                                    )
                                }
                            />

                        </div>

                        <div
                            ref={productosRef}
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,

                                position: "relative",
                                width: "100%"
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5
                                }}
                            >
                                Producto
                            </label>
                            <input
                                value={
                                    productoSeleccionado
                                        ? productoSeleccionado.nombre
                                        : busqueda
                                }

                                className="input-field-two nombre-input"
                                style={{ width: "100%" }}
                                onFocus={() => setMostrarProductos(true)}
                                onChange={(e) => {
                                    setProductoSeleccionado(null);
                                    setBusqueda(e.target.value);
                                    setMostrarProductos(true);
                                }}
                            />

                            {mostrarProductos && (
                                <div
                                    className="autocomplete-productos"
                                    style={{
                                        position: "absolute",
                                        top: "calc(100% + 1px)",
                                        left: 0,
                                        right: 0,
                                        zIndex: 9999
                                    }}
                                >
                                    <div className="autocomplete-lista">
                                        {productos.map((producto) => (
                                            <div
                                                key={producto.id}
                                                className="autocomplete-item"
                                                onClick={() => {
                                                    setProductoSeleccionado(producto);
                                                    setBusqueda(producto.nombre);
                                                    setCosto(String(producto.costo_unitario || ""));
                                                    setPrecioVenta(String(producto.precio_venta || ""));
                                                    setMargen(String(producto.margen || ""));
                                                    setMostrarProductos(false);
                                                }}
                                            >
                                                <strong>{producto.es_balanza
                                                    ? producto.codigo_balanza
                                                    : producto.codigo_barras || producto.codigo_interno}</strong>
                                                <span style={{ display: "flex", justifyContent: "space-between" }}><span>{producto.nombre}</span> <span>{formatearStock(producto.stock, producto.permitir_decimal, producto.es_balanza)}</span></span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"

                            style={{ marginTop: 8, background: "transparent", border: 0, padding: 0, width: "auto", textAlign: "left", justifyContent: "left", color: "var(--card)" }}
                            onClick={() => setMostrarAgregarProducto(true)}
                        >
                            + Agregar producto nuevo
                        </button>


                        <div className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15,
                                marginTop: 15

                            }}>
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5
                                }}
                            >
                                Cantidad
                            </label>
                            <input
                                type="number"
                                min="1"
                                style={{ width: "100%" }}
                                className="input-field-two nombre-input"
                                value={
                                    cantidad
                                }
                                onChange={e =>
                                    setCantidad(
                                        e.target
                                            .value
                                    )
                                }
                            />

                        </div>
                        <div className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,

                            }}>
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5
                                }}
                            >
                                Costo
                            </label>
                            <input
                                type="number"
                                min="0"
                                className="input-field-two nombre-input"
                                style={{ width: "100%" }}
                                value={costo}
                                onChange={e =>
                                    setCosto(
                                        e.target
                                            .value
                                    )
                                }
                            />

                        </div>

                        <div className="input-two" style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: 7,
                            marginTop: 15,

                        }}>
                            <label className="input-label-two label-factor">
                                Margen de ganancias (%)
                            </label>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="input-field-two nombre-input"
                                style={{ width: "100%" }}
                                value={margen}
                                onChange={e => setMargen(e.target.value)}
                            />
                        </div>

                        <label style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            margin: 0,
                            marginTop: 10,
                            marginBottom: 15,
                            cursor: "pointer"
                        }}>
                            <input
                                style={{ margin: 0 }}
                                type="checkbox"
                                checked={calcularAutomaticamente}
                                onChange={(e) => setCalcularAutomaticamente(e.target.checked)}
                            />
                            Calcular precio de venta automáticamente
                        </label>


                        <div className="input-two" style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: 7,

                        }}>



                            <label className="input-label-two label-factor">
                                Nuevo precio de venta
                            </label>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="input-field-two nombre-input"
                                style={{
                                    width: "100%",
                                    opacity: calcularAutomaticamente ? 0.75 : 1
                                }}
                                value={
                                    calcularAutomaticamente
                                        ? precioCalculado
                                        : precioVenta
                                }
                                readOnly={calcularAutomaticamente}
                                onChange={(e) => setPrecioVenta(e.target.value)}
                                placeholder="Ingrese el precio de venta"
                            />

                            {calcularAutomaticamente && (
                                <small style={{ color: "var(--text-secondary)" }}>
                                    Precio calculado según el costo y el margen de ganancias.
                                </small>
                            )}

                        </div>



                        {
                            detalleCompra.length > 0 && (

                                <div className="compra-tabla-contenedor">
                                    <table className="tabla-dashboard tabla-dashboard--ventas tabla-dashboard--movil-cards compra-tabla">
                                        <thead>
                                            <tr>
                                                <th>Código</th>
                                                <th>Producto</th>
                                                <th>Cantidad</th>
                                                <th>Costo</th>
                                                <th>Precio venta</th>
                                                <th>Total</th>
                                                <th></th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {detalleCompra.length === 0 ? (
                                                <tr className="tabla-fila-estado">
                                                    <td colSpan="7" className="tabla-celda-vacia">
                                                        <div>
                                                            <strong>No hay productos</strong>
                                                            <span>No se han agregado productos a la compra.</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : (
                                                detalleCompra.map((item, index) => (
                                                    <tr key={index}>
                                                        <td data-label="Código">
                                                            {item.codigo}
                                                        </td>

                                                        <td data-label="Producto" className="compra-tabla-producto">
                                                            {item.nombre}
                                                        </td>

                                                        <td data-label="Cantidad">
                                                            {item.cantidad} {item.unidad_nombre}
                                                        </td>

                                                        <td data-label="Costo">
                                                            {formatoMoneda(item.costo)}
                                                        </td>

                                                        <td data-label="Precio venta">
                                                            {formatoMoneda(item.precio_venta)}
                                                        </td>

                                                        <td data-label="Total" className="compra-tabla-total">
                                                            {formatoMoneda(item.subtotal)}
                                                        </td>

                                                        <td data-label="Acción">
                                                            <button
                                                                type="button"
                                                                className="compra-tabla-eliminar"
                                                                onClick={() =>
                                                                    setDetalleCompra(prev =>
                                                                        prev.filter((_, i) => i !== index)
                                                                    )
                                                                }
                                                            >
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    viewBox="0 0 640 640"
                                                                    width={18}
                                                                    fill="var(--error)"
                                                                >
                                                                    <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                                                                </svg>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>

                                        <tfoot>
                                            <tr>
                                                <td colSpan="5" className="compra-tabla-total-label">
                                                    Total:
                                                </td>

                                                <td className="compra-tabla-total-general">
                                                    {formatoMoneda(totalCompra)}
                                                </td>

                                                <td></td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                            )
                        }


                    </div>

                </div>

                <div className="acciones" style={{ padding: "0 .5rem" }}>

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginTop: 15
                        }}
                    >
                        <button
                            type="button"
                            className="boton-general"
                            style={{ marginTop: 0 }}
                            onClick={agregarProducto}
                        >
                            Agregar producto
                        </button>
                    </div>
                    {
                        detalleCompra.length > 0 && (
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    marginTop: 0
                                }}
                            >
                                <button
                                    type="button"
                                    className="boton-general"
                                    onClick={registrarCompra}
                                >
                                    Registrar compra
                                </button>
                            </div>
                        )
                    }
                </div>

                {createPortal(
                    <AgregarProductosModal
                        mostrar={mostrarAgregarProducto}
                        loader={loaderAgregarProducto}
                        onSubmit={agregarProductos}
                        empresaCache={empresaCache}
                        onClose={() => setMostrarAgregarProducto(false)}
                        puedeAgregarProducto={puedeAgregarProducto}
                        permisos={permisos}
                    />,
                    document.body
                )}

            </div>


        </div>,
        document.body
    )
}