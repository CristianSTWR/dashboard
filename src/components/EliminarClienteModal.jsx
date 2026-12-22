import { useState, useEffect,useRef } from "react";

import { inputStyles } from "../hooks/Helper";
import useEsPWA from "../hooks/useEsPWA";
import { createPortal } from "react-dom";
import { X, PackagePlus } from "lucide-react";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";

export default function EliminarClienteModal({ mostrar, cliente, onSubmit, onClose, permisos, loader }) {

    const [contraseña, setContraseña] = useState("");
    const esPWA = useEsPWA()
    useBloqueoModal(mostrar);
    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(
        mostrar && !!cliente,
        onClose,
        contenidoRef
    );

    const handleSubmit = () => {

        onSubmit({
            cliente: cliente,
            contraseña: contraseña
        });
    }

    useEffect(() => {
        setContraseña("")
    }, [mostrar]);

    if (!mostrar) return null

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor" ref={contenidoRef}>
                <h2 style={{ padding: "0 .5rem" }}>
                    Eliminar cliente
                </h2>

                <div style={{ padding: "0 .5rem" }}>
                    <p style={{ color: "var(--text)" }}>
                        ¿Seguro que deseas eliminar el cliente{" "}
                        <strong>
                            {cliente?.nombre}
                        </strong>?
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
                </div>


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