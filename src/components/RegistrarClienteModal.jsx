import { useState, useMemo, useEffect, useRef } from "react";
import {
    inputStyles,
    capitalizarCadaPalabra,
    todoMayuscula,
    soloMasNumerosYGuiones,
    primeraMayuscula,
    soloEntradaDecimal,
    validarGmail
} from "../hooks/Helper";
import { createPortal } from "react-dom";
import useEsPWA from "../hooks/useEsPWA";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useModalDismiss from "../hooks/useModalDismiss";

export default function RegistrarClienteModal({
    mostrar,
    onClose,
    onSubmit,
    loader,
    mostrarClienteFiscal = false
}) {
    const [form, setForm] = useState({
        nombre: "",
        documento: "",
        telefono: "",
        correo: "",
        direccion: "",
        ciudad: "",
        sector: "",
        creditos: "",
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

    const [mostrarMas, setMostrarMas] = useState(false);

    useEffect(() => {
        if (mostrar) {
            setForm((prev) => ({
                ...prev,
                cliente_fiscal: false
            }));
        }
    }, [mostrar]);



    const cambiarInput = (campo, valor) => {
        setForm((prev) => ({
            ...prev,
            [campo]: valor
        }));
    };

    const formularioValido = useMemo(() => {
        if (!form.nombre.trim()) return false;


        if (form.correo.trim()) {
            if (!validarGmail(form.correo)) return false;
        }

        return true;
    }, [form]);

    const handleSubmit = async (e) => {
        e?.preventDefault();

        if (!formularioValido) return;



        await onSubmit?.({
            nombre: form.nombre.trim(),
            documento: form.documento.trim(),
            telefono: form.telefono.trim(),
            correo: form.correo.trim(),
            direccion: form.direccion.trim(),
            ciudad: form.ciudad.trim(),
            sector: form.sector.trim(),
            creditos: form.creditos.trim(),
            cliente_fiscal: form.cliente_fiscal
        });

    };

    useEffect(() => {
        if (mostrar) {
            setForm({
                nombre: "",
                documento: "",
                telefono: "",
                correo: "",
                direccion: "",
                ciudad: "",
                sector: "",
                creditos: "",
                cliente_fiscal: false
            });

            setMostrarMas(false);
        }
    }, [mostrar]);
    
    if (!mostrar) return null;
    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div
                ref={contenidoRef}
                className="blur-contenedor"
            >
                <div className="blur-encabezado">
                    <h2>Registrar cliente</h2>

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

                <div className="cuerpo contenido-scroll">
                    <div>
                        <form
                            onSubmit={handleSubmit}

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
                                    marginBottom: 5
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

                            <button
                                type="button"
                                className="btn-mas-info"

                                onClick={() => setMostrarMas(!mostrarMas)}
                            >
                                {mostrarMas
                                    ? "Ocultar informaciones"
                                    : "Agregar más informaciones"}
                            </button>

                            {mostrarMas && (
                                <div>
                                    <p
                                        style={{
                                            color: "var(--card)",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Más informaciones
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
                                            name="creditos"
                                            value={form.creditos}
                                            onChange={(e) =>
                                                cambiarInput(
                                                    "creditos",
                                                    soloEntradaDecimal(e.target.value)
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                </div>
                            )}
                        </form>
                    </div>
                </div>

                <div className="acciones" style={{ padding: "0 .5rem" }}>
                    <button
                        className="boton-general"
                        onClick={handleSubmit}
                        style={{
                            backgroundColor: formularioValido ? "var(--card)" : "#bfc3c7",

                        }}
                        disabled={!formularioValido || loader}
                    >
                        {loader ? (
                            <span className="loader-white"></span>
                        ) : (
                            "Registrar cliente"
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}