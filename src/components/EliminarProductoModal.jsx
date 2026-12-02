import { useRef, useState } from "react";

import { inputStyles } from "../hooks/Helper";
import useModalDismiss from "../hooks/useModalDismiss";
import { createPortal } from "react-dom";
import useEsPWA from "../hooks/useEsPWA";

import useBloqueoModal from "../hooks/useBloqueoModal";
export default function EliminarProductoModal({ mostrar, producto, productos, loader, onClose, permisos, onSubmit }) {
    const [contraseña, setContraseña] = useState("");
    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(mostrar, onClose, contenidoRef);
    const esPWA = useEsPWA();
    useBloqueoModal(mostrar);

    const esMultiple = productos && productos.size > 1

    const handleSubmit = () => {
        if (esMultiple && !contraseña) return

        onSubmit({
            producto,
            productos,
            contraseña
        });
    }

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`} style={{ textAlign: "left" }}>
            <div
                ref={contenidoRef}
                className="blur-contenedor"
            >
                <div className="blur-encabezado">
                    <h2 style={{ marginTop: 0, color: "var(--card)", fontSize: "1.4rem" }}>
                    Eliminar producto(s)
                </h2>
                </div>

                <p style={{ color: "var(--text)", padding: "0 10px", marginBottom: 15 }}>
                    ¿Seguro que deseas eliminar{" "}
                    <strong>
                        {producto?.nombre || `${productos?.size || 0} producto(s)`}
                    </strong>?
                </p>

                {esMultiple && (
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
                            Contraseña
                        </label>

                        <input
                            className="input-field-two factor-input"
                            type="password"
                            value={contraseña}
                            style={{ ...inputStyles.base, marginBottom: 10 }}
                            onChange={(e) => setContraseña(e.target.value)}
                            required
                        />
                    </div>
                )}

                <div className="acciones-form" style={{ padding: "10px 10px", display: "flex", gap: 15, flexDirection: "column" }}>


                    <button
                        type="button"
                        onClick={handleSubmit}
                        className="boton-danger"
                    >
                        {loader ? <span className="loader-white"></span> : "Eliminar"}
                    </button>

                    <button type="button" onClick={cerrarModal} className="boton-secundario">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}