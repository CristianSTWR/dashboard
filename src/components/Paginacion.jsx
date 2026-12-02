import { useEffect } from "react";
import "../styles/paginacion.css";

const OPCIONES_POR_PAGINA = [10, 20, 50, 100];

export default function Paginacion({
  pagina,
  setPagina,
  porPagina,
  setPorPagina,
  total
}) {
  const totalRegistros = Math.max(0, Number(total) || 0);
  const tamanoPagina = Math.max(1, Number(porPagina) || 10);
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / tamanoPagina));
  const paginaActual = Math.min(Math.max(1, Number(pagina) || 1), totalPaginas);
  const inicio = totalRegistros === 0 ? 0 : (paginaActual - 1) * tamanoPagina + 1;
  const fin = Math.min(paginaActual * tamanoPagina, totalRegistros);

  useEffect(() => {
    if (Number(pagina) > totalPaginas) setPagina(totalPaginas);
  }, [pagina, setPagina, totalPaginas]);

  const cambiarTamanoPagina = (event) => {
    setPorPagina(Number(event.target.value));
    setPagina(1);
  };

  return (
    <div className="paginacion-compartida">
      <div className="paginacion-compartida-info">
        <span>
          Mostrando {inicio} - {fin} de {totalRegistros}
        </span>
        <select
          aria-label="Cantidad de registros por página"
          value={tamanoPagina}
          onChange={cambiarTamanoPagina}
        >
          {OPCIONES_POR_PAGINA.map((cantidad) => (
            <option key={cantidad} value={cantidad}>
              {cantidad}
            </option>
          ))}
        </select>
      </div>

      <div className="paginacion-compartida-controles">
        <button
          type="button"
          aria-label="Primera página"
          onClick={() => setPagina(1)}
          disabled={paginaActual === 1}
        >
          «
        </button>
        <button
          type="button"
          aria-label="Página anterior"
          onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
          disabled={paginaActual === 1}
        >
          ‹
        </button>
        <span>
          Página {paginaActual} de {totalPaginas}
        </span>
        <button
          type="button"
          aria-label="Página siguiente"
          onClick={() =>
            setPagina((actual) => Math.min(totalPaginas, actual + 1))
          }
          disabled={paginaActual === totalPaginas}
        >
          ›
        </button>
        <button
          type="button"
          aria-label="Última página"
          onClick={() => setPagina(totalPaginas)}
          disabled={paginaActual === totalPaginas}
        >
          »
        </button>
      </div>
    </div>
  );
}
