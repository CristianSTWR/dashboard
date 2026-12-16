import { useState, useMemo, useEffect, useRef  } from "react";

import { inputStyles, todoMayuscula, primeraMayuscula, capitalizarCadaPalabra, soloMasNumerosYGuiones, soloEntradaDecimal } from "../hooks/Helper";
import { createPortal } from "react-dom";

import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";

export default function EditarClienteModal({
    mostrar,
    cliente,
    loader,
    onClose,
    permisos,
    onSubmit,
    mostrarClienteFiscal = false
}) {


    const [hayCambios, setHayCambios] = useState(false);

    const [form, setForm] = useState({
        nombre: "",
        documento: "",
        telefono: "",
        correo: "",
        direccion: "",
        ciudad: "",
        sector: "",
        limite_credito: "",
        cliente_fiscal: false
    });
    const esPWA = useEsPWA();
    useBloqueoModal(mostrar);
    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(
            mostrar,
            onClose,
            contenidoRef,
            () => {
       
    
                return false;
            }
        );
    const cambiarInput = (campo, valor) => {
        setForm(prev => {
            const nuevo = {
                ...prev,
                [campo]: valor
            };

            const original = {
                nombre: cliente?.nombre || "",
                documento: cliente?.documento || "",
                telefono: cliente?.telefono || "",
                correo: cliente?.email || "",
                direccion: cliente?.direccion || "",
                ciudad: cliente?.ciudad || "",
                sector: cliente?.sector || "",
                limite_credito: cliente?.limite_credito || "",
                cliente_fiscal: cliente?.cliente_fiscal === true
            };

            const cambio =
                nuevo.nombre !== original.nombre ||
                nuevo.documento !== original.documento ||
                nuevo.telefono !== original.telefono ||
                nuevo.correo !== original.correo ||
                nuevo.direccion !== original.direccion ||
                nuevo.ciudad !== original.ciudad ||
                nuevo.sector !== original.sector ||
                nuevo.limite_credito !== original.limite_credito ||
                nuevo.cliente_fiscal !== original.cliente_fiscal;

            setHayCambios(cambio);

            return nuevo;
        });
    };

    useEffect(() => {
        if (!mostrar || !cliente) return;

        const original = {
            nombre: cliente?.nombre || "",
            documento: cliente?.documento || "",
            telefono: cliente?.telefono || "",
            correo: cliente?.email || "",
            direccion: cliente?.direccion || "",
            ciudad: cliente?.ciudad || "",
            sector: cliente?.sector || "",
            limite_credito: cliente?.limite_credito || "",
            cliente_fiscal: cliente?.cliente_fiscal === true
        };

        const cambio =
            form.nombre !== original.nombre ||
            form.documento !== original.documento ||
            form.telefono !== original.telefono ||
            form.correo !== original.correo ||
            form.direccion !== original.direccion ||
            form.ciudad !== original.ciudad ||
            form.sector !== original.sector ||
            form.limite_credito !== original.limite_credito ||
            form.cliente_fiscal !== original.cliente_fiscal;

        setHayCambios(cambio);

    }, [form, cliente, mostrar]);

    const rehacerCambios = () => {
        if (!cliente) return;

        setForm({
            nombre: cliente?.nombre || "",
            documento: cliente?.documento || "",
            telefono: cliente?.telefono || "",
            correo: cliente?.email || "",
            direccion: cliente?.direccion || "",
            ciudad: cliente?.ciudad || "",
            sector: cliente?.sector || "",
            limite_credito: cliente?.limite_credito || "",
            cliente_fiscal: cliente?.cliente_fiscal === true
        });

        setHayCambios(false);
    };

    const formularioValido = useMemo(() => {
        if (!form.nombre.trim()) return false;

        if (
            form.correo.trim() &&
            !form.correo.trim().toLowerCase().endsWith("@gmail.com")
        ) {
            return false;
        }

        return true;
    }, [form]);

    useEffect(() => {
        if (!mostrar) return;

        setForm({
            nombre: cliente?.nombre || "",
            documento: cliente?.documento || "",
            telefono: cliente?.telefono || "",
            correo: cliente?.email || "",
            direccion: cliente?.direccion || "",
            ciudad: cliente?.ciudad || "",
            sector: cliente?.sector || "",
            limite_credito: cliente?.limite_credito || "",
            cliente_fiscal: cliente?.cliente_fiscal === true
        });

    }, [mostrar, cliente]);

    const enviarCliente = async (e) => {
        e?.preventDefault();

        if (!formularioValido) return;



        await onSubmit?.({
            id: cliente?.id,
            nombre: form.nombre.trim(),
            documento: form.documento.trim(),
            telefono: form.telefono.trim(),
            correo: form.correo.trim(),
            direccion: form.direccion.trim(),
            ciudad: form.ciudad.trim(),
            sector: form.sector.trim(),
            limite_credito: form.limite_credito.trim(),
            cliente_fiscal: form.cliente_fiscal
        });

    };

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


    if (!mostrar) return


    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div
                className="blur-contenedor"
ref={contenidoRef} 
                style={{
                    maxWidth: "35rem",
                  
                }}

            >
                <div className="blur-encabezado">
                    <h2>Editar cliente</h2>
                    <button
                        className="boton-cerrar"
                        onClick={cerrarModal}
                        title="Cerrar"
                        type="button"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 640 640"
                            width={19}
                        >
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>

                <div className="contenido-scroll"

                  >
                    <form noValidate>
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
                                Nombre completo *
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="nombre"
                                value={form.nombre}
                                onChange={(e) =>
                                    cambiarInput(
                                        "nombre",
                                        capitalizarCadaPalabra(e.target.value)
                                    )
                                }
                                required
                            />
                        </div>

                        {mostrarClienteFiscal && <label
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                marginBottom: 15,
                                color: "var(--card)"
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={form.cliente_fiscal}
                                onChange={(e) =>
                                    cambiarInput("cliente_fiscal", e.target.checked)
                                }
                            />
                            Cliente fiscal
                        </label>}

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
                                Documento
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="documento"
                                value={form.documento}
                                onChange={(e) =>
                                    cambiarInput(
                                        "documento",
                                        todoMayuscula(e.target.value)
                                    )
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
                                    gap: 5
                                }}
                            >
                                Teléfono
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="telefono"
                                value={form.telefono}
                                onChange={(e) =>
                                    cambiarInput(
                                        "telefono",
                                        soloMasNumerosYGuiones(e.target.value)
                                    )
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
                                    gap: 5
                                }}
                            >
                                Correo eléctronico
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="correo"
                                value={form.correo}
                                onChange={(e) =>
                                    cambiarInput("correo", e.target.value)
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
                                    gap: 5
                                }}
                            >
                                Dirección
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="direccion"
                                value={form.direccion}
                                onChange={(e) =>
                                    cambiarInput(
                                        "direccion",
                                        primeraMayuscula(e.target.value)
                                    )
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
                                    gap: 5
                                }}
                            >
                                Ciudad
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="ciudad"
                                value={form.ciudad}
                                onChange={(e) =>
                                    cambiarInput(
                                        "ciudad",
                                        capitalizarCadaPalabra(e.target.value)
                                    )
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
                                    gap: 5
                                }}
                            >
                                Sector
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="sector"
                                value={form.sector}
                                onChange={(e) =>
                                    cambiarInput(
                                        "sector",
                                        capitalizarCadaPalabra(e.target.value)
                                    )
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
                                    gap: 5
                                }}
                            >
                                Limite de créditos
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="limite_credito"
                                value={form.limite_credito}
                                onChange={(e) =>
                                    cambiarInput(
                                        "limite_credito",
                                        soloEntradaDecimal(e.target.value)
                                    )
                                }
                                required
                            />
                        </div>
                    </form>
                </div>

                <div style={{
                    position: "sticky",
                    bottom: 0,
                    padding: ".5rem",
                    background: "var(--bg)",


                }}>
                    <button
                        className="boton-general"
                        style={{
                            marginTop: 0,
                            ...(hayCambios && formularioValido ? {} : { opacity: 0.3 })
                        }}
                        onClick={enviarCliente}
                        disabled={!hayCambios || !formularioValido || loader}
                    >
                        {loader ? (
                            <span className="loader-white"></span>
                        ) : (
                            "Guardar y salir"
                        )}
                    </button>
                    <button onClick={rehacerCambios} className="boton-general" style={{ marginTop: "0.5rem" }}>Rehacer cambios</button>
                </div>

            </div>

        </div>,
        document.body
    )
}