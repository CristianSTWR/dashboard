import { useEffect } from "react";

export default function useBloqueoModal(abierto) {
    useEffect(() => {
        if (!abierto) return;

        const body = document.body;
        const html = document.documentElement;
        const scrollY = window.scrollY;

        const anterior = {
            position: body.style.position,
            top: body.style.top,
            left: body.style.left,
            right: body.style.right,
            width: body.style.width,
            overflow: body.style.overflow,
            htmlOverflow: html.style.overflow
        };

        body.classList.add("modal-abierto");

        body.style.position = "fixed";
        body.style.top = `-${scrollY}px`;
        body.style.left = "0";
        body.style.right = "0";
        body.style.width = "100%";
        body.style.overflow = "hidden";

        html.style.overflow = "hidden";

        return () => {
            body.classList.remove("modal-abierto");

            Object.assign(body.style, {
                position: anterior.position,
                top: anterior.top,
                left: anterior.left,
                right: anterior.right,
                width: anterior.width,
                overflow: anterior.overflow
            });

            html.style.overflow = anterior.htmlOverflow;

            window.scrollTo(0, scrollY);
        };
    }, [abierto]);
}