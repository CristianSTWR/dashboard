import { useEffect } from "react";

export default function useBloqueoModal(mostrar) {
    useEffect(() => {
        if (!mostrar) return;

        const scrollY = window.scrollY;

        const body = document.body;
        const html = document.documentElement;

        const bodyOverflow = body.style.overflow;
        const htmlOverflow = html.style.overflow;

        body.style.position = "fixed";
        body.style.top = `-${scrollY}px`;
        body.style.left = "0";
        body.style.right = "0";
        body.style.width = "100%";
        body.style.overflow = "hidden";

        html.style.overflow = "hidden";

        return () => {
            body.style.position = "";
            body.style.top = "";
            body.style.left = "";
            body.style.right = "";
            body.style.width = "";
            body.style.overflow = bodyOverflow;

            html.style.overflow = htmlOverflow;

            window.scrollTo(0, scrollY);
        };
    }, [mostrar]);
}