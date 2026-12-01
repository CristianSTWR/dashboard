import { useEffect, useRef } from "react";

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
    const contenido = modalSuperior?.contenidoRef.current;

    if (!contenido || contenido.contains(event.target)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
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

    document.removeEventListener("keydown", cerrarModalSuperiorConEscape, true);
    document.removeEventListener(
        "pointerdown",
        cerrarModalSuperiorAlHacerClickAfuera,
        true
    );
    listenersInstalados = false;
};

export default function useModalDismiss(activo, onClose, contenidoRef) {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!activo) return undefined;

        const modal = {
            contenidoRef,
            cerrar: () => onCloseRef.current?.()
        };

        modalesActivos.push(modal);
        instalarListeners();

        return () => {
            const indice = modalesActivos.indexOf(modal);
            if (indice !== -1) modalesActivos.splice(indice, 1);
            quitarListeners();
        };
    }, [activo, contenidoRef]);
}
