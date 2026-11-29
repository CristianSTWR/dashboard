import { use, useEffect, useState } from "react";

/* import ErrorGlobal from "../components/ErrorGlobal";*/
import AgregarUnidadesModal from "../components/AgregarUnidadesModal";
import useEsPWA from "../hooks/useEsPWA";
import { createPortal } from "react-dom";

function UnidadesModal({ mostrar, onClose, unidades, setToast }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const esPWA = useEsPWA()
    const [mostrarAgregarUnidades, setMostrarAgregarUnidades] = useState(false)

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

        if (loaderAgregarUnidades) return
        setLoaderAgregarUnidades(true)

        const registrados = [];
        const repetidos = [];
        const errores = [];

        const listaUnidades = Array.isArray(data) ? data : [data];

        for (const und of listaUnidades) {
            const res = await window.unidades.registrar({
                nombre: und.nombre,
                plural: und.plural,
                permitir_decimal: und.permitir_decimal,
            });

            if (!res?.ok) {
                errores.push({
                    unidad: und.nombre,
                    msg: res?.message || "Error al registrar",
                });
                continue;
            }

            if (res?.data) {
                registrados.push(res.data);
            } else {
                repetidos.push({
                    unidad: und.nombre,
                    msg: res?.message || "Ya existe",
                });
            }

        }

        await loadUnidadesTwo();

        if (registrados.length > 0) {
            setMostrarAgregarUnidades(false);
        }
        setLoaderAgregarUnidades(false)

        return { registrados, repetidos, errores };
    };


    if (!mostrar) return null;


    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor" style={{ maxWidth: "40rem", width: "100%" }}>
                <div className="blur-encabezado">
                    <h2>Unidades</h2>
                    <button onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>
                <div className="unidad-acciones" style={{ marginBottom: "1rem", marginTop: "0", paddingLeft: "0.5rem", paddingRight: "0.5rem" }}>
                    <button onClick={() => {
                        setMostrarAgregarUnidades(true);
                    }} className="boton-general" style={{ width: "auto", display: "flex", alignItems: "center", gap: 5, marginTop: "0.5rem" }}>Agregar unidades</button>
                </div>
                <div className="contenido-scroll" style={{paddingLeft: "0.5rem", paddingRight: "0.5rem"}}>
                    {loading ? (
                        <p>Cargando unidades...</p>
                    ) : error ? (
                        <p>{error}</p>
                    ) : unidades.length === 0 ? (
                        <p>No hay unidades registradas</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            <table className="roles-tabla-config">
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
                                            <button className="editar-rol-config">
                                                <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640">
                                                    <path d="M416.9 85.2L372 130.1L509.9 268L554.8 223.1C568.4 209.6 576 191.2 576 172C576 152.8 568.4 134.4 554.8 120.9L519.1 85.2C505.6 71.6 487.2 64 468 64C448.8 64 430.4 71.6 416.9 85.2zM338.1 164L122.9 379.1C112.2 389.8 104.4 403.2 100.3 417.8L64.9 545.6C62.6 553.9 64.9 562.9 71.1 569C77.3 575.1 86.2 577.5 94.5 575.2L222.3 539.7C236.9 535.6 250.2 527.9 261 517.1L476 301.9L338.1 164z" />
                                                </svg>
                                            </button>
                                            <button className="eliminar-rol-config">
                                                <svg xmlns="http://www.w3.org/2000/svg" width={16} fill="currentColor" viewBox="0 0 640 640">
                                                    <path d="M232.7 69.9L224 96L128 96C110.3 96 96 110.3 96 128C96 145.7 110.3 160 128 160L512 160C529.7 160 544 145.7 544 128C544 110.3 529.7 96 512 96L416 96L407.3 69.9C402.9 56.8 390.7 48 376.9 48L263.1 48C249.3 48 237.1 56.8 232.7 69.9zM512 208L128 208L149.1 531.1C150.7 556.4 171.7 576 197 576L443 576C468.3 576 489.3 556.4 490.9 531.1L512 208z" />
                                                </svg>
                                            </button>
                                        </td>
                                    </tr>

                                ))}
                            </table>
                        </div>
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