import { useEffect, useState, useMemo,useRef  } from "react";
import "../styles/cajas-config.css";
import { formatoMoneda, formatearFechaHora } from "../hooks/Helper";
import Tooltip from "../components/Tooltip";
import { X, Plus , Package, Barcode, DollarSign, Boxes } from "lucide-react";
import { createPortal } from "react-dom";
import useBloqueoModal from "../hooks/useBloqueoModal";
import useEsPWA from "../hooks/useEsPWA";
import useModalDismiss from "../hooks/useModalDismiss";

export default function VerSesionModal({
    mostrar,
    suplidor,
    mostrarVerSuplidor,
    setMostrarVerSuplidor,
    setSuplidorSeleccionado,
    setToast,
    cajasConfig
}) {


    const [tabActiva, setTabActiva] = useState("general");
    useBloqueoModal(mostrar);
    const esPWA = useEsPWA();
    const contenidoRef = useRef(null);
    const cerrarModal = useModalDismiss(
        mostrar,
        () => setMostrarVerSuplidor(false),
        contenidoRef,
  
    );

    useEffect(() => {

        if (mostrar) {

            setTabActiva("general");

        }

    }, [suplidor?.id]);

    if (!mostrar) return null;
    return createPortal(
        <div className={`blur ${esPWA ? "es-pwa" : ""}`}>
            <div ref={contenidoRef} className={`blur-contenedor ${tabActiva === "movimientos" ? "expandido" : ""}`}>
                <div className="blur-encabezado">

                    <div>
                        <h2>{suplidor?.nombre}</h2>
                        <p>
                            <em
                                style={{
                                    padding: 0,
                                    margin: 0,

                                    color: "var(--muted)",
                                    fontSize: ".8rem",
                                }}
                            >
                                {`Creado el ${formatearFechaHora(suplidor.created_at)}`}
                            </em>
                        </p>
                    </div>

                    <button className="boton-cerrar" onClick={() => {
                        if (mostrarVerSuplidor) {
                            setMostrarVerSuplidor(false);
                            setSuplidorSeleccionado(null)
                            return;
                        }
                    }} title="Cerrar">
                        <X size={26} color="var(--muted)" />
                    </button>




                </div>



                <div className="contenido-scroll">



                    <div className="detalle-secciones">

                        <section
                            className="seccion-detalle"

                        >
                            <h3
                                style={{ marginBottom: "1rem" }}
                                className="titulo-seccion"
                            >
                                Información del suplidor
                            </h3>

                            <div className="grid">

                                <div className="card">
                                    <p className="label">
                                        Número suplidor
                                    </p>

                                    <p className="valor">
                                        #{suplidor?.numero_suplidor || "-"}
                                    </p>
                                </div>

                                <div className="card">
                                    <p className="label">
                                        Nombre
                                    </p>

                                    <p className="valor">
                                        {suplidor?.nombre || "-"}
                                    </p>
                                </div>

                                <div className="card">
                                    <p className="label">
                                        Estado
                                    </p>

                                    <p
                                        className="valor"
                                        style={{
                                            color:
                                                suplidor?.activo
                                                    ? "green"
                                                    : "#f87171"
                                        }}
                                    >
                                        {
                                            suplidor?.activo
                                                ? "Activo"
                                                : "Inactivo"
                                        }
                                    </p>
                                </div>

                                <div className="card">
                                    <p className="label">
                                        RNC
                                    </p>

                                    <p className="valor">
                                        {suplidor?.rnc || "-"}
                                    </p>
                                </div>

                                <div className="card">
                                    <p className="label">
                                        Contacto
                                    </p>

                                    <p className="valor">
                                        {suplidor?.contacto || "-"}
                                    </p>
                                </div>

                                <div className="card">
                                    <p className="label">
                                        Teléfono
                                    </p>

                                    <p className="valor">
                                        {suplidor?.telefono || "-"}
                                    </p>
                                </div>




                                <div className="card">
                                    <p className="label">
                                        Última compra
                                    </p>

                                    <p className="valor">
                                        {
                                            suplidor.ultima_compra_fecha
                                                ? formatearFechaHora(suplidor.ultima_compra_fecha)
                                                : "Sin compras"
                                        }

                                    </p>
                                </div>







                            </div>
                        </section>


                        <section className="seccion-detalle">
                            <div className="grid">
                                <div className="card full">
                                    <p className="label">Correo eléctronico</p>
                                    <p className="valor">
                                        {suplidor?.correo || "-"}
                                    </p>
                                </div>
                                <div className="card full">
                                    <p className="label">Dirección</p>
                                    <p className="valor">
                                        {suplidor?.direccion || "-"}
                                    </p>
                                </div>

                            </div>
                        </section>





                    </div>
                </div>
            </div>
        </div>,
        document.body
    )

}