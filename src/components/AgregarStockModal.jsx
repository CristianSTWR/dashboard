
import { useState, useMemo, useEffect } from "react";
import useEsPWA from "../hooks/useEsPWA";
import { createPortal } from "react-dom";
import { X, PackagePlus } from "lucide-react";
import useBloqueoModal from "../hooks/useBloqueoModal";
import "../styles/modal-pwa.css";
import {
    inputStyles,
    formatearStock,
    formatearFechaHora,
    primeraMayuscula
} from "../hooks/Helper";

export default function AgregarStockModal({
    mostrar,
    producto,
    loader = false,
    onClose,
    permisos,
    onSubmit
}) {
    const [cantidad, setCantidad] = useState("");
    const [motivo, setMotivo] = useState("");
    const [motivoOtro, setMotivoOtro] = useState("");
    const esPWA = useEsPWA()
    useBloqueoModal(mostrar);
    useEffect(() => {
        if (mostrar) {
            setCantidad("");
            setMotivo("");
            setMotivoOtro("");
        }
    }, [mostrar, producto?.id]);

    const formularioValido = useMemo(() => {
        const cantidadNumerica = Number(cantidad);

        if (!cantidad.trim() || !Number.isFinite(cantidadNumerica) || cantidadNumerica <= 0) {
            return false;
        }

        if (!motivo.trim()) {
            return false;
        }

        if (motivo === "Otro" && !motivoOtro.trim()) {
            return false;
        }

        if (!producto?.permitir_decimal && cantidad.includes(".")) {
            return false;
        }

        return true;
    }, [cantidad, motivo, motivoOtro, producto]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formularioValido || loader) return;

        onSubmit?.({
            cantidad: Number(cantidad.trim()),
            motivo: motivo === "Otro" ? motivoOtro.trim() : motivo
        });
    };

    if (!mostrar || !producto) return null;

    const codigo = producto.es_balanza
        ? producto.codigo_balanza
        : producto.codigo_barras || producto.codigo_interno;

    const unidad = Number(producto.stock) === 1
        ? producto.unidad_nombre
        : producto.plural || producto.unidad_nombre;

    return createPortal(
        <div
            className={`blur ${esPWA ? "es-pwa" : ""}`}
            onWheel={(e) => {
                if (!e.target.closest(".blur-contenedor")) {
                    e.preventDefault();
                }
            }}
            onTouchMove={(e) => {
                if (!e.target.closest(".blur-contenedor")) {
                    e.preventDefault();
                }
            }}
        >
            <div className="blur-contenedor">
                <div className="blur-encabezado">
                    <h2>Agregar stock</h2>

                    <button
                        className="boton-cerrar"
                        onClick={onClose}
                        title="Cerrar"
                        type="button"
                        disabled={loader}
                    >
                        <X size={20} />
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
                            <strong>Producto:</strong> {producto.nombre}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Código:</strong> {codigo || "Sin código"}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Stock actual:</strong>{" "}
                            {formatearStock(
                                producto.stock,
                                producto.permitir_decimal,
                                producto.es_balanza
                            )}{" "}
                            {unidad || ""}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Stock alerta:</strong>{" "}
                            {formatearStock(
                                producto.stock_minimo,
                                producto.permitir_decimal,
                                producto.es_balanza
                            )}{" "}
                            {producto.unidad_nombre || ""}
                        </p>

                        <p style={{ margin: "4px 0" }}>
                            <strong>Última actualización:</strong>{" "}
                            {formatearFechaHora(producto.updated_at)}
                        </p>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        style={{
                            paddingLeft: "0.5rem",
                            paddingRight: "0.5rem",
                            marginTop: "1rem"
                        }}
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
                            <label className="input-label-two label-factor">
                                Cantidad a agregar al inventario
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                inputMode="decimal"
                                style={inputStyles.base}
                                name="cantidad"
                                placeholder="Ingrese la cantidad"
                                value={cantidad}
                                disabled={loader}
                                onChange={(e) => {
                                    let value = e.target.value.replace(/[^0-9.]/g, "");
                                    const parts = value.split(".");

                                    if (parts.length > 2) {
                                        value = parts[0] + "." + parts.slice(1).join("");
                                    }

                                    if (!producto.permitir_decimal) {
                                        value = value.replace(/\./g, "");
                                    }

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
                            <label className="input-label-two label-factor">
                                Motivo
                            </label>

                            <select
                                value={motivo}
                                onChange={(e) => setMotivo(e.target.value)}
                                className="input-field-two unidad-input"
                                style={inputStyles.base}
                                disabled={loader}
                                required
                            >
                                <option value="">Seleccione motivo</option>

                                <optgroup label="Compras">
                                    <option value="Compra">Compra</option>
                                    <option value="Reposición">Reposición</option>
                                    <option value="Pedido recibido">Pedido recibido</option>
                                </optgroup>

                                <optgroup label="Movimientos internos">
                                    <option value="Transferencia recibida">Transferencia recibida</option>
                                    <option value="Reubicación de almacén">Reubicación de almacén</option>
                                </optgroup>

                                <optgroup label="Clientes">
                                    <option value="Devolución de cliente">Devolución de cliente</option>
                                    <option value="Cancelación de venta">Cancelación de venta</option>
                                </optgroup>

                                <optgroup label="Correcciones">
                                    <option value="Ajuste positivo">Ajuste positivo</option>
                                    <option value="Corrección de error">Corrección de error</option>
                                    <option value="Conteo físico">Conteo físico</option>
                                    <option value="Inventario inicial">Inventario inicial</option>
                                </optgroup>

                                <optgroup label="Administrativo">
                                    <option value="Auditoría">Auditoría</option>
                                    <option value="Ajuste manual autorizado">Ajuste manual autorizado</option>
                                </optgroup>

                                <option value="Otro">Otro</option>
                            </select>
                        </div>

                        {motivo === "Otro" && (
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
                                    Especifique el motivo
                                </label>

                                <input
                                    type="text"
                                    className="input-field-two unidad-input"
                                    style={inputStyles.base}
                                    placeholder="Escriba el motivo"
                                    value={motivoOtro}
                                    disabled={loader}
                                    onChange={(e) =>
                                        setMotivoOtro(primeraMayuscula(e.target.value))
                                    }
                                    required
                                />
                            </div>
                        )}

                        <div className="acciones-form">
                            <button
                                type="submit"
                                className="boton-general"
                                disabled={!formularioValido || loader}
                                style={{
                                    backgroundColor: formularioValido && !loader
                                        ? "var(--card)"
                                        : "#bfc3c7",
                                    marginTop: 0,
                                    marginBottom: 10
                                }}
                            >
                                {loader
                                    ? <span className="loader-white"></span>
                                    : "Agregar stock"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>,
        document.body
    );
}
