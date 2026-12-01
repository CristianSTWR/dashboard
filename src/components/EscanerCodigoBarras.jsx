
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import useModalDismiss from "../hooks/useModalDismiss";

function EscanerCodigoBarras({ mostrar, onClose, onDetected }) {
    const videoRef = useRef(null);
    const controlsRef = useRef(null);
    const contenidoRef = useRef(null);
    const [error, setError] = useState("");
    const [linterna, setLinterna] = useState(false);
    const cerrarModal = useModalDismiss(mostrar, onClose, contenidoRef);

    useEffect(() => {
        if (!mostrar) return;

        let cancelado = false;
        let detectado = false;
        const reader = new BrowserMultiFormatReader();

        const iniciar = async () => {
            try {
                setError("");

                const controls = await reader.decodeFromVideoDevice(
                    undefined,
                    videoRef.current,
                    (result) => {
                        if (result && !detectado && !cancelado) {
                            detectado = true;
                            onDetected(result.getText());
                        }
                    }
                );

                if (cancelado) {
                    controls.stop();
                } else {
                    controlsRef.current = controls;
                }
            } catch (err) {
                if (!cancelado) {
                    setError(
                        err.name === "NotAllowedError"
                            ? "Debes permitir el acceso a la cámara."
                            : "No se pudo iniciar la cámara. Verifica los permisos."
                    );
                }
            }
        };

        iniciar();

        return () => {
            cancelado = true;
            controlsRef.current?.stop();
            controlsRef.current = null;
        };
    }, [mostrar, onDetected]);

    const alternarLinterna = async () => {
        const video = videoRef.current;
        const track = video?.srcObject?.getVideoTracks()?.[0];

        if (!track) return;

        try {
            await track.applyConstraints({
                advanced: [{ torch: !linterna }]
            });

            setLinterna(!linterna);
        } catch {
            setError("La cámara de este dispositivo no permite controlar la linterna.");
        }
    };

    if (!mostrar) return null;

    return (
        <div className="blur">
            <div ref={contenidoRef} className="escaner-modal">
                <div className="escaner-header">
                    <h3>Escanear código de barras</h3>
                    <button type="button" onClick={cerrarModal}>✕</button>
                </div>

                <div className="escaner-video-container">
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                    />

                    <div className="escaner-marco">
                        <span />
                    </div>
                </div>

                {error && (
                    <p className="escaner-error">{error}</p>
                )}

                <p className="escaner-instruccion">
                    Coloca el código de barras dentro del recuadro.
                </p>

                <div className="escaner-acciones">
                    <button type="button" onClick={alternarLinterna}>
                        {linterna ? "Apagar linterna" : "Encender linterna"}
                    </button>

                    <button type="button" onClick={cerrarModal}>
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}

export default EscanerCodigoBarras;
