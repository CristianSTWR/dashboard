import { useCallback, useEffect, useState, useRef } from "react";
import {
    Search,
    Package,
    Plus,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    X,
    Eye,
    PackagePlus,
    PackageMinus,
    Pencil,
    Trash2
} from "lucide-react";

import VerProducto from "../components/VerProducto";
import AgregarStockModal from "../components/AgregarStockModal";
import AgregarProductosModal from "../components/AgregarProductosModal";
import UnidadesModal from "../components/UnidadesModal";
import ReducirStockModal from "../components/ReducirStockModal";

import EditarProductoModal from "../components/EditarProductoModal";
import EliminarProductoModal from "../components/EliminarProductoModal";
import API, { apiFetch } from "../config/apiClient";
import Loader from "../components/Loader";
import Toast from "../components/Toast";
import "../styles/inventario.css";
import "../styles/pagina.css";
import useToast from "../hooks/useToast";
import { cerrarModalSuperior } from "../hooks/useModalDismiss";


const formatoMoneda = (valor) =>
    new Intl.NumberFormat("es-DO", {
        style: "currency",
        currency: "DOP",
        minimumFractionDigits: 2
    }).format(Number(valor || 0));

const formatoStock = (producto) => {
    const cantidad = Number(producto.stock || 0);

    return new Intl.NumberFormat("es-DO", {
        maximumFractionDigits: producto.permitir_decimal ? 3 : 0
    }).format(cantidad);
};
import { useEmpresaCompartida } from "../components/EmpresaContext";

export default function Inventario() {
    const [toast, setToast] = useToast();
    const { empresa } = useEmpresaCompartida();

    const empresaUuid = empresa?.uuid;

    const [productos, setProductos] = useState([]);
    const [unidades, setUnidades] = useState([]);

    const [busqueda, setBusqueda] = useState("");
    const [busquedaAplicada, setBusquedaAplicada] = useState("");

    const [stock, setStock] = useState("Todos");
    const [itbis, setItbis] = useState("Todos");
    const [unidadFiltro, setUnidadFiltro] = useState("");
    const [ordenar, setOrdenar] = useState("reciente");

    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(25);

    const [totalProductos, setTotalProductos] = useState(0);
    const [totalPaginas, setTotalPaginas] = useState(0);
    const idsProductosInsertadosRef = useRef(new Set());
    const productosRef = useRef(productos);

    const insertarProductosLocales = useCallback((productosNuevos) => {
        const insertables = productosNuevos.filter((producto) => {
            if (producto?.id == null) return false;

            const id = String(producto.id);
            if (idsProductosInsertadosRef.current.has(id)) return false;

            idsProductosInsertadosRef.current.add(id);
            return true;
        });

        if (insertables.length === 0) return;

        setProductos((actuales) => {
            const idsActuales = new Set(
                actuales.map((producto) => String(producto.id))
            );
            const noIncluidos = insertables.filter(
                (producto) => !idsActuales.has(String(producto.id))
            );

            return [...noIncluidos, ...actuales].slice(0, porPagina);
        });
        setTotalProductos((actual) => actual + insertables.length);
    }, [porPagina]);

    const actualizarProductoEnLista = (id, cambios) => {
        setProductos((actuales) =>
            actuales.map((producto) =>
                String(producto.id) === String(id)
                    ? { ...producto, ...cambios }
                    : producto
            )
        );
    };

    const [cargando, setCargando] = useState(true);
    const [cargandoUnidades, setCargandoUnidades] = useState(true);
    const [error, setError] = useState("");

    const [seleccionados, setSeleccionados] = useState([]);
    const [menuAbierto, setMenuAbierto] = useState(null);
    const [productoActivo, setProductoActivo] = useState(null);
    const [modalAccion, setModalAccion] = useState(null);

    useEffect(() => {
        productosRef.current = productos;
    }, [productos]);

    const quitarProductoDeLista = useCallback((id, limpiarActivo = true) => {
        if (id == null) return;

        const idProducto = String(id);
        const estabaEnLista = productosRef.current.some(
            (producto) => String(producto.id) === idProducto
        );
        productosRef.current = productosRef.current.filter(
            (producto) => String(producto.id) !== idProducto
        );

        setProductos((actuales) =>
            actuales.filter(
                (producto) => String(producto.id) !== idProducto
            )
        );
        if (estabaEnLista) {
            setTotalProductos((total) => Math.max(0, total - 1));
        }
        setSeleccionados((actuales) =>
            actuales.filter((productoId) => String(productoId) !== idProducto)
        );
        if (estabaEnLista && limpiarActivo) {
            setProductoActivo((actual) =>
                actual && String(actual.id) === idProducto ? null : actual
            );
        }
    }, []);

    const [menuPosicion, setMenuPosicion] = useState("abajo");
    const menuRef = useRef(null);
    const botonMenuRef = useRef(null);

    const [menuLateral, setMenuLateral] = useState("izquierda");

    const calcularPosicionMenu = (elemento) => {
        if (!elemento) return;

        const rect = elemento.getBoundingClientRect();

        const espacioAbajo = window.innerHeight - rect.bottom;
        const espacioArriba = rect.top;

        const alturaMenu = 250;
        const anchoMenu = 210;
        const espacioLateral = 12;


        const arriba = espacioAbajo < alturaMenu &&
            espacioArriba > espacioAbajo;

        const derecha =
            rect.right + anchoMenu > window.innerWidth - espacioLateral;

        setMenuPosicion(arriba ? "arriba" : "abajo");
        setMenuLateral(derecha ? "derecha" : "izquierda");
    };

    const abrirMenuProducto = (e, producto) => {
        if (menuAbierto === producto.id) {
            setMenuAbierto(null);
            return;
        }

        const rect = e.currentTarget.getBoundingClientRect();

        const viewport = window.visualViewport;

        const limiteSuperior = viewport?.offsetTop ?? 0;

        const limiteInferior =
            limiteSuperior + (viewport?.height ?? window.innerHeight);

        const espacioArriba = rect.top - limiteSuperior;
        const espacioAbajo = limiteInferior - rect.bottom;

        const alturaMenu = 250;

        let posicion;

        if (espacioAbajo >= alturaMenu) {
            posicion = "abajo";
        } else if (espacioArriba >= alturaMenu) {
            posicion = "arriba";
        } else {
            posicion = espacioArriba > espacioAbajo
                ? "arriba"
                : "abajo";
        }

        const anchoMenu = 210;
        const espacioDerecha = window.innerWidth - rect.right;

        const lateral = espacioDerecha < anchoMenu + 12
            ? "izquierda"
            : "derecha";

        setMenuPosicion(posicion);
        setMenuLateral(lateral);
        setMenuAbierto(producto.id);
    };

    const obtenerUnidades = useCallback(async () => {
        try {
            const response = await apiFetch(`${API}/unidades-medida`);

            if (!response.ok) {
                throw new Error("No se pudieron obtener las unidades");
            }

            const data = await response.json();
            setUnidades(data.unidades || []);

        } catch (error) {
            console.error("ERROR OBTENIENDO UNIDADES:", error);
        } finally {
            setCargandoUnidades(false);
        }
    }, []);

    const cargarProductos = useCallback(async ({ silencioso = false } = {}) => {
        if (!silencioso) setCargando(true);
        setError("");

        try {
            const parametros = new URLSearchParams({
                pagina: String(pagina),
                por_pagina: String(porPagina),
                busqueda: busquedaAplicada,
                stock,
                itbis,
                ordenar
            });

            if (unidadFiltro) {
                parametros.set("unidad_id", unidadFiltro);
            }

            const response = await apiFetch(
                `${API}/productos?${parametros.toString()}`,
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudo cargar el inventario"
                );
            }

            setProductos(data.productos || []);
            setTotalProductos(data.paginacion?.total || 0);
            setTotalPaginas(data.paginacion?.total_paginas || 0);

            setSeleccionados([]);

        } catch (error) {
            console.error("ERROR CARGANDO INVENTARIO:", error);
            setError(error.message);
            if (!silencioso) setProductos([]);
        } finally {
            if (!silencioso) setCargando(false);
        }
    }, [
        pagina,
        porPagina,
        busquedaAplicada,
        stock,
        itbis,
        ordenar,
        unidadFiltro
    ]);

    const refrescarDatosRef = useRef(null);

    useEffect(() => {
        refrescarDatosRef.current = () => {
            obtenerUnidades();
            cargarProductos({ silencioso: true });
        };
    }, [cargarProductos, obtenerUnidades]);

    useEffect(() => {
        obtenerUnidades();
    }, [obtenerUnidades]);

    useEffect(() => {
        cargarProductos();
    }, [cargarProductos]);

    useEffect(() => {
        const productoId = new URLSearchParams(window.location.search).get(
            "producto"
        );
        if (!productoId) return undefined;

        let cancelado = false;
        const abrirProducto = async () => {
            try {
                const response = await apiFetch(
                    `${API}/productos/${encodeURIComponent(productoId)}`
                );
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "No se pudo abrir el producto."
                    );
                }

                if (cancelado) return;
                setProductoActivo(data.producto);
                setModalAccion("detalles");
            } catch (error) {
                if (cancelado) return;
                console.error(
                    "ERROR ABRIENDO PRODUCTO DESDE NOTIFICACIÓN:",
                    error
                );
                setToast({
                    visible: true,
                    type: "error",
                    msg: error.message || "No se pudo abrir el producto."
                });
            } finally {
                if (!cancelado) {
                    window.history.replaceState(
                        null,
                        "",
                        `${window.location.pathname}${window.location.hash}`
                    );
                }
            }
        };

        abrirProducto();
        return () => {
            cancelado = true;
        };
    }, [setToast]);

    useEffect(() => {
        const temporizador = setTimeout(() => {
            if (busqueda !== busquedaAplicada) {
                setPagina(1);
                setBusquedaAplicada(busqueda);
            }
        }, 350);

        return () => clearTimeout(temporizador);
    }, [busqueda, busquedaAplicada]);

    const cambiarFiltro = (setter, valor) => {
        setter(valor);
        setPagina(1);
    };

    const toggleSeleccion = (id) => {
        setSeleccionados((actuales) =>
            actuales.includes(id)
                ? actuales.filter((item) => item !== id)
                : [...actuales, id]
        );
    };

    const seleccionarTodos = () => {
        if (seleccionados.length === productos.length) {
            setSeleccionados([]);
        } else {
            setSeleccionados(productos.map((producto) => producto.id));
        }
    };

    const irAPagina = (nuevaPagina) => {
        if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
        setPagina(nuevaPagina);
    };

    /* if (cargando && productos.length === 0) {
        return <Loader texto="Cargando inventario..." pantallaCompleta />;
    } */

    const abrirAccion = (accion, producto) => {
        setProductoActivo(producto);
        setModalAccion(accion);
        setMenuAbierto(null);
    };

    useEffect(() => {
        const cerrarMenu = (e) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target) &&
                !e.target.closest(".inventario-acciones-wrapper")
            ) {
                setMenuAbierto(null);
            }
        };

        document.addEventListener("mousedown", cerrarMenu);

        return () => {
            document.removeEventListener("mousedown", cerrarMenu);
        };
    }, []);

    const renderMenuAcciones = (producto) => (
        <div className="inventario-menu-acciones" ref={menuRef}>
            <button onClick={() => abrirAccion("detalles", producto)}>
                <Eye size={17} />
                Ver detalles
            </button>

            <button onClick={() => abrirAccion("agregar-stock", producto)}>
                <PackagePlus size={17} />
                Agregar stock
            </button>

            <button onClick={() => abrirAccion("reducir-stock", producto)}>
                <PackageMinus size={17} />
                Reducir stock
            </button>

            <button onClick={() => abrirAccion("editar", producto)}>
                <Pencil size={17} />
                Editar producto
            </button>

            <button
                className="inventario-accion-eliminar"
                onClick={() => abrirAccion("eliminar", producto)}
            >
                <Trash2 size={17} />
                Eliminar producto
            </button>
        </div>
    );

    /* Agregar stock */
    const [loaderAgregarStock, setLoaderAgregarStock] = useState(false);

    const agregarStockRegistrar = async ({ cantidad, motivo }) => {
        if (!productoActivo || loaderAgregarStock) return;

        setLoaderAgregarStock(true);

        try {
            const response = await apiFetch(
                `${API}/productos/${productoActivo.id}/stock/entrada`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        cantidad: Number(cantidad),
                        motivo,
                        movimiento_id: crypto.randomUUID()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudo agregar el stock"
                );
            }

            const stockDespues =
                data.producto?.stock ??
                data.stock_despues ??
                data.stock ??
                Number(productoActivo.stock || 0) + Number(cantidad);
            actualizarProductoEnLista(productoActivo.id, {
                ...data.producto,
                stock: stockDespues,
                ...(data.updated_at || data.producto?.updated_at
                    ? { updated_at: data.updated_at || data.producto.updated_at }
                    : {})
            });

            cerrarModalSuperior();
            setToast({
                visible: true,
                type: "success",
                msg: "Stock agregado con exito"
            });

        } catch (error) {
            console.error("ERROR AGREGANDO STOCK:", error);
            setToast({
                visible: true,
                type: "error",
                msg: error.message || "Ocurrió un error al agregar stock."
            });
        } finally {
            setLoaderAgregarStock(false);
        }
    };

    /*  */

    useEffect(() => {
        if (!empresaUuid) return;

        const WS_URL = API.replace(/^http/, "ws");
        let socket = null;
        let temporizadorReintento = null;
        let temporizadorEstable = null;
        let temporizadorHeartbeat = null;
        let temporizadorPong = null;
        let intentos = 0;
        let conectando = false;
        let reconectarAlCerrar = false;
        let desmontado = false;

        const programarReintento = () => {
            if (
                desmontado ||
                temporizadorReintento ||
                document.visibilityState === "hidden" ||
                !navigator.onLine
            ) {
                return;
            }

            const espera = Math.min(1000 * (2 ** intentos), 30000);
            intentos += 1;
            temporizadorReintento = window.setTimeout(() => {
                temporizadorReintento = null;
                conectar();
            }, espera);
        };

        const conectar = async () => {
            if (
                desmontado ||
                conectando ||
                document.visibilityState === "hidden" ||
                !navigator.onLine ||
                socket?.readyState === WebSocket.CONNECTING ||
                socket?.readyState === WebSocket.OPEN
            ) {
                return;
            }

            conectando = true;

            try {
                const sesion = await apiFetch(`${API}/auth/me`);

                if (!sesion.ok) {
                    if (sesion.status !== 401) programarReintento();
                    return;
                }

                if (desmontado || !navigator.onLine) return;

                const nuevaConexion = new WebSocket(
                    `${WS_URL}/ws?empresa_uuid=${encodeURIComponent(empresaUuid)}`
                );
                socket = nuevaConexion;

                nuevaConexion.onopen = () => {
                    console.log("INVENTARIO WEBSOCKET CONECTADO");
                    refrescarDatosRef.current?.();
                    window.clearTimeout(temporizadorEstable);
                    window.clearInterval(temporizadorHeartbeat);
                    temporizadorEstable = window.setTimeout(() => {
                        intentos = 0;
                    }, 30000);
                    temporizadorHeartbeat = window.setInterval(() => {
                        if (
                            document.visibilityState !== "visible" ||
                            nuevaConexion.readyState !== WebSocket.OPEN
                        ) {
                            return;
                        }

                        try {
                            nuevaConexion.send(JSON.stringify({ tipo: "ping" }));
                            window.clearTimeout(temporizadorPong);
                            temporizadorPong = window.setTimeout(() => {
                                if (nuevaConexion.readyState === WebSocket.OPEN) {
                                    nuevaConexion.close(4000, "Heartbeat timeout");
                                }
                            }, 10000);
                        } catch (error) {
                            console.error("ERROR ENVIANDO HEARTBEAT INVENTARIO:", error);
                            nuevaConexion.close();
                        }
                    }, 25000);
                };

                nuevaConexion.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        console.log("EVENTO WEBSOCKET INVENTARIO:", data);

                        if (data.tipo === "pong") {
                            window.clearTimeout(temporizadorPong);
                            return;
                        }

                        const productoId =
                            data.producto_id ?? data.producto?.id ?? data.id;
                        const esEliminacion =
                            data.tipo === "producto_eliminado" ||
                            [
                                "eliminado",
                                "eliminada",
                                "eliminar",
                                "eliminar_producto",
                                "deleted"
                            ].includes(data.accion) ||
                            Boolean(data.deleted_at);

                        if (esEliminacion) {
                            if (productoId == null) {
                                console.warn(
                                    "EVENTO DE ELIMINACIÓN SIN ID DE PRODUCTO:",
                                    data
                                );
                                return;
                            }

                            quitarProductoDeLista(productoId);
                            return;
                        }

                        if (data.tipo !== "producto_actualizado") {
                            return;
                        }

                        if (data.accion === "crear") {
                            const nuevoProducto = data.producto;

                            if (!nuevoProducto) return;

                            insertarProductosLocales([nuevoProducto]);
                            return;
                        }

                        if (data.accion === "actualizado") {
                            if (data.producto_id == null) {
                                console.warn(
                                    "EVENTO DE ACTUALIZACIÓN SIN producto_id:",
                                    data
                                );
                                return;
                            }

                            const cambios = {
                                id: data.producto_id,
                                empresa_uuid: data.empresa_uuid,
                                codigo_barras: data.codigo_barras,
                                codigo_balanza: data.codigo_balanza,
                                codigo_interno: data.codigo_interno,
                                es_balanza: data.es_balanza,
                                nombre: data.nombre,
                                precio: data.precio,
                                costo: data.costo,
                                stock: data.stock,
                                stock_minimo: data.stock_minimo,
                                itbis: data.itbis,
                                unidad_id: data.unidad_id,
                                activo: data.activo,
                                sync_status: data.sync_status,
                                deleted_at: data.deleted_at,
                                version: data.version,
                                sync_cursor: data.sync_cursor,
                                updated_at: data.updated_at,
                                created_at: data.created_at
                            };

                            actualizarProductoEnLista(data.producto_id, cambios);
                            setProductoActivo((actual) =>
                                actual &&
                                    String(actual.id) === String(data.producto_id)
                                    ? { ...actual, ...cambios }
                                    : actual
                            );
                            return;
                        }

                        if (data.accion === "stock_actualizado") {
                            setProductos((actuales) =>
                                actuales.map((producto) => {
                                    if (
                                        String(producto.id) !==
                                        String(data.producto_id)
                                    ) {
                                        return producto;
                                    }

                                    return {
                                        ...producto,
                                        stock: data.stock_despues,
                                        updated_at: data.updated_at
                                    };
                                })
                            );

                            setProductoActivo((actual) => {
                                if (
                                    !actual ||
                                    String(actual.id) !== String(data.producto_id)
                                ) {
                                    return actual;
                                }

                                return {
                                    ...actual,
                                    stock: data.stock_despues,
                                    updated_at: data.updated_at
                                };
                            });
                        }
                    } catch (error) {
                        console.error("ERROR PROCESANDO EVENTO INVENTARIO:", error);
                    }
                };

                nuevaConexion.onerror = (error) => {
                    console.error("ERROR WEBSOCKET INVENTARIO:", error);
                };

                nuevaConexion.onclose = (event) => {
                    if (socket === nuevaConexion) socket = null;
                    window.clearTimeout(temporizadorEstable);
                    window.clearTimeout(temporizadorPong);
                    window.clearInterval(temporizadorHeartbeat);
                    console.log("INVENTARIO WEBSOCKET DESCONECTADO");

                    if (event.code === 1008) {
                        reconectarAlCerrar = false;
                        console.error("WEBSOCKET RECHAZADO POR AUTENTICACIÓN O EMPRESA");
                        return;
                    }

                    if (reconectarAlCerrar) {
                        reconectarAlCerrar = false;
                        conectar();
                    } else {
                        programarReintento();
                    }
                };
            } catch (error) {
                console.error("ERROR RECUPERANDO WEBSOCKET INVENTARIO:", error);
                programarReintento();
            } finally {
                conectando = false;
            }
        };

        const recuperarConexion = () => {
            if (!navigator.onLine || document.visibilityState === "hidden") {
                return;
            }

            if (socket?.readyState === WebSocket.CLOSING) return;

            if (
                socket &&
                (socket.readyState === WebSocket.OPEN ||
                    socket.readyState === WebSocket.CONNECTING)
            ) {
                reconectarAlCerrar = true;
                socket.close();
                return;
            }

            if (temporizadorReintento) {
                window.clearTimeout(temporizadorReintento);
                temporizadorReintento = null;
            }

            conectar();
        };

        const comprobarConexion = () => {
            if (
                navigator.onLine &&
                (!socket || socket.readyState === WebSocket.CLOSED)
            ) {
                programarReintento();
            }
        };

        conectar();
        window.addEventListener("focus", recuperarConexion);
        window.addEventListener("pageshow", recuperarConexion);
        window.addEventListener("online", recuperarConexion);
        document.addEventListener("visibilitychange", recuperarConexion);
        const temporizadorComprobacion = window.setInterval(
            comprobarConexion,
            30000
        );

        return () => {
            desmontado = true;
            window.removeEventListener("focus", recuperarConexion);
            window.removeEventListener("pageshow", recuperarConexion);
            window.removeEventListener("online", recuperarConexion);
            document.removeEventListener("visibilitychange", recuperarConexion);
            window.clearInterval(temporizadorComprobacion);
            window.clearTimeout(temporizadorReintento);
            window.clearTimeout(temporizadorEstable);
            window.clearTimeout(temporizadorPong);
            window.clearInterval(temporizadorHeartbeat);
            socket?.close();
        };
    }, [empresaUuid, insertarProductosLocales, porPagina, quitarProductoDeLista]);

    /* Agregar productos */
    const [mostrarAgregarProducto, setMostrarAgregarProducto] = useState(false);
    const [loaderAgregarProducto, setLoaderAgregarProducto] = useState(false);

    const registrarProductos = async (productos) => {
        if (!productos?.length || loaderAgregarProducto) return;

        setLoaderAgregarProducto(true);

        try {
            const response = await apiFetch(`${API}/productos`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    productos
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudieron registrar los productos"
                );
            }

            const productosCreados = Array.isArray(data.productos)
                ? data.productos
                : data.producto
                    ? [data.producto]
                    : [];
            insertarProductosLocales(productosCreados);

            cerrarModalSuperior();

            return data;

        } catch (error) {
            console.error("ERROR REGISTRANDO PRODUCTOS:", error);
            setToast({
                visible: true,
                type: "error",
                msg: error.message || "Ocurrió un error al registrar los productos."
            });
            throw error;

        } finally {
            setLoaderAgregarProducto(false);
        }
    };

    /* Unidades */

    const [mostrarUnidades, setMostrarUnidades] = useState(false);


    /* Reducir stock */

    const [mostrarReducirStock, setMostrarReducirStock] = useState(false)
    const [loaderReducirStock, setLoaderReducirStock] = useState(false)

    function reducirStockProducto(producto) {
        setMenuProductoAbierto(null);
        setMostrarReducirStock(producto)
    }

    const reducirStockRegistrar = async ({ cantidad, motivo }) => {
        if (!productoActivo || loaderReducirStock) return;

        setLoaderReducirStock(true);

        try {
            const response = await apiFetch(
                `${API}/productos/${productoActivo.id}/stock/salida`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        cantidad: Number(cantidad),
                        motivo,
                        movimiento_id: crypto.randomUUID()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "No se pudo reducir el stock"
                );
            }

            const stockDespues =
                data.producto?.stock ??
                data.stock_despues ??
                data.stock ??
                Number(productoActivo.stock || 0) - Number(cantidad);
            actualizarProductoEnLista(productoActivo.id, {
                ...data.producto,
                stock: stockDespues,
                ...(data.updated_at || data.producto?.updated_at
                    ? { updated_at: data.updated_at || data.producto.updated_at }
                    : {})
            });

            cerrarModalSuperior();

            setToast({
                visible: true,
                type: "success",
                msg: "Stock reducido con exito"
            });

        } catch (error) {
            console.error("ERROR REDUCIENDO STOCK:", error);
            setToast({
                visible: true,
                type: "error",
                msg: error.message || "Ocurrió un error al reducir stock."
            });
        } finally {
            setLoaderReducirStock(false);
        }
    };

    /* */

    const [mostrarEditarProducto, setMostrarEditarProducto] = useState(false)
    const [loaderEditarProducto, setLoderEditarProducto] = useState(false)


    const actualizarProducto = async (data) => {
        try {

            if (!data?.id) {
                throw new Error("ID de producto inválido");
            }

            const payload = {
                nombre: data.nombre?.trim(),
                codigo_barras: data.codigo_barras ?? data.codigo,
                codigo_balanza: data.codigo_balanza,
                codigo_interno: data.codigo_interno,
                es_balanza: data.es_balanza,
                precio: Number(data.precio),
                costo: Number(data.costo),
                stock_minimo: Number(data.stock_minimo),
                itbis: Number(data.itbis),
                activo: data.activo,
                unidad_id: data.unidad_id || undefined
            };

            // No enviar campos que no fueron proporcionados
            Object.keys(payload).forEach((key) => {
                if (payload[key] === undefined) {
                    delete payload[key];
                }
            });

            const response = await fetch(
                `${API}/productos/${data.id}`,
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            const res = await response.json();

            if (!response.ok) {
                throw new Error(
                    res.detail || "Error actualizando producto"
                );
            }

            setToast({
                visible: true,
                type: "success",
                msg: "Producto editado con exito"
            });

            setLoderEditarProducto(false)

            const unidadActualizada = unidades.find(
                (unidad) => String(unidad.id) === String(data.unidad_id)
            );
            const cambiosLocales = {
                ...payload,
                codigo_barras: productoActivo.es_balanza
                    ? productoActivo.codigo_barras
                    : data.codigo,
                codigo_balanza: productoActivo.es_balanza
                    ? data.codigo
                    : productoActivo.codigo_balanza,
                ...(unidadActualizada
                    ? {
                        unidad_nombre: unidadActualizada.nombre,
                        plural: unidadActualizada.plural,
                        permitir_decimal: unidadActualizada.permitir_decimal
                    }
                    : {})
            };
            const productoDelServidor =
                res.producto ||
                (String(res.id) === String(data.id) ? res : {});
            actualizarProductoEnLista(data.id, {
                ...cambiosLocales,
                ...productoDelServidor
            });

            cerrarModalSuperior();

            return res;

        } catch (error) {

            console.error(
                "ERROR ACTUALIZANDO PRODUCTO:",
                error
            );

            setToast({
                visible: true,
                type: "error",
                msg: error.message || "Error actualizando producto."
            });

            return {
                error: true,
                message: error.message
            };
        }
    };

    /* Eliminar producto */

    const [loaderEliminarProducto, setMostrarEliminarProducto] = useState(false);




    const eliminarProducto = async (data) => {
        try {

            const productoId =
                typeof data === "string"
                    ? data
                    : data?.producto?.id || data?.id;

            if (!productoId) {
                throw new Error("ID de producto inválido");
            }

            const response = await fetch(
                `${API}/productos/${productoId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        contraseña: data?.contraseña || ""
                    })
                }
            );

            const res = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof res.detail === "string"
                        ? res.detail
                        : "Error eliminando producto"
                );
            }

            quitarProductoDeLista(productoId, false);

            setToast({
                visible: true,
                type: "success",
                msg: "Producto eliminado con exito"
            });
            cerrarModalSuperior();

            return res;

        } catch (error) {

            console.error("ERROR ELIMINANDO PRODUCTO:", error);

            return {
                ok: false,
                message: error.message
            };
        }
    };










    return (

        <div className="pagina-web inventario-web">

            <div className="inventario-titulo">
                <div style={{ width: "100%" }}>
                    <h1 className="pagina-titulo">Inventario</h1>
                    <div className="botones-pc" style={{ display: "flex", alignItems: "center", gap: 5, width: "auto" }}>
                        <button className="boton-general" style={{ width: "auto", marginTop: "1rem" }} onClick={() => setMostrarAgregarProducto(true)}>
                            Agregar producto
                        </button>
                        <button
                            onClick={() => setMostrarUnidades(true)}
                            className="boton-general" style={{ width: "auto", marginTop: "1rem" }}>

                            Ver unidades registradas
                        </button>
                    </div>
                </div>

            </div>

            <div className="contenedor-herramientas">

                <div className="buscador-web">
                    <Search size={19} />

                    <input
                        type="search"
                        placeholder="Buscar por código o nombre..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />

                    {busqueda && (
                        <button
                            onClick={() => setBusqueda("")}
                            aria-label="Limpiar búsqueda"
                        >
                            <X size={17} />
                        </button>
                    )}
                </div>

                <div className="filtros-web">

                    <select
                        value={stock}
                        onChange={(e) =>
                            cambiarFiltro(setStock, e.target.value)
                        }
                    >
                        <option value="Todos">Todos los stocks</option>
                        <option value="Disponible">Disponible</option>
                        <option value="Stock bajo">Stock bajo</option>
                        <option value="Sin stock">Sin stock</option>
                    </select>

                    <select
                        value={itbis}
                        onChange={(e) =>
                            cambiarFiltro(setItbis, e.target.value)
                        }
                    >
                        <option value="Todos">Todos los ITBIS</option>
                        <option value="18">ITBIS 18%</option>
                        <option value="16">ITBIS 16%</option>
                        <option value="0">ITBIS 0%</option>
                        <option value="Otros">Otros</option>
                    </select>

                    <select
                        value={unidadFiltro}
                        onChange={(e) =>
                            cambiarFiltro(setUnidadFiltro, e.target.value)
                        }
                    >
                        <option value="">Todas las unidades</option>

                        {unidades.map((unidad) => (
                            <option key={unidad.id} value={unidad.id}>
                                {unidad.nombre}
                            </option>
                        ))}
                    </select>

                    <select
                        value={ordenar}
                        onChange={(e) =>
                            cambiarFiltro(setOrdenar, e.target.value)
                        }
                    >
                        <option value="reciente">Más recientes</option>
                        <option value="nombre">Nombre</option>
                        <option value="precio-asc">Precio menor</option>
                        <option value="precio-desc">Precio mayor</option>
                        <option value="stock-asc">Stock menor</option>
                        <option value="stock-desc">Stock mayor</option>
                    </select>

                </div>

                <div className="botones-movil" style={{ display: "none", alignItems: "center", gap: 5, width: "100%" }}>
                    <button className="boton-general" style={{ width: "100%", marginTop: "0.5rem" }} onClick={() => setMostrarAgregarProducto(true)}>
                        Agregar producto
                    </button>
                    <button className="boton-general" onClick={() => setMostrarUnidades(true)} style={{ width: "100%", marginTop: "0.5rem" }}>
                        Ver unidades registradas
                    </button>
                </div>
            </div>

            <div className="inventario-resumen-web">
                <div>
                    <Package size={18} />
                    <span>
                        {totalProductos} productos registrados
                    </span>
                </div>

                {seleccionados.length > 0 && (
                    <span>
                        {seleccionados.length} seleccionados
                    </span>
                )}
            </div>

            {error && (
                <div className="inventario-error">
                    {error}
                    <button onClick={cargarProductos}>Reintentar</button>
                </div>
            )}

            <div className="tabla-dashboard-wrap inventario-tabla-contenedor">

                <table className="tabla-dashboard inventario-tabla-web">
                    <thead>
                        <tr>
                            <th>
                                <input
                                    type="checkbox"
                                    checked={
                                        productos.length > 0 &&
                                        seleccionados.length === productos.length
                                    }
                                    onChange={seleccionarTodos}
                                    aria-label="Seleccionar todos"
                                />
                            </th>
                            <th>Código</th>
                            <th>Producto</th>
                            <th>Unidad</th>
                            <th>Precio</th>
                            <th>ITBIS</th>
                            <th>Stock</th>
                            <th></th>
                        </tr>
                    </thead>

                    <tbody>
                        {productos.map((producto) => (
                            <tr key={producto.id}>
                                <td>
                                    <input
                                        type="checkbox"
                                        checked={seleccionados.includes(producto.id)}
                                        onChange={() => toggleSeleccion(producto.id)}
                                    />
                                </td>

                                <td className="inventario-codigo">
                                    {producto.es_balanza
                                        ? producto.codigo_balanza
                                        : producto.codigo_barras || producto.codigo_interno}
                                </td>

                                <td className="inventario-nombre">
                                    {producto.nombre}
                                </td>

                                <td>{producto.unidad_nombre || "-"}</td>

                                <td className="inventario-precio">
                                    {formatoMoneda(producto.precio)}
                                </td>

                                <td>{Number(producto.itbis)}%</td>

                                <td>
                                    <span
                                        className={`inventario-stock ${Number(producto.stock) === 0
                                            ? "agotado"
                                            : Number(producto.stock) <= Number(producto.stock_minimo)
                                                ? "bajo"
                                                : "disponible"
                                            }`}
                                    >
                                        {formatoStock(producto)}
                                    </span>
                                </td>

                                <td>
                                    <div className="inventario-acciones-wrapper">
                                        <button
                                            className="inventario-acciones"
                                            onClick={(e) => abrirMenuProducto(e, producto)}
                                            aria-label={`Acciones de ${producto.nombre}`}
                                            aria-expanded={menuAbierto === producto.id}
                                        >
                                            <MoreVertical size={19} />
                                        </button>

                                        {menuAbierto === producto.id && (
                                            <div className={`inventario-menu-contenedor ${menuPosicion} ${menuLateral}`}>
                                                {renderMenuAcciones(producto)}
                                            </div>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="inventario-tarjetas">
                    {productos.map((producto) => (
                        <article
                            className={`inventario-producto-card ${menuAbierto === producto.id ? "menu-activo" : ""
                                }`}
                            key={producto.id}
                        >
                            <div className="inventario-card-superior">
                                {menuAbierto === producto.id && (
                                    <div className={`inventario-menu-contenedor ${menuPosicion} ${menuLateral}`}>
                                        {renderMenuAcciones(producto)}
                                    </div>
                                )}
                                <input
                                    type="checkbox"
                                    checked={seleccionados.includes(producto.id)}
                                    onChange={() => toggleSeleccion(producto.id)}
                                    aria-label={`Seleccionar ${producto.nombre}`}
                                />

                                <span
                                    className={`inventario-stock ${Number(producto.stock) === 0
                                        ? "agotado"
                                        : Number(producto.stock) <= Number(producto.stock_minimo)
                                            ? "bajo"
                                            : "disponible"
                                        }`}
                                >
                                    {formatoStock(producto)} disponibles
                                </span>

                                <button
                                    className="inventario-acciones"
                                    onClick={(e) => abrirMenuProducto(e, producto)}
                                    aria-label={`Acciones de ${producto.nombre}`}
                                >
                                    <MoreVertical size={19} />
                                </button>

                                {menuAbierto === producto.id && (
                                    <div className={`inventario-menu-contenedor ${menuPosicion} ${menuLateral}`}>
                                        {renderMenuAcciones(producto)}
                                    </div>
                                )}
                            </div>

                            <h3>{producto.nombre}</h3>

                            <span className="inventario-card-codigo">
                                {producto.es_balanza
                                    ? producto.codigo_balanza
                                    : producto.codigo_barras || producto.codigo_interno}
                            </span>

                            <div className="inventario-card-datos">
                                <div>
                                    <span>Unidad</span>
                                    <strong>{producto.unidad_nombre || "-"}</strong>
                                </div>

                                <div>
                                    <span>Precio</span>
                                    <strong>{formatoMoneda(producto.precio)}</strong>
                                </div>

                                <div>
                                    <span>ITBIS</span>
                                    <strong>{Number(producto.itbis)}%</strong>
                                </div>

                                <div>
                                    <span>Stock</span>
                                    <strong>
                                        {formatoStock(producto)}{" "}
                                        {producto.unidad_nombre?.toLowerCase() || ""}
                                    </strong>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>

                {!cargando && productos.length === 0 && !error && (
                    <div className="inventario-vacio">
                        <Package size={36} />
                        <h3>No se encontraron productos</h3>
                        <p>Prueba cambiando los filtros o la búsqueda.</p>
                    </div>
                )}

            </div>

            <div className="inventario-paginacion">

                <div className="inventario-paginacion-cantidad">
                    <span>Mostrar</span>

                    <select
                        value={porPagina}
                        onChange={(e) => {
                            setPorPagina(Number(e.target.value));
                            setPagina(1);
                        }}
                    >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                    </select>

                    <span>por página</span>
                </div>

                <div className="inventario-paginacion-botones">
                    <button
                        onClick={() => irAPagina(pagina - 1)}
                        disabled={pagina <= 1}
                        aria-label="Página anterior"
                    >
                        <ChevronLeft size={18} />
                    </button>

                    <span>
                        {pagina} de {totalPaginas || 1}
                    </span>

                    <button
                        onClick={() => irAPagina(pagina + 1)}
                        disabled={pagina >= totalPaginas}
                        aria-label="Página siguiente"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>

            </div>

            {cargando && productos.length > 0 && (
                <div className="inventario-actualizando">
                    Actualizando inventario...
                </div>
            )}

            {modalAccion === "detalles" && productoActivo && (
                <VerProducto
                    mostrar={true}
                    producto={productoActivo}
                    onClose={() => {
                        setModalAccion(null);
                        setProductoActivo(null);
                    }}
                />
            )}

            {modalAccion === "reducir-stock" && productoActivo && (
                <ReducirStockModal
                    mostrar={true}
                    producto={productoActivo}
                    loader={loaderReducirStock}
                    /* permisos={permisos} */
                    onClose={() => {
                        if (loaderReducirStock) return;
                        setModalAccion(null);
                        setProductoActivo(null);
                    }}
                    onSubmit={reducirStockRegistrar}
                />
            )

            }

            {modalAccion === "agregar-stock" && productoActivo && (
                <AgregarStockModal
                    mostrar={true}
                    producto={productoActivo}
                    loader={loaderAgregarStock}
                    onClose={() => {
                        if (loaderAgregarStock) return;
                        setModalAccion(null);
                        setProductoActivo(null);
                    }}
                    onSubmit={agregarStockRegistrar}
                />
            )}

            {modalAccion === "editar" && productoActivo && (
                <EditarProductoModal
                    mostrar={true}
                    producto={productoActivo}
                    loader={loaderEditarProducto}
                    setLoader={setLoderEditarProducto}
                    unidades={unidades}
                    onClose={() => {
                        if (loaderEditarProducto) return;
                        setModalAccion(null);
                        setProductoActivo(null);
                    }}
                    onSubmit={actualizarProducto}
                />
            )}

            {modalAccion === "eliminar" && productoActivo && (
                <EliminarProductoModal
                    mostrar={true}
                    producto={productoActivo}
                    loader={loaderEliminarProducto}
                    productos={seleccionados}
                    /* permisos={permisos} */
                    onClose={() => {
                        if (loaderEliminarProducto) return;
                        setModalAccion(null);
                        setProductoActivo(null);
                    }}
                    onSubmit={eliminarProducto}
                />
            )}

            {mostrarAgregarProducto && (
                <AgregarProductosModal
                    mostrar={true}
                    onClose={() => setMostrarAgregarProducto(false)}
                    empresaCache={empresa}
                    loader={loaderAgregarProducto}
                    onSubmit={registrarProductos}
                    unidades={unidades}
                /* permisos={permisos}
                puedeAgregarProducto={puedeAgregarProducto} */
                />
            )}

            {mostrarUnidades && (
                <UnidadesModal
                    mostrar={mostrarUnidades}
                    unidades={unidades}
                    setUnidades={setUnidades}
                    setMostrarUnidades={setMostrarUnidades}
                    onClose={() => setMostrarUnidades(false)}
                    setToast={setToast}
                />
            )

            }

            <Toast
                visible={toast.visible}
                type={toast.type}
                msg={toast.msg}
            />

        </div>
    );
}


