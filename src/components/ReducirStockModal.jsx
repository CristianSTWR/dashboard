import { useState, useMemo, useEffect, useRef } from "react";
import useEsPWA from "../hooks/useEsPWA";
import { createPortal } from "react-dom";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";
import { inputStyles, primeraMayuscula, formatearStock, formatearFechaHora } from "../hooks/Helper";


export default function ReducirStockModal({ mostrar, producto, loader, onClose, permisos, onSubmit }) {
    const contenidoRef = useRef(null);
    useBloqueoModal(mostrar && !!producto);
    const cerrarModal = useModalDismiss(
        mostrar && !!producto,
        onClose,
        contenidoRef
    );
    const esPWA = useEsPWA()

    const [cantidad, setCantidad] = useState("")
    const [motivo, setMotivo] = useState("");
    const [motivoOtro, setMotivoOtro] = useState("");

    const formularioValido = useMemo(() => {
        if (!cantidad.trim()) {
            return false;
        }
        if (!motivo.trim()) {
            return false;
        }

        return true;
    }, [cantidad, motivo]);

    useEffect(() => {
        if (mostrar) {
            setCantidad("");
            setMotivo("");
            setMotivoOtro("");
        }
    }, [mostrar]);

    if (!mostrar || !producto) return null;

    const handleSubmit = (e) => {
        e.preventDefault();

        if (loader) return
        if (!formularioValido) return;

        onSubmit?.({

            cantidad: cantidad.trim(),
            motivo: motivo === "Otro" ? motivoOtro.trim() : motivo,

        });
    };



    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div ref={contenidoRef} className="blur-contenedor" style={{ border: "1px solid red" }}>
                <div className="blur-encabezado">
                    <h2>Reducir stock</h2>
                    <button className="boton-cerrar" onClick={cerrarModal} title="Cerrar">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>

                <div className="cuerpo">

                    <div
                        className="info-producto"
                        style={{
                            backgroundColor: "var(--muted2)",
                            padding: "0.5rem",
                            borderRadius: "8px",
                            margin: "0 0.5rem",
                            marginTop: "0.2rem",
                            marginBottom: "1.2rem",
                            color: "var(--card)"
                        }}
                    >
                        <p style={{ margin: "4px 0" }}>
                            <strong>Producto:</strong> {producto?.nombre}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Código:</strong> {producto.es_balanza
                                ? producto.codigo_balanza
                                : producto.codigo_barras || producto.codigo_interno}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Stock actual:</strong>{" "}
                            {formatearStock(
                                producto?.stock,
                                producto?.permitir_decimal,
                                producto?.es_balanza
                            )}{" "}
                            {Number(producto?.stock) === 1
                                ? producto?.unidad_nombre
                                : producto?.plural}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Stock alerta:</strong> {formatearStock(producto.stock_minimo, producto.permitir_decimal, producto.es_balanza)}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Última actualización:</strong> {formatearFechaHora(producto.updated_at)}
                        </p>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        style={{ paddingLeft: "0.5rem", paddingRight: "0.5rem", marginTop: "1rem" }}
                    >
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
                                    gap: 5
                                }}
                            >
                                Cantidad a reducir al inventario
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="cantidad"
                                value={cantidad}
                                onChange={(e) => {
                                    let value = e.target.value.replace(/[^0-9.]/g, "");
                                    const parts = value.split(".");
                                    if (parts.length > 2) value = parts[0] + "." + parts.slice(1).join("");
                                    value = value.slice(0, 10);
                                    setCantidad(value);
                                }}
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
                                    gap: 5
                                }}
                            >
                                Motivo
                            </label>
                            <select
                                value={motivo}
                                onChange={(e) => setMotivo(e.target.value)}
                                className="input-field-two unidad-input"
                                style={inputStyles.base}
                                required
                            >
                                <option value="">Seleccione motivo</option>

                                <optgroup label="Uso interno">
                                    <option value="Uso interno">Uso interno</option>
                                    <option value="Consumo del negocio">Consumo del negocio</option>
                                    <option value="Producción">Producción</option>
                                    <option value="Muestra gratis">Muestra gratis</option>
                                </optgroup>

                                <optgroup label="Movimientos internos">
                                    <option value="Transferencia a otra sucursal">Transferencia a otra sucursal</option>
                                    <option value="Reubicación de almacén">Reubicación de almacén</option>
                                </optgroup>

                                <optgroup label="Logística">
                                    <option value="Despacho manual">Despacho manual</option>
                                    <option value="Entrega directa">Entrega directa</option>
                                    <option value="Salida por pedido">Salida por pedido</option>
                                    <option value="Error de despacho">Error de despacho</option>
                                </optgroup>

                                <optgroup label="Correcciones">
                                    <option value="Ajuste negativo">Ajuste negativo</option>
                                    <option value="Corrección de inventario">Corrección de inventario</option>
                                    <option value="Error en conteo">Error en conteo</option>
                                </optgroup>

                                <optgroup label="Administrativo">
                                    <option value="Auditoría">Auditoría</option>
                                    <option value="Regularización">Regularización</option>
                                </optgroup>

                                <option value="Otro">Otro</option>
                            </select>
                        </div>

                        {motivo === "Otro" && (
                            <input
                                type="text"
                                className="input-field-two unidad-input"
                                style={{ ...inputStyles.base, marginBottom: 15 }}
                                placeholder="Escriba el motivo"
                                value={motivoOtro}
                                onChange={(e) => setMotivoOtro(primeraMayuscula(e.target.value))}
                            />
                        )}


                        <div className="acciones-agregar-stock">
                            <button
                                type="submit"
                                className="boton-general"
                                disabled={!formularioValido}
                                style={{ backgroundColor: formularioValido ? "var(--card)" : "#bfc3c7", marginTop: 0, marginBottom: 10 }}
                            >

                                {loader ? <span className="loader-white"></span> : "Reducir stock"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>,
        document.body
    )
}