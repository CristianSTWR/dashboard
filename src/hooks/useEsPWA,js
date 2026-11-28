import { useEffect, useState } from "react";

export default function useEsPWA() {
    const [esPWA, setEsPWA] = useState(false);

    useEffect(() => {
        const detectarPWA = () => {
            const standaloneIOS =
                window.navigator.standalone === true;

            const standaloneGeneral =
                window.matchMedia("(display-mode: standalone)").matches;

            const standaloneAndroid =
                window.matchMedia("(display-mode: fullscreen)").matches;

            setEsPWA(
                standaloneIOS ||
                standaloneGeneral ||
                standaloneAndroid
            );
        };

        detectarPWA();

        window.addEventListener("resize", detectarPWA);

        return () => {
            window.removeEventListener("resize", detectarPWA);
        };
    }, []);

    return esPWA;
}