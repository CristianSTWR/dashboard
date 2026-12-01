import { useEffect, useState } from "react";

export default function useEsPWA() {
    const [esPWA, setEsPWA] = useState(false);

    useEffect(() => {
        const modosPWA = [
            window.matchMedia("(display-mode: standalone)"),
            window.matchMedia("(display-mode: fullscreen)"),
            window.matchMedia("(display-mode: minimal-ui)"),
            window.matchMedia("(display-mode: window-controls-overlay)")
        ];

        const detectarPWA = () => {
            const instalada =
                window.navigator.standalone === true ||
                modosPWA.some((modo) => modo.matches);

            if (instalada) setEsPWA(true);
        };

        detectarPWA();
        modosPWA.forEach((modo) => {
            if (modo.addEventListener) {
                modo.addEventListener("change", detectarPWA);
            } else {
                modo.addListener(detectarPWA);
            }
        });
        window.addEventListener("pageshow", detectarPWA);

        return () => {
            modosPWA.forEach((modo) => {
                if (modo.removeEventListener) {
                    modo.removeEventListener("change", detectarPWA);
                } else {
                    modo.removeListener(detectarPWA);
                }
            });
            window.removeEventListener("pageshow", detectarPWA);
        };
    }, []);

    return esPWA;
}