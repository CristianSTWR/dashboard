import { useState, useMemo , useRef } from "react";
import {
    inputStyles,
    capitalizarCadaPalabra,
    todoMayuscula,
    soloMasNumerosYGuiones,
    primeraMayuscula,
    soloEntradaDecimal,
    validarGmail
} from "../hooks/Helper";

import useBloqueoModal from "../hooks/useBloqueoModal";
import useEsPWA from "../hooks/useEsPWA";

import { createPortal } from "react-dom";
import useModalDismiss from "../hooks/useModalDismiss";

export default function RegistrarSuplidorModal({
    mostrar,
    setMostrarRegistrarSuplidor,
    mostrarRegistrarSuplidor,
    loaderRegistrarSuplidor,
    setLoaderRegistrarSuplidor,
    onSubmit,
    loader
}) {

    const [form, setForm] = useState({
        nombre: "",
        documento: "",
        telefono: "",
        contacto: "",
        correo: "",
        direccion: ""

    });

    useBloqueoModal(mostrar);
    
    const esPWA = useEsPWA();
    const contenidoRef = useRef(null);

    const [mostrarMas, setMostrarMas] = useState(false);

    const cerrarModal = useModalDismiss(
            mostrar,
            () => setMostrarRegistrarSuplidor(false),
            contenidoRef
         
        );

    const formularioValido = useMemo(() => {
        if (!form.nombre.trim()) return false;


           if (form.correo.trim()) {
              if (!validarGmail(form.correo)) return false;
          } 

        return true;
    }, [form]);

    const cambiarInput = (campo, valor) => {
        setForm((prev) => ({
            ...prev,
            [campo]: valor
        }));
    };

    const handleSubmit = async (e) => {
    
        e?.preventDefault();
        console.log("Formulario enviado con datos:", form);
    
        if (!formularioValido) return;
    
    
    
        await onSubmit?.({
          nombre: form.nombre.trim(),
          documento: form.documento.trim(),
          contacto: form.contacto.trim(),
          telefono: form.telefono.trim(),
          correo: form.correo.trim(),
          direccion: form.direccion.trim()
        });
    
      };



    if (!mostrar) return null

    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div className="blur-contenedor" ref={contenidoRef}>
                <div className="blur-encabezado">
                    <h2>Registrar suplidor</h2>

                    <button
                        className="boton-cerrar"
                        onClick={() => cerrarModal()}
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
                    <form onSubmit={handleSubmit}
                    id="formulario-registrar-suplidor"
                        style={{
                            paddingLeft: "0.5rem",
                            paddingRight: "0.5rem",
                            marginTop: "1rem"
                        }}>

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
                                Nombre *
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
                                        primeraMayuscula(e.target.value)
                                    )
                                }
                                required
                            />
                        </div>

                        {/*  */}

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
                                
                            />
                        </div>

                        {/*  */}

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
                                Contacto
                            </label>

                            <input
                                className="input-field-two factor-input"
                                type="text"
                                style={inputStyles.base}
                                name="contacto"
                                value={form.contacto}
                                onChange={(e) =>
                                    cambiarInput(
                                        "contacto",
                                        capitalizarCadaPalabra(e.target.value)
                                    )
                                }
                                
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
                                
                            />
                        </div>

                        {/*  */}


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
                                
                            />
                        </div>

                   
                        
             


                    </form>

                         
                </div>
                <div className="acciones" style={{ padding: "0 .5rem" }}>

                            <button
                                className="boton-general"
                                type="submit"
                                form="formulario-registrar-suplidor"
                               
                                style={{
                                    backgroundColor: formularioValido ? "var(--card)" : "#bfc3c7",

                                }}
                                disabled={!formularioValido || loaderRegistrarSuplidor}
                            >
                                {loaderRegistrarSuplidor ? (
                                    <span className="loader-white"></span>
                                ) : (
                                    "Registrar suplidor"
                                )}
                            </button>

                        </div>
            </div>
        </div>,
        document.body
    )
}