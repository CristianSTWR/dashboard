import { useState, useMemo, useEffect, useRef } from "react";

import useEsPWA from "../hooks/useEsPWA";
import { inputStyles, formatearStock, formatearFechaHora, soloNumerosDecimal, formatearDecimal, primeraMayuscula } from "../hooks/Helper";

import { createPortal } from "react-dom";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";
export default function EditarProductoModal({ mostrar, producto, loader, setLoader, onClose, permisos, onSubmit, unidades }) {


    const [nombre, setNombre] = useState("");
    const [codigo, setCodigo] = useState("");
    const [itbis, setItbis] = useState("");
    const [precio, setPrecio] = useState("");
    const [costo, setCosto] = useState("");
    const [margen, setMargen] = useState("");
    const [stockAlerta, setStockAlerta] = useState("");
    const [activo, setActivo] = useState(false);
    const [itbisTipo, setItbisTipo] = useState("0");

    const [unidadId, setUnidadId] = useState("");
    const [loadingUnidades, setLoadingUnidades] = useState(false);
    const contenidoRef = useRef(null);

    const [hayCambios, setHayCambios] = useState(false);
    useBloqueoModal(mostrar);
    const cerrarModal = useModalDismiss(mostrar, onClose, contenidoRef);


    useEffect(() => {
        if (!mostrar) return;

        let nuevoCodigo = "";

        if (producto.es_balanza) {
            nuevoCodigo = producto.codigo_balanza;
        } else if (producto.codigo_barras) {
            nuevoCodigo = producto.codigo_barras;
        }

        const itbisValue = producto.itbis ? Number(producto.itbis) : 0;
        const itbisDecimal = itbisValue > 1 ? itbisValue / 100 : itbisValue;

        let tipo = "otros";
        if (itbisValue === 0) tipo = "0";
        else if (itbisValue === 16 || itbisDecimal === 0.16) tipo = "16";
        else if (itbisValue === 18 || itbisDecimal === 0.18) tipo = "18";

        setItbisTipo(tipo);
        setItbis(itbisDecimal ? formatearDecimal(itbisDecimal) : "");

        setNombre(producto.nombre || "");
        setPrecio(producto.precio ? formatearDecimal(producto.precio) : "");
        setCosto(producto.costo ? formatearDecimal(producto.costo) : "");
        setMargen(producto.margen ? formatearDecimal(producto.margen) : "");
        setStockAlerta(producto.stock_minimo ? formatearDecimal(producto.stock_minimo) : "");
        setActivo(producto.activo || false);
        setCodigo(nuevoCodigo || "");

        setUnidadId(producto.unidad_id || "");

        setHayCambios(false);
    }, [mostrar, producto]);

    useEffect(() => {
        if (!producto) return;

        let nuevoCodigo = "";

        if (producto.es_balanza) {
            nuevoCodigo = producto.codigo_balanza;
        } else if (producto.codigo_barras) {
            nuevoCodigo = producto.codigo_barras;
        }

        const itbisValue = producto.itbis ? Number(producto.itbis) : 0;
        const itbisDecimal = itbisValue > 1 ? itbisValue / 100 : itbisValue;

        const cambios =
            nombre !== (producto.nombre || "") ||
            codigo !== (nuevoCodigo || "") ||
            itbis !== (itbisDecimal ? formatearDecimal(itbisDecimal) : "") ||
            precio !== (producto.precio ? formatearDecimal(producto.precio) : "") ||
            costo !== (producto.costo ? formatearDecimal(producto.costo) : "") ||
            stockAlerta !== (producto.stock_minimo ? formatearDecimal(producto.stock_minimo) : "") ||
            activo !== (producto.activo || false) ||
            unidadId !== (producto.unidad_id || "");

        setHayCambios(cambios);
    }, [nombre, codigo, itbis, precio, costo, stockAlerta, activo, unidadId]);

    const rehacerCambios = () => {
        if (!producto) return;

        let nuevoCodigo = "";

        if (producto.es_balanza) {
            nuevoCodigo = producto.codigo_balanza;
        } else if (producto.codigo_barras) {
            nuevoCodigo = producto.codigo_barras;
        }

        const itbisValue = producto.itbis ? Number(producto.itbis) : 0;
        const itbisDecimal = itbisValue > 1 ? itbisValue / 100 : itbisValue;

        let tipo = "otros";
        if (itbisValue === 0) tipo = "0";
        else if (itbisValue === 16 || itbisDecimal === 0.16) tipo = "16";
        else if (itbisValue === 18 || itbisDecimal === 0.18) tipo = "18";

        setNombre(producto.nombre || "");
        setCodigo(nuevoCodigo || "");
        setItbisTipo(tipo);
        setItbis(itbisDecimal ? formatearDecimal(itbisDecimal) : "");
        setPrecio(producto.precio ? formatearDecimal(producto.precio) : "");
        setCosto(producto.costo ? formatearDecimal(producto.costo) : "");
        setMargen(producto.costo ? formatearDecimal(producto.margen) : "");
        setStockAlerta(producto.stock_minimo ? formatearDecimal(producto.stock_minimo) : "");
        setActivo(producto.activo || false);
        setUnidadId(producto.unidad_id || "");

        setHayCambios(false);
    };

    const handleSubmit = () => {
        if (!hayCambios) return;

        setLoader(true);

        onSubmit({
            id: producto.id,
            nombre,
            codigo,
            itbis,
            precio,
            costo,
            stock_minimo: stockAlerta,
            activo,
            unidad_id: unidadId
        });
    };

     const esPWA = useEsPWA()

    if (!mostrar) return null;

    return createPortal(
        
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div
                ref={contenidoRef}
                className="blur-contenedor"
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        handleSubmit();
                    }
                }}
                style={{
                    maxWidth: "38rem",
                   
                }}

                

            >
                <div className="blur-encabezado">
                    <h2>Editar producto</h2>
                    <button className="boton-cerrar" onClick={cerrarModal} title="Cerrar">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>

                <div className="contenido-scroll">

                    <form noValidate
                    >

                        <p style={{
                            background: "var(--muted2)",
                            padding: "0.5rem",
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            borderRadius: "var(--radius)"
                        }}>
                            <strong>Código interno:</strong> {producto?.codigo_interno || "-"}
                        </p>
                        <div
                            className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Nombre del producto
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                value={nombre}
                                style={{ ...inputStyles.base }}
                                name="nombre"
                                onChange={(e) =>
                                    setNombre(primeraMayuscula(e.target.value))
                                }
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
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Código
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                inputMode="tel"
                                value={codigo}
                                style={{ ...inputStyles.base }}

                                name="codigo"
                                onChange={(e) =>
                                    setCodigo(e.target.value.replace(/[^\d+]/g, ""))
                                }
                                required
                            />
                        </div>


                        <div className="input-two" style={{ marginBottom: 15 }}>
                            <label className="input-label-two label-factor">
                                Unidad
                            </label>

                            <select
                                className="input-field-two unidad-input"
                                value={unidadId}
                                onChange={(e) => setUnidadId(e.target.value)}
                                style={inputStyles.base}
                                disabled={loadingUnidades}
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
                                marginBottom: 15
                            }}
                        >
                            <label className="input-label-two label-factor">
                                ITBIS
                            </label>

                            <select
                                className="input-field-two factor-input"
                                value={itbisTipo}
                                style={{ ...inputStyles.base }}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setItbisTipo(value);

                                    if (value === "0") setItbis("0.00");
                                    else if (value === "16") setItbis("0.16");
                                    else if (value === "18") setItbis("0.18");
                                    else setItbis("");
                                }}
                            >
                                <option value="0">0%</option>
                                <option value="16">16%</option>
                                <option value="18">18%</option>
                                <option value="otros">Otros</option>
                            </select>

                            {itbisTipo === "otros" && (
                                <input
                                    className="input-field-two factor-input"
                                    type="number"
                                    step="any"
                                    inputMode="decimal"
                                    value={itbis}
                                    style={{ ...inputStyles.base }}
                                    onChange={(e) => setItbis(soloNumerosDecimal(e.target.value))}
                                    onBlur={() => setItbis(formatearDecimal(itbis))}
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
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Margen
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="number"
                                step="any"
                                inputMode="decimal"
                                value={margen}
                                style={{ ...inputStyles.base }}

                                name="margen"
                                onChange={(e) => setMargen(soloNumerosDecimal(e.target.value))}
                                onBlur={() => setMargen(formatearDecimal(margen))}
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
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Costo
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="number"
                                step="any"
                                inputMode="decimal"
                                value={costo}
                                style={{ ...inputStyles.base }}

                                name="costo"
                                onChange={(e) => setCosto(soloNumerosDecimal(e.target.value))}
                                onBlur={() => setCosto(formatearDecimal(costo))}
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
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Precio
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="number"
                                step="any"
                                inputMode="decimal"
                                value={precio}
                                style={{ ...inputStyles.base }}

                                name="precio"
                                onChange={(e) => setPrecio(soloNumerosDecimal(e.target.value))}
                                onBlur={() => setPrecio(formatearDecimal(precio))}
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
                                marginBottom: 15
                            }}
                        >
                            <label
                                className="input-label-two label-factor"
                                style={{
                                    margin: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 5,
                                }}
                            >
                                Stock de alerta
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="number"
                                step="any"
                                inputMode="decimal"
                                value={stockAlerta}
                                style={{ ...inputStyles.base }}
                                onChange={(e) => setStockAlerta(soloNumerosDecimal(e.target.value))}
                                onBlur={() => setStockAlerta(formatearDecimal(stockAlerta))}
                                name="stock"

                                required
                            />
                        </div>

                        <div className="estado" style={{ background: "var(--muted2)", padding: "0.5rem", display: "flex", alignItems: "center", gap: 5, borderRadius: "var(--radius)" }}>
                            <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} name="" id="estado" />
                            <label htmlFor="estado">Activo</label>
                        </div>


                    </form>
                </div>
                <div
                    className="acciones-editar-productos"
                    style={{
                        position: "sticky",
                        bottom: 0,
                        padding: "1rem",
                        background: "var(--bg)",


                    }}
                >
                    <button
                        className="boton-general"
                        style={{ marginTop: 0, ...(hayCambios ? {} : { opacity: 0.3 }) }}

                        onClick={handleSubmit}
                    >
                        {loader ? <span className="loader-white"></span> : "Guardar cambios"}
                    </button>

                    <button onClick={rehacerCambios} className="boton-general" style={{ marginTop: "0.5rem" }}>Rehacer cambios</button>
                </div>
            </div>
        </div>,
        document.body
    )

}