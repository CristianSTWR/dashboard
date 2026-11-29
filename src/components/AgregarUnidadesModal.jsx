import { useEffect, useState, useMemo, useRef } from "react";

import useUppercaseInput from "../hooks/inputMayuscula";
import { inputStyles } from "../hooks/Helper";

function AgregarUnidadesModal({ mostrar, loader, onClose, onSubmit }) {
    if (!mostrar) return null;

    const [unidadesTemp, setUnidadesTemp] = useState([]);
    const [nombre, setNombre] = useState("");
    const [plural, setPlural] = useState("");
    const [permitirDecimal, setPermitirDecimal] = useState(false);
    const [pluralEditado, setPluralEditado] = useState(false);
    const inputRef = useRef(null);

    const nombreInput = useUppercaseInput("", {
        trimSpaces: true,
        capitalizeFirst: true,
    });

    const pluralInput = useUppercaseInput("", {
        trimSpaces: true,
        capitalizeFirst: true,
    });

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

    const sugerirPlural = (texto) => {
        const valor = (texto || "").trim();

        if (!valor) return "";

        const palabra = valor.toLowerCase();

        // palabras que terminan en z: luz -> luces
        if (palabra.endsWith("z")) {
            return `${valor.slice(0, -1)}ces`;
        }

        // terminaciones comunes que normalmente solo agregan "s"
        if (
            palabra.endsWith("a") ||
            palabra.endsWith("e") ||
            palabra.endsWith("i") ||
            palabra.endsWith("o") ||
            palabra.endsWith("u")
        ) {
            return `${valor}s`;
        }

        // si termina en s o x, muchas veces queda igual
        if (palabra.endsWith("s") || palabra.endsWith("x")) {
            return valor;
        }

        // caso general
        return `${valor}es`;
    };

    const formularioValido = useMemo(() => {
        if (!nombre.trim()) return false;
        if (!plural.trim()) return false;
        return true;
    }, [nombre, plural]);

    const handleAgregar = (e) => {
        e.preventDefault();
        if (loader) return;
        if (!formularioValido) return;

        const nuevaUnidad = {
            nombre: nombre.trim(),
            plural: plural.trim(),
            permitir_decimal: permitirDecimal,
        };

        setUnidadesTemp((prev) => [nuevaUnidad, ...prev]);
        resetFields();
    };

    const handleEnviarTodos = async () => {
        if (unidadesTemp.length === 0 || loader) return;

        try {
            await onSubmit(unidadesTemp);

            setUnidadesTemp([]);
            onClose();

        } catch (error) {
            console.error("ERROR ENVIANDO UNIDADES:", error);
        }
    };

    const resetFields = () => {
        setNombre("");
        setPlural("");
        setPermitirDecimal(false);

        nombreInput.setValue("");
        pluralInput.setValue("");

        setTimeout(() => {
            inputRef.current?.focus();
        }, 0);
    };

    const handleEliminar = (index) => {
        if (loader) return;
        setUnidadesTemp((prev) => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="blur">

            <div className="blur-contenedor">
                <div className="blur-encabezado">
                    <h2>Agregar nueva unidad</h2>
                    <button onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={19}>
                            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
                        </svg>
                    </button>
                </div>

                <div className="cuerpo-agregar-unidad">
                    <form
                        onSubmit={handleAgregar}
                        autoComplete="off"
                        noValidate
                        style={{
                            marginTop: "0.5rem",
                            display: "flex",
                            flexDirection: "column",
                            paddingBottom: "1rem",
                            marginLeft: "1rem",
                            marginRight: "1rem",
                        }}
                    >
                        <div
                            className="input-two"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: 7,
                                marginBottom: 15,
                                marginTop: 10,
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
                                Nombre unidad
                            </label>

                            <input
                                ref={inputRef}
                                className="input-field-two nombre-input"
                                type="text"
                                name="nombre"
                                value={nombreInput.value}
                                onChange={(e) => {
                                    nombreInput.onChange(e);
                                    const value = e.target.value;
                                    setNombre(value);

                                    if (!pluralEditado) {
                                        const pluralSugerido = sugerirPlural(value);
                                        setPlural(pluralSugerido);
                                        pluralInput.setValue(pluralSugerido);
                                    }
                                }}
                                style={inputStyles.base}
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
                                marginBottom: 2,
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
                                Plural
                            </label>

                            <input
                                className="input-field-two nombre-input"
                                type="text"
                                name="plural"
                                value={pluralInput.value}
                                onChange={(e) => {
                                    pluralInput.onChange(e);
                                    setPlural(e.target.value);
                                    setPluralEditado(true);
                                }}
                                style={inputStyles.base}
                                required
                            />
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                marginBottom: 15,
                                marginTop: 5,
                            }}
                        >
                            <input
                                type="checkbox"
                                id="permitirDecimal"
                                checked={permitirDecimal}
                                onChange={(e) => setPermitirDecimal(e.target.checked)}
                            />
                            <label htmlFor="permitirDecimal" style={{ cursor: "pointer" }}>
                                Permitir decimales
                            </label>
                        </div>

                        {(nombre.trim() || plural.trim()) && (
                            <div
                                style={{
                                    backgroundColor: "var(--muted2)",
                                    borderRadius: "8px",
                                    padding: "0.7rem",
                                    marginBottom: "1rem",
                                    color: "var(--card)",
                                }}
                            >
                                <p style={{ margin: "0 0 4px 0" }}>
                                    <strong>Vista previa:</strong>
                                </p>
                                <p style={{ margin: 0 }}>
                                    1 {nombre.trim() || "Unidad"} / 2 {plural.trim() || "Unidades"}
                                    {" · "}
                                    {permitirDecimal ? "Acepta decimales" : "No acepta decimales"}
                                </p>
                            </div>
                        )}

                        <div className="acciones-registrar-gastos">
                            <button
                                type="submit"
                                className="boton-general"
                                disabled={!formularioValido}
                                style={{
                                    backgroundColor: formularioValido ? "var(--card)" : "#bfc3c7",
                                    marginTop: 0,
                                }}
                            >
                                Agregar unidad
                            </button>
                        </div>
                    </form>

                    {unidadesTemp.length > 0 && (
                        <div className="unidades-agregados-contenedor">
                            <h3>Unidades agregadas</h3>
                            <div
                                style={{
                                    border: "2px solid var(--muted2)",
                                    borderBottomLeftRadius: "8px",
                                    borderBottomRightRadius: "8px",
                                    padding: ".2rem",
                                }}
                            >
                                <div className="unidades-agregados-get">
                                    {unidadesTemp.map((m, i) => (
                                        <p
                                            key={i}
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                border: "1px solid var(--muted2)",
                                                margin: ".2rem",
                                                borderRadius: "3px",
                                                padding: ".5rem",
                                                gap: "1rem",
                                            }}
                                        >
                                            <span>
                                                {m.nombre} / {m.plural} ·{" "}
                                                {m.permitir_decimal ? "Con decimales" : "Sin decimales"}
                                            </span>
                                            <button type="button" onClick={() => handleEliminar(i)}>
                                                Eliminar
                                            </button>
                                        </p>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {unidadesTemp.length > 0 && (
                    <div className="acciones-registrar-unidades">
                        <button
                            className="boton-general boton-enviar-unidades"
                            onClick={handleEnviarTodos}
                        >

                            {loader ? <span className="loader-white"></span> : "Enviar todas las unidades"}
                        </button>
                    </div>
                )}
            </div>
        </div>

    );
}

export default AgregarUnidadesModal;