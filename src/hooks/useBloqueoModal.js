import { useEffect } from "react";

export default function useBloqueoModal(mostrar) {
    useEffect(() => {
        if (!mostrar) return;

        const body = document.body;
        const html = document.documentElement;

        const scrollY = window.scrollY;

        const propiedadesBody = [
            "position",
            "top",
            "left",
            "right",
            "width",
            "overflow"
        ];

        const estilosOriginales = {};

        propiedadesBody.forEach((propiedad) => {
            estilosOriginales[propiedad] = body.style[propiedad];
        });

        const overflowHtml = html.style.overflow;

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

            propiedadesBody.forEach((propiedad) => {
                body.style[propiedad] = estilosOriginales[propiedad];
            });

            html.style.overflow = overflowHtml;

            window.scrollTo(0, scrollY);
        };
    }, [mostrar]);
}