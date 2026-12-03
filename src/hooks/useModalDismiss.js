
import { useCallback, useEffect, useRef } from "react";
import "../styles/modal-animations.css";

const DURACION_CIERRE_MODAL = 200;

const modalesActivos = [];
let listenersInstalados = false;

const cerrarModalSuperiorConEscape = (event) => {
    if (event.key !== "Escape") return;

    const modalSuperior = modalesActivos[modalesActivos.length - 1];
    if (!modalSuperior) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    modalSuperior.cerrar();
};

const cerrarModalSuperiorAlHacerClickAfuera = (event) => {
    const modalSuperior = modalesActivos[modalesActivos.length - 1];

    if (!modalSuperior) return;

    const contenido = modalSuperior.contenidoRef.current;

    if (!contenido || contenido.contains(event.target)) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const debeEvitarCierre = modalSuperior.antesDeCerrar?.(event);

    if (debeEvitarCierre) return;

    modalSuperior.cerrar();
};

const instalarListeners = () => {
    if (listenersInstalados) return;

    document.addEventListener("keydown", cerrarModalSuperiorConEscape, true);
    document.addEventListener(
        "pointerdown",
        cerrarModalSuperiorAlHacerClickAfuera,
        true
    );

    listenersInstalados = true;
};

const quitarListeners = () => {
    if (!listenersInstalados || modalesActivos.length > 0) return;

    document.removeEventListener(
        "keydown",
        cerrarModalSuperiorConEscape,
        true
    );

    document.removeEventListener(
        "pointerdown",
        cerrarModalSuperiorAlHacerClickAfuera,
        true
    );

    listenersInstalados = false;
};

export const cerrarModalSuperior = () => {
    const modalSuperior = modalesActivos[modalesActivos.length - 1];
    modalSuperior?.cerrar();
};

export default function useModalDismiss(
    activo,
    onClose,
    contenidoRef,
    antesDeCerrar
) {
    const onCloseRef = useRef(onClose);
    const antesDeCerrarRef = useRef(antesDeCerrar);

    const temporizadorCierreRef = useRef(null);
    const cierreSolicitadoRef = useRef(false);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        antesDeCerrarRef.current = antesDeCerrar;
    }, [antesDeCerrar]);

    const cerrarModal = useCallback(() => {
        if (cierreSolicitadoRef.current) return;

        const raizModal = contenidoRef.current?.closest(".blur");

        if (!raizModal) {
            onCloseRef.current?.();
            return;
        }

        cierreSolicitadoRef.current = true;
        raizModal.classList.add("modal-cerrando");

        const duracionCierre = window.matchMedia?.(
            "(prefers-reduced-motion: reduce)"
        ).matches
            ? 1
            : DURACION_CIERRE_MODAL;

        temporizadorCierreRef.current = window.setTimeout(() => {
            temporizadorCierreRef.current = null;

            onCloseRef.current?.();

            window.requestAnimationFrame(() => {
                raizModal.classList.remove("modal-cerrando");
                cierreSolicitadoRef.current = false;
            });
        }, duracionCierre);
    }, [contenidoRef]);

    useEffect(() => {
        if (!activo) return undefined;

        const modal = {
            contenidoRef,
            cerrar: cerrarModal,
            antesDeCerrar: (event) =>
                antesDeCerrarRef.current?.(event)
        };

        modalesActivos.push(modal);
        instalarListeners();

        return () => {
            if (temporizadorCierreRef.current !== null) {
                window.clearTimeout(temporizadorCierreRef.current);
                temporizadorCierreRef.current = null;
            }

            cierreSolicitadoRef.current = false;

            const indice = modalesActivos.indexOf(modal);

            if (indice !== -1) {
                modalesActivos.splice(indice, 1);
            }

            quitarListeners();
        };
    }, [activo, contenidoRef, cerrarModal]);

    return cerrarModal;
}
