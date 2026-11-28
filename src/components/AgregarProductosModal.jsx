import { useEffect, useState, useMemo, useRef } from "react";
import "../styles/agregar-productos.css";
import { inputStyles, capitalizarCadaPalabra, primeraMayuscula, formatearStock } from "../hooks/Helper";
import EscanerCodigoBarras from "../components/EscanerCodigoBarras";
function AgregarProductosModal({
    mostrar,
    onClose,
    empresaCache,
    loader,
    onSubmit,
    puedeAgregarProducto = true,
    unidades = []
}) {

    const [esBalanza, setEsBalanza] = useState(false);

    const [codigoBarra, setCodigoBarra] = useState("");
    const [codigoBalanza, setCodigoBalanza] = useState("");

    const [unidadId, setUnidadId] = useState("");
    const [nombre, setNombre] = useState("");
    const [precio, setPrecio] = useState("");
    const [costo, setCosto] = useState("");
    const [margen, setMargen] = useState("");
    const [stock, setStock] = useState("");
    const [itbis, setItbis] = useState("");
    const [itbisCustom, setItbisCustom] = useState("");
    const [stockAlerta, setStockAlerta] = useState("");
    const [codigoInterno, setCodigoInterno] = useState("");
    const [error, setError] = useState("");
    const [tabActiva, setTabActiva] = useState("registrar");

    const [calcularPrecioAutomaticamente, setCalcularPrecioAutomaticamente] = useState(false);

    const inputRef = useRef(null);

    const [productosTemp, setProductosTemp] = useState([]);

    const [mostrarEscaner, setMostrarEscaner] = useState(false);


    useEffect(() => {
        if (!mostrar) return;
        if (!puedeAgregarProducto) return;

        const handleEsc = (e) => {
            if (e.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", handleEsc);

        return () => {
            window.removeEventListener("keydown", handleEsc);
        };
    }, [mostrar, onClose]);

    const formularioValido = useMemo(() => {
        if (
            !nombre.trim() ||
            (!calcularPrecioAutomaticamente && !precio.trim()) ||
            !margen.trim() ||
            !costo.trim() ||
            !unidadId ||
            !itbis ||
            (itbis === "custom" && !itbisCustom.trim())
        ) {
            return false;
        }

        /*     if (esBalanza) {
              if (!codigoBalanza.trim()) return false;
            } else {
              if (!codigoBarra.trim()) return false;
            } */

        return true;
    }, [
        nombre,
        precio,
        costo,
        margen,
        /* stockAlerta, */
        unidadId,
        itbis,
        itbisCustom,
        /* esBalanza,
        codigoBarra,
        codigoBalanza */
    ]);

    const precioCalculado = useMemo(() => {
        const costoNum = Number(costo);
        const margenNum = Number(margen);

        if (
            costo === "" ||
            margen === "" ||
            !Number.isFinite(costoNum) ||
            !Number.isFinite(margenNum) ||
            costoNum <= 0 ||
            margenNum < 0 ||
            margenNum >= 100
        ) {
            return "";
        }

        return (costoNum * (1 + margenNum / 100)).toFixed(2);
    }, [costo, margen]);

    const handleEliminar = (index) => {
        setProductosTemp((prev) => prev.filter((_, i) => i !== index));
    };

    const resetFields = () => {
        setCodigoBarra("");
        setCodigoBalanza("");
        setNombre("");
        setPrecio("");
        setCosto("");
        setMargen("");
        setStock("");
        setStockAlerta("");
        setItbis("");
        setItbisCustom("");
        setUnidadId("");

        setTimeout(() => {
            inputRef.current?.focus();
        }, 0);
    };

    const handleAgregar = (e) => {



        e.preventDefault();

        if (loader) return

        if (!formularioValido) return;

        const itbisFinal =
            itbis === "custom"
                ? parseFloat(itbisCustom || 0) / 100
                : parseFloat(itbis || 0);

        const unidadSeleccionada = unidades.find(
            (u) => String(u.id) === String(unidadId)
        );



        const nuevoProducto = {
            nombre: nombre?.trim() || "",
            es_balanza: esBalanza,

            codigo_barra: !esBalanza && codigoBarra ? codigoBarra.trim() : null,
            codigo_balanza: esBalanza && codigoBalanza ? codigoBalanza.trim() : null,

            precio: calcularPrecioAutomaticamente
                ? Number(precioCalculado) || 0
                : Number(precio) || 0,
            costo: Number(costo) || 0,
            margen: Number(margen) || 0,
            stock: Number(stock) || 0,
            stock_alerta: Number(stockAlerta) || 0,
            permitir_decimal: Boolean(unidadSeleccionada?.permitir_decimal),

            itbis: Number(itbisFinal) || 0,

            unidad_id: unidadId,
            unidad_nombre: unidadSeleccionada?.nombre || "-"
        };
        setProductosTemp((prev) => [nuevoProducto, ...prev]);
        resetFields();
    };

    const handleEnviarTodos = async () => {
        if (productosTemp.length === 0) return;
        if (loader) return

        if (typeof onSubmit === "function") {
            await onSubmit(productosTemp);
            setProductosTemp([]);
            setTabActiva("registrar");
        }
    };

    const handleGenerarCodigoInterno = async () => {
        try {
            setError("");

            const res = await window.productos.generarCodigoInterno();

            if (!res?.ok) {
                setError(res?.message || "No se pudo generar el código interno");
                return;
            }

            setCodigoBarra(res.codigoInterno);
        } catch {
            setError("Error inesperado al generar el código interno");
        }
    };

    const puedeAgregarStock = true

    const handleCodigoDetectado = (codigo) => {
        setCodigoBarra(codigo);
        setMostrarEscaner(false);
    };

    if (!mostrar) return null;

    return (
        <div className="blur" style={{ overflow: "hidden" }}>
            <div
                style={{
                    maxWidth: "950px",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column"
                }}
            >
                <div className="blur-contenedor " style={{ maxWidth: "950px", paddingLeft: ".2rem", paddingRight: ".2rem" }}


                >
                    <div className="blur-encabezado" style={{ paddingLeft: "0.5rem", paddingRight: "0.5rem" }}>
                        <h2>
                            {tabActiva === "registrar"
                                ? "Registrar productos"
                                : "Productos agregados"}
                        </h2>

                        <button onClick={onClose}>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                                <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                            </svg>
                        </button>
                    </div>

                    <div>
                        <div className="tabs" style={{ marginTop: "0.5rem", paddingLeft: "0.5rem", paddingRight: "0.5rem" }}>
                            <button
                                className={`tab-agregar-productos ${tabActiva === "registrar" ? "activo" : ""}`}
                                onClick={() => setTabActiva("registrar")}
                            >
                                Registrar producto
                            </button>

                            <button
                                className={`tab-agregar-productos ${tabActiva === "agregados" ? "activo" : ""}`}
                                onClick={() => setTabActiva("agregados")}
                            >
                                Productos agregados ({productosTemp.length})
                            </button>
                        </div>
                    </div>

                    <div className="contenido-scroll">
                        {tabActiva === "registrar" && (
                            <form
                                id="form-agregar-producto"
                                onSubmit={handleAgregar}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAgregar(e);
                                    }
                                }}

                                autoComplete="off"
                                noValidate
                                style={{
                                    marginTop: "0.5rem",
                                    display: "flex",
                                    flexDirection: "column",
                                    paddingBottom: "1rem",
                                    marginLeft: "1rem",
                                    marginRight: "1rem"
                                }}
                            >
                                <div className="registrar-productos-form" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", width: "100%" }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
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
                                                Tipo de producto
                                            </label>

                                            <select
                                                value={esBalanza ? "balanza" : "normal"}
                                                onChange={(e) => {
                                                    const value = e.target.value === "balanza";
                                                    setEsBalanza(value);
                                                    setCodigoBarra("");
                                                    setCodigoBalanza("");
                                                }}
                                                className="input-field-two unidad-input"
                                                style={inputStyles.base}
                                            >
                                                <option value="normal">Producto normal</option>
                                                {empresaCache.uso_balanza
                                                    && (<option value="balanza" disabled={!empresaCache.uso_balanza}>
                                                        Producto de balanza
                                                    </option>)
                                                }
                                            </select>
                                        </div>

                                        {!esBalanza ? (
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
                                                    Código de barra
                                                </label>

                                                <input
                                                    ref={inputRef}
                                                    className="input-field-two nombre-input"
                                                    type="text"
                                                    value={codigoBarra}
                                                    onChange={(e) => setCodigoBarra(e.target.value.toUpperCase())}
                                                    style={inputStyles.base}
                                                    required
                                                />

                                                <div style={{ display: "flex", gap: "8px", width: "100%" }}>
                                                    <input
                                                        ref={inputRef}
                                                        className="input-field-two nombre-input"
                                                        type="text"
                                                        value={codigoBarra}
                                                        onChange={(e) => setCodigoBarra(e.target.value.toUpperCase())}
                                                        style={{ ...inputStyles.base, flex: 1, minWidth: 0 }}
                                                        required
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => setMostrarEscaner(true)}
                                                        title="Escanear código de barras"
                                                        style={{
                                                            border: "none",
                                                            borderRadius: "8px",
                                                            padding: "0 15px",
                                                            background: "#152530",
                                                            color: "white",
                                                            cursor: "pointer",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center"
                                                        }}
                                                    >
                                                        <svg viewBox="0 0 24 24" width="23" height="23" fill="none"
                                                            stroke="currentColor" strokeWidth="2">
                                                            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                                                            <path d="M7 8v8M10 8v8M13 8v8M16 8v8" />
                                                        </svg>
                                                    </button>
                                                </div>
                                                {/* <button className="generar-codigo-interno-boton" onClick={handleGenerarCodigoInterno}>Generar código interno</button> */}
                                            </div>
                                        ) : (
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
                                                    Código de balanza
                                                </label>

                                                <input
                                                    ref={inputRef}
                                                    className="input-field-two nombre-input"
                                                    type="text"
                                                    value={codigoBalanza}
                                                    onChange={(e) => {
                                                        const val = e.target.value.replace(/\D/g, "");
                                                        setCodigoBalanza(val);
                                                    }}
                                                    style={inputStyles.base}
                                                    required
                                                />
                                            </div>
                                        )}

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
                                                Nombre
                                            </label>

                                            <input
                                                className="input-field-two nombre-input"
                                                type="text"
                                                value={nombre}
                                                onChange={(e) => {
                                                    const val = primeraMayuscula(e.target.value);
                                                    setNombre(val);
                                                }}
                                                style={inputStyles.base}
                                                required
                                            />
                                        </div>

                                        <div
                                            className="input-two"
                                            style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems: "flex-start",
                                                gap: 7,
                                                margenButtom: 30,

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
                                                Margen de ganancias
                                            </label>

                                            <input
                                                className="input-field-two nombre-input"
                                                type="text"
                                                inputMode="decimal"
                                                value={margen}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (!/^\d*(\.\d{0,2})?$/.test(val)) return;
                                                    setMargen(val);
                                                }}
                                                style={inputStyles.base}
                                                required
                                            />
                                        </div>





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
                                                Costo de compra
                                            </label>

                                            <input
                                                className="input-field-two nombre-input"
                                                type="text"
                                                inputMode="decimal"
                                                value={costo}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (!/^\d*(\.\d{0,2})?$/.test(val)) return;
                                                    setCosto(val);
                                                }}
                                                style={inputStyles.base}
                                                required
                                            />
                                        </div>

                                        {esBalanza && (
                                            <div
                                                style={{
                                                    marginTop: "0.5rem",
                                                    marginBottom: "0.8rem",
                                                    padding: "0.8rem",
                                                    borderRadius: "0.6rem",
                                                    backgroundColor: "#f5f5f5",
                                                    fontSize: "0.92rem",
                                                    color: "#444"
                                                }}
                                            >
                                                Este producto se registrará como producto de balanza.
                                            </div>
                                        )}


                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div
                                            className="input-two input-stock-movil"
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
                                                    gap: 5,
                                                    color: !puedeAgregarStock && "gray"
                                                }}
                                            >
                                                Stock
                                            </label>

                                            <input
                                                className="input-field-two"
                                                type="text"
                                                inputMode="decimal"
                                                disabled={!puedeAgregarStock}
                                                value={stock}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (!/^\d*(\.\d{0,4})?$/.test(val)) return;
                                                    setStock(val);
                                                }}
                                                style={{ border: !puedeAgregarStock && "2px solid gray", ...inputStyles.base }}
                                                required
                                            />
                                            {!puedeAgregarStock && (
                                                <span style={{ color: "var(--error)", fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "5px", fill: "currentColor" }}>
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={18}><path d="M256 160L256 224L384 224L384 160C384 124.7 355.3 96 320 96C284.7 96 256 124.7 256 160zM192 224L192 160C192 89.3 249.3 32 320 32C390.7 32 448 89.3 448 160L448 224C483.3 224 512 252.7 512 288L512 512C512 547.3 483.3 576 448 576L192 576C156.7 576 128 547.3 128 512L128 288C128 252.7 156.7 224 192 224z" /></svg>
                                                    No tiene permiso para agregar stock

                                                </span>
                                            )
                                            }
                                        </div>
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
                                                Stock de alerta
                                            </label>

                                            <input
                                                className="input-field-two nombre-input"
                                                type="text"
                                                inputMode="decimal"
                                                value={stockAlerta}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (!/^\d*(\.\d{0,4})?$/.test(val)) return;
                                                    setStockAlerta(val);
                                                }}
                                                style={inputStyles.base}
                                                required
                                            />
                                        </div>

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
                                                ITBIS
                                            </label>

                                            <select
                                                value={itbis}
                                                style={inputStyles.base}
                                                className="input-field-two unidad-input"
                                                onChange={(e) => setItbis(e.target.value)}
                                            >
                                                <option value="" disabled>
                                                    Selecciona el ITBIS del producto
                                                </option>
                                                <option value="0">0%</option>
                                                <option value="0.18">18%</option>
                                                <option value="0.16">16%</option>
                                                <option value="custom">Otro</option>
                                            </select>

                                            {itbis === "custom" && (
                                                <input
                                                    className="input-field-two unidad-input"
                                                    type="text"
                                                    value={itbisCustom}
                                                    placeholder="Ej: 10 para 10%"
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (!/^\d*(\.\d{0,2})?$/.test(val)) return;
                                                        setItbisCustom(val);
                                                    }}
                                                    style={inputStyles.base}
                                                />
                                            )}
                                        </div>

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
                                                Unidad
                                            </label>

                                            <select
                                                className="input-field-two unidad-input"
                                                value={unidadId}
                                                onChange={(e) => setUnidadId(e.target.value)}
                                                style={inputStyles.base}
                                            >
                                                <option value="" disabled>
                                                    Seleccionar unidad
                                                </option>

                                                {unidades.map((u) => (
                                                    <option key={u.id} value={u.id}>
                                                        {u.nombre}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div
                                            className="input-two"
                                            style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems: "flex-start",
                                                gap: 7,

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
                                                Precio de venta
                                            </label>

                                            <input
                                                className="input-field-two nombre-input"
                                                type="text"
                                                inputMode="decimal"
                                                value={calcularPrecioAutomaticamente ? precioCalculado : precio}
                                                disabled={calcularPrecioAutomaticamente}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (!/^\d*(\.\d{0,2})?$/.test(val)) return;
                                                    setPrecio(val);
                                                }}
                                                style={inputStyles.base}
                                                required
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
                                                style={{ margin: 0, }}
                                                type="checkbox"
                                                checked={calcularPrecioAutomaticamente}
                                                onChange={(e) => setCalcularPrecioAutomaticamente(e.target.checked)}
                                            />
                                            Calcular precio de venta automáticamente
                                        </label>




                                    </div>


                                </div>



                            </form>
                        )}

                        {tabActiva === "agregados" &&
                            (productosTemp.length > 0 ? (
                                <div className="productos-agregados-contenedor">
                                    <table className="roles-tabla-config tabla-productos-agregados">
                                        <thead>
                                            <tr>
                                                <th>Tipo</th>
                                                <th>Código</th>
                                                <th>Nombre</th>
                                                <th>Costo</th>
                                                <th>Margen</th>
                                                <th>Precio</th>
                                                <th>Stock</th>
                                                <th>Stock alerta</th>
                                                <th>ITBIS</th>
                                                <th>Unidad</th>
                                                <th></th>
                                            </tr>
                                        </thead>

                                        <tbody className="productos-agregados-get">
                                            {productosTemp.map((p, i) => (
                                                <tr key={i}>
                                                    <td>{p.es_balanza ? "Balanza" : "Normal"}</td>
                                                    <td>{p.es_balanza ? p.codigo_balanza || "-" : p.codigo_barra || "-"}</td>
                                                    <td>{p.nombre}</td>
                                                    <td>{p.precio}</td>
                                                    <td>{p.costo}</td>
                                                    <td>{p.margen}</td>
                                                    <td>{formatearStock(p.stock, p.permitir_decimal, p.es_balanza)}</td>
                                                    <td>{formatearStock(p.stock_alerta, p.permitir_decimal, p.es_balanza)}</td>
                                                    <td>{p.itbis}</td>
                                                    <td>{p.unidad_nombre || "-"}</td>
                                                    <td>
                                                        <button type="button" onClick={() => handleEliminar(i)}>
                                                            Eliminar
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        flexDirection: "column",
                                        padding: "2rem",
                                        gap: "0.3rem",
                                        color: "gray"
                                    }}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 640 640"
                                        fill="currentColor"
                                        width={50}
                                    >
                                        <path d="M320 576C178.6 576 64 461.4 64 320C64 178.6 178.6 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576zM320 384C302.3 384 288 398.3 288 416C288 433.7 302.3 448 320 448C337.7 448 352 433.7 352 416C352 398.3 337.7 384 320 384zM320 192C301.8 192 287.3 207.5 288.6 225.7L296 329.7C296.9 342.3 307.4 352 319.9 352C332.5 352 342.9 342.3 343.8 329.7L351.2 225.7C352.5 207.5 338.1 192 319.8 192z" />
                                    </svg>
                                    <p>Todavía no hay productos agregados</p>
                                </div>
                            ))}
                    </div>


                    <div className="acciones-registrar-productos">
                        {tabActiva === "registrar" && (
                            <button
                                type="submit"
                                form="form-agregar-producto"
                                className="boton-general"
                                disabled={!formularioValido || loader}
                            >
                                Agregar producto
                            </button>
                        )}
                        {productosTemp.length > 0 && (
                            <button
                                className={`boton-general boton-enviar-productos ${loader ? "loading" : ""}`}
                                style={{ background: "green" }}
                                onClick={handleEnviarTodos}
                                disabled={!puedeAgregarProducto || loader}
                            >
                                {loader
                                    ? <span className="loader-white"></span>
                                    : `Enviar todos los productos (${productosTemp.length})`}
                            </button>
                        )}

                        <EscanerCodigoBarras
                            mostrar={mostrarEscaner}
                            onClose={() => setMostrarEscaner(false)}
                            onDetected={handleCodigoDetectado}
                        />
                    </div>

                </div>
            </div>
        </div>
    );
}

export default AgregarProductosModal;