import { useState, useMemo, useEffect, useRef } from "react";
import { MoreVertical, X } from "lucide-react";
import { createPortal } from "react-dom";
import { inputStyles, formatoMoneda, formatearFechaHora, formatearIdCorto } from "../hooks/Helper";
import "../styles/ventas.css";
import useEsPWA from "../hooks/useEsPWA";
import useModalDismiss from "../hooks/useModalDismiss";
import "../styles/ver-venta-modal.css";/* 
import EmpresaConfig from "./EmpresaConfig"; */

export default function VentaAbonarModal({
    mostrar,
    setToast,
    permisos,
    venta,
    mostrarAbonarVenta,
    setMostrarAbonarVenta,
    setMostrarVerVenta,
    empresaCache,
    onSubmit,
    onClose
}) {
    const [form, setForm] = useState({
        metodo_pago: "",
        monto: "",
    });
    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(
        mostrar,
        () => setMostrarAbonarVenta(false),
        contenidoRef,
      
    );

    const cambiarInput = (campo, valor) => {
        setForm((prev) => ({
            ...prev,
            [campo]: valor,
        }));
    };
    const esPWA = useEsPWA();

    const formularioValido = useMemo(() => {
        const saldoPendiente = Number(
            venta?.monto_pendiente ?? venta?.saldo_pendiente ?? venta?.saldo ?? 0
        );

        if (
            !form.metodo_pago ||
            !form.monto.trim() ||
            Number(form.monto) <= 0 ||
            Number(form.monto) > saldoPendiente + 0.01
        ) {
            return false;
        }

        return true;
    }, [
        form.metodo_pago,
        form.monto,
        venta
    ]);


    function enviarAbonoVenta(e) {
        e.preventDefault();

        if (!venta?.id) {
            setToast?.({
                tipo: "error",
                mensaje: "No se encontró el ID de la venta"
            });
            return;
        }

        const metodoSeleccionado = empresaCache?.metodos_pago?.find(
            (metodo) => String(metodo.id) === String(form.metodo_pago)
        );

        onSubmit({
            venta_id: venta.id,
            metodo_pago_id: form.metodo_pago,
            metodo_pago_nombre: metodoSeleccionado?.nombre || "Sin método",
            monto: Number(form.monto)
        });
    }

    useEffect(() => {
        if (mostrar) {
            setForm({
                metodo_pago: "",
                monto: "",
            });
        }

        console.log("VER VENTA setToast:", typeof setToast);
    }, [mostrar]);

    if (!mostrar) return null;

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div ref={contenidoRef} className="blur-contenedor">
                <div className="blur-encabezado">
                    <h2>
                        Abonar a venta #{formatearIdCorto(venta?.id)}
                    </h2>

                    <button
                        className="boton-cerrar"

                        onClick={cerrarModal}
                        title="Cerrar"
                    >
                        <X size={26} color="var(--muted)" />
                    </button>
                </div>

                <div
                    className="cuerpo"
                >
                    <div className="saldo-pendiente-abonar-venta" style={{ marginBottom: "1rem" }}>
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="currentColor"
                            width={22}
                            viewBox="0 0 640 640"
                        >
                            <path d="M320 576C178.6 576 64 461.4 64 320C64 178.6 178.6 64 320 64C461.4 64 576 178.6 576 320C576 461.4 461.4 576 320 576zM320 384C302.3 384 288 398.3 288 416C288 433.7 302.3 448 320 448C337.7 448 352 433.7 352 416C352 398.3 337.7 384 320 384zM320 192C301.8 192 287.3 207.5 288.6 225.7L296 329.7C296.9 342.3 307.4 352 319.9 352C332.5 352 342.9 342.3 343.8 329.7L351.2 225.7C352.5 207.5 338.1 192 319.8 192z" />
                        </svg>

                        <p>
                            Saldo pendiente:{" "}
                            <span>
                                <strong>
                                    {formatoMoneda(
                                        Number(
                                            venta?.monto_pendiente ??
                                            venta?.saldo_pendiente ??
                                            venta?.saldo ??
                                            0
                                        )
                                    )}
                                </strong>
                            </span>
                        </p>
                    </div>

                    <form action="" onSubmit={enviarAbonoVenta}>

                        <div
                            className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15,
                            }}
                        >
                            <label>
                                Seleccione el método
                            </label>

                            <select
                                className="input-field-two unidad-input"
                                style={inputStyles.base}
                                value={form.metodo_pago}
                                onChange={(e) =>
                                    cambiarInput(
                                        "metodo_pago",
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Seleccione
                                </option>

                                {empresaCache?.metodos_pago
                                    ?.filter(
                                        (metodo) => {
                                            const nombre = metodo.nombre
                                                ?.trim()
                                                .toLowerCase();

                                            return (
                                                nombre !== "pago mixto" &&
                                                nombre !== "crédito" &&
                                                nombre !== "credito"
                                            );
                                        }
                                    )
                                    .map((metodo) => (
                                        <option
                                            key={metodo.id}
                                            value={metodo.id}
                                        >
                                            {metodo.nombre}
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
                                marginBottom: 15,
                            }}
                        >
                            <label>
                                Monto a abonar
                            </label>

                            <input
                                type="number"
                                step="any"
                                inputMode="decimal"
                                className="input-field-two"
                                style={inputStyles.base}
                                value={form.monto}
                                min="0"
                                max={Number(venta?.monto_pendiente ?? venta?.saldo_pendiente ?? venta?.saldo ?? 0)}
                                onChange={(e) =>
                                    cambiarInput(
                                        "monto",
                                        e.target.value
                                    )
                                }
                                placeholder="0.00"
                            />
                        </div>

                        <div className="acciones-form">

                            <button
                                type="submit"
                                style={{
                                    marginTop: "2rem",
                                    backgroundColor: formularioValido
                                        ? "var(--card)"
                                        : "#bfc3c7"
                                }}
                                disabled={!formularioValido}
                                className="boton-general"
                            >
                                Confirmar abono
                            </button>
                        </div>
                    </form>

                </div>
            </div>
        </div>,
        document.body
    );
}
