import { use, useEffect, useState } from "react";
import { X, Package, Barcode, DollarSign, Boxes } from "lucide-react";
/* import ErrorGlobal from "../components/ErrorGlobal";*/
import AgregarUnidadesModal from "../components/AgregarUnidadesModal";
import useEsPWA from "../hooks/useEsPWA";
import { createPortal } from "react-dom";
import "../styles/unidades-medidas.css";
import useBloqueoModal from "../hooks/useBloqueoModal";
import API, { apiFetch } from "../config/apiClient";

function UnidadesModal({ mostrar, onClose, unidades, setUnidades, setToast }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const esPWA = useEsPWA()
    const [mostrarAgregarUnidades, setMostrarAgregarUnidades] = useState(false)
    useBloqueoModal(mostrar && !!unidades);
    useEffect(() => {
        if (!mostrar) return;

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


    useEffect(() => {
        if (!mostrar) return;

        const handleEsc = (e) => {
            if (e.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, [mostrar, onClose]);

    const [loaderAgregarUnidades, setLoaderAgregarUnidades] = useState(false)

    const registrarUnidades = async (data) => {
        if (loaderAgregarUnidades) return;
        setLoaderAgregarUnidades(true);

        const listaUnidades = Array.isArray(data) ? data : [data];

        try {
            const res = await apiFetch(`${API}/unidades-medida`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    unidades: listaUnidades.map(und => ({
                        nombre: und.nombre,
                        plural: und.plural,
                        permitir_decimal: und.permitir_decimal
                    }))
                })
            });

            const resultado = await res.json();

            if (!res.ok || !resultado?.ok) {
                return {
                    registrados: [],
                    repetidos: [],
                    errores: [{
                        unidad: "",
                        msg: resultado?.detail || "Error al registrar las unidades"
                    }]
                };
            }

            if (resultado.unidades?.length > 0) {
                setUnidades(prev => [
                    ...prev,
                    ...resultado.unidades
                ]);

                setMostrarAgregarUnidades(false);
            }

            return {
                registrados: resultado.unidades || [],
                repetidos: [],
                errores: []
            };

        } catch (error) {
            console.error("ERROR REGISTRANDO UNIDADES:", error);

            return {
                registrados: [],
                repetidos: [],
                errores: [{
                    unidad: "",
                    msg: "Error de conexión con el servidor"
                }]
            };

        } finally {
            setLoaderAgregarUnidades(false);
        }
    };


    if (!mostrar) return null;


    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor" style={{ paddingLeft: ".2rem", paddingRight: ".2rem" }}>
                <div className="blur-encabezado">
                    <h2>Unidades</h2>
                    <button onClick={onClose} className="boton-cerrar">
                        <X size={26} color="var(--muted)" />
                    </button>
                </div>
                <div className="unidad-acciones" style={{ marginBottom: "1rem", marginTop: "0", paddingLeft: "0.5rem", paddingRight: "0.5rem" }}>
                    <button onClick={() => {
                        setMostrarAgregarUnidades(true);
                    }} className="boton-general" style={{ width: "auto", display: "flex", alignItems: "center", gap: 5, marginTop: "0.5rem" }}>Agregar unidades</button>
                </div>
                <div className="contenido-scroll" style={{ paddingLeft: "0.5rem", paddingRight: "0.5rem" }}>
                    {loading ? (
                        <p>Cargando unidades...</p>
                    ) : error ? (
                        <p>{error}</p>
                    ) : unidades.length === 0 ? (
                        <p>No hay unidades registradas</p>
                    ) : (

                        <table className="tabla-config unidades-medidas-tabla">
                            <thead>
                                <tr>
                                    <th>Unidades ({unidades.length})</th>
                                    <th></th>
                                </tr>
                            </thead>

                            {unidades.map((unidad) => (
                                <tr key={unidad.id}>
                                    <td>{unidad.nombre}</td>
                                    <td style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                        <button className="tabla-boton-config">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="var(--txt2)" viewBox="0 0 640 640">
                                                <path d="M416.9 85.2L372 130.1L509.9 268L554.8 223.1C568.4 209.6 576 191.2 576 172C576 152.8 568.4 134.4 554.8 120.9L519.1 85.2C505.6 71.6 487.2 64 468 64C448.8 64 430.4 71.6 416.9 85.2zM338.1 164L122.9 379.1C112.2 389.8 104.4 403.2 100.3 417.8L64.9 545.6C62.6 553.9 64.9 562.9 71.1 569C77.3 575.1 86.2 577.5 94.5 575.2L222.3 539.7C236.9 535.6 250.2 527.9 261 517.1L476 301.9L338.1 164z" />
                                            </svg>
                                        </button>
                                        <button className="tabla-boton-config">
                                            <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="var(--error)" viewBox="0 0 640 640">
                                                <path d="M232.7 69.9L224 96L128 96C110.3 96 96 110.3 96 128C96 145.7 110.3 160 128 160L512 160C529.7 160 544 145.7 544 128C544 110.3 529.7 96 512 96L416 96L407.3 69.9C402.9 56.8 390.7 48 376.9 48L263.1 48C249.3 48 237.1 56.8 232.7 69.9zM512 208L128 208L149.1 531.1C150.7 556.4 171.7 576 197 576L443 576C468.3 576 489.3 556.4 490.9 531.1L512 208z" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>

                            ))}
                        </table>

                    )}
                </div>
            </div>
            <AgregarUnidadesModal
                mostrar={mostrarAgregarUnidades}
                loader={loaderAgregarUnidades}
                onClose={() => {
                    setMostrarAgregarUnidades(false);
                }}
                onSubmit={registrarUnidades}
            />
        </div>,
        document.body
    );
}

export default UnidadesModal;