import { useCallback, useEffect, useRef, useState } from "react";

const DURACION_TOAST = 4000;

export default function useToast(initialState = {
    msg: "",
    type: "",
    visible: false
}) {
    const [toast, setToastState] = useState(initialState);
    const toastRef = useRef(toast);
    const timeoutRef = useRef(null);

    const setToast = useCallback((actualizar) => {
        const siguiente =
            typeof actualizar === "function"
                ? actualizar(toastRef.current)
                : actualizar;

        toastRef.current = siguiente;
        setToastState(siguiente);

        if (timeoutRef.current !== null) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }

        if (siguiente?.visible) {
            timeoutRef.current = setTimeout(() => {
                timeoutRef.current = null;
                const oculto = {
                    ...toastRef.current,
                    visible: false
                };
                toastRef.current = oculto;
                setToastState(oculto);
            }, DURACION_TOAST);
        }
    }, []);

    useEffect(() => () => {
        if (timeoutRef.current !== null) {
            clearTimeout(timeoutRef.current);
        }
    }, []);

    return [toast, setToast];
}
