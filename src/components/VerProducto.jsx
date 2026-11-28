import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Package, Barcode, DollarSign, Boxes } from "lucide-react";
import "../styles/ver-producto.css";

const formatoMoneda = (valor) =>
    new Intl.NumberFormat("es-DO", {
        style: "currency",
        currency: "DOP",
        minimumFractionDigits: 2
    }).format(Number(valor || 0));

const formatearStock = (valor, permitirDecimal) =>
    new Intl.NumberFormat("es-DO", {
        maximumFractionDigits: permitirDecimal ? 3 : 0
    }).format(Number(valor || 0));

const normalizarItbis = (valor) => {
    const tasa = Number(valor || 0);
    return tasa > 0 && tasa <= 1 ? tasa * 100 : tasa;
};

export default function VerProducto({ mostrar, producto, onClose }) {
    const [tabActiva, setTabActiva] = useState("general");

    if (!mostrar || !producto) return null;

    const tasaItbis = normalizarItbis(producto.itbis);

    const precioConItbis =
        Number(producto.precio || 0) * (1 + tasaItbis / 100);

    const estadoStock =
        Number(producto.stock) === 0
            ? { label: "Agotado", clase: "agotado" }
            : Number(producto.stock) <= Number(producto.stock_minimo || 0)
                ? { label: "Stock bajo", clase: "bajo" }
                : { label: "Disponible", clase: "disponible" };

    const codigoPrincipal = producto.es_balanza
        ? producto.codigo_balanza
        : producto.codigo_barras || producto.codigo_interno;

    useEffect(() => {
        const esSafari =
            /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

        document.body.classList.toggle("es-safari", esSafari);

        return () => {
            document.body.classList.remove("es-safari");
        };
    }, []);

    useEffect(() => {
        if (!mostrar) return;

        const scrollY = window.scrollY;
        const body = document.body;
        const html = document.documentElement;

        const estilosAnteriores = {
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

            body.style.position = estilosAnteriores.position;
            body.style.top = estilosAnteriores.top;
            body.style.left = estilosAnteriores.left;
            body.style.right = estilosAnteriores.right;
            body.style.width = estilosAnteriores.width;
            body.style.overflow = estilosAnteriores.overflow;

            html.style.overflow = estilosAnteriores.htmlOverflow;

            window.scrollTo(0, scrollY);
        };
    }, [mostrar]);

    return createPortal(
        <div className="blur">
            <div className="blur-contenedor ver-producto-contenedor" style={{

                maxHeight: "80vh",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                padding: "0 .2rem",
                margin: 0,

            }}>

                <div className="blur-encabezado">
                    <div>
                        <h2>{producto.nombre}</h2>

                        <p>
                            <em>
                                {producto.created_at
                                    ? `Agregado el ${new Date(producto.created_at).toLocaleDateString("es-DO")}`
                                    : "Información del producto"}
                            </em>
                        </p>
                    </div>

                    <button
                        className="boton-cerrar"
                        onClick={onClose}
                        title="Cerrar"
                        aria-label="Cerrar detalles"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="tabs">
                    <button
                        onClick={() => setTabActiva("general")}
                        className={tabActiva === "general" ? "activo" : ""}
                    >
                        General
                    </button>

                    <button
                        onClick={() => setTabActiva("historial-stock")}
                        className={tabActiva === "historial-stock" ? "activo" : ""}
                    >
                        Historial de stock
                    </button>
                </div>

                <div className="contenido-scroll">
                    {tabActiva === "general" ? (
                        <div className="detalle-secciones">

                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion">

                                    Información general
                                </h3>

                                <div className="grid">
                                    <div className="card">
                                        <p className="label">Habilitado</p>
                                        <p
                                            className="valor"
                                            style={{
                                                color: producto.activo
                                                    ? "green"
                                                    : "rgb(220,75,75)"
                                            }}
                                        >
                                            {producto.activo ? "Sí" : "No"}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Tipo</p>
                                        <p className="valor">
                                            {producto.es_balanza ? "Balanza" : "Normal"}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Unidad</p>
                                        <p className="valor">
                                            {producto.unidad_nombre || "-"}
                                        </p>
                                    </div>

                                    <div className={`card estado ${estadoStock.clase}`}>
                                        <p className="label">Estado del stock</p>
                                        <p className="valor">
                                            {estadoStock.label}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion">

                                    Precios
                                </h3>

                                <div className="grid">
                                    <div className="card">
                                        <p className="label">Costo</p>
                                        <p className="valor">
                                            {formatoMoneda(producto.costo)}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Precio</p>
                                        <p className="valor">
                                            {formatoMoneda(producto.precio)}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">ITBIS</p>
                                        <p className="valor">{tasaItbis}%</p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Precio con ITBIS</p>
                                        <p className="valor">
                                            {formatoMoneda(precioConItbis)}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Margen de ganancia</p>
                                        <p className="valor">
                                            {producto.margen ?? 0}%
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion">

                                    Inventario
                                </h3>

                                <div className="grid">
                                    <div className="card">
                                        <p className="label">Stock actual</p>
                                        <p className="valor">
                                            {formatearStock(
                                                producto.stock,
                                                producto.permitir_decimal
                                            )}
                                        </p>
                                    </div>

                                    <div className="card">
                                        <p className="label">Stock mínimo</p>
                                        <p className="valor">
                                            {formatearStock(
                                                producto.stock_minimo,
                                                producto.permitir_decimal
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="seccion-detalle">
                                <h3 className="titulo-seccion">

                                    Códigos
                                </h3>

                                <div className="grid">
                                    <div className="card full">
                                        <p className="label">Código interno</p>
                                        <p className="valor">
                                            {producto.codigo_interno || "-"}
                                        </p>
                                    </div>

                                    <div className="card full">
                                        <p className="label">Código de barras</p>
                                        <p className="valor">
                                            {producto.codigo_barras || "-"}
                                        </p>
                                    </div>

                                    <div className="card full">
                                        <p className="label">Código de balanza</p>
                                        <p className="valor">
                                            {producto.codigo_balanza || "-"}
                                        </p>
                                    </div>

                                    <div className="card full">
                                        <p className="label">Código principal</p>
                                        <p className="valor">
                                            {codigoPrincipal || "-"}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        </div>
                    ) : (
                        <div className="historial-stock">
                            <div className="historial-web-pendiente">
                                <Package size={30} />
                                <h3>Historial de stock</h3>
                                <p>
                                    Conectaremos esta sección al historial de movimientos
                                    mediante la API de FactuPlus.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}