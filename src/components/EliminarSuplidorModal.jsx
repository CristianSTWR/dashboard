import { useState, useEffect, useRef  } from "react";

import { inputStyles } from "../hooks/Helper";
import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";

export default function EliminarSuplidorModal({ mostrar, suplidor, onSubmit, onClose, permisos, loader }) {

    const [contraseña, setContraseña] = useState("");
    const esPWA = useEsPWA()
    const contenidoRef = useRef(null);
    useBloqueoModal(mostrar);
    useModalDismiss(onClose, mostrar);
    const cerrarModal = useModalDismiss(
        mostrar && !!suplidor,
        onClose,
        contenidoRef
    );


    const handleSubmit = () => {

        onSubmit({
            suplidor: suplidor,
            contraseña: contraseña
        });
    }

    if (!mostrar) return null

    return (
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor" ref={contenidoRef}>
                <h2 style={{ padding: "0 .5rem" }}>
                    Eliminar suplidor
                </h2>

                <div style={{ padding: "0 .5rem" }}>
                    <p style={{ color: "var(--text)" }}>
                        ¿Seguro que deseas eliminar el suplidor{" "}
                        <strong>
                            {suplidor?.nombre}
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


        </div>
    )

}