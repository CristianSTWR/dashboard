import { useEmpresaCompartida } from "../components/EmpresaContext";
import Loader from "../components/Loader";

export default function Dashboard() {
    const { empresa, cargando } = useEmpresaCompartida();

    if (cargando) {
        return <Loader texto="Cargando empresa..." pantallaCompleta />;
    }

    if (!empresa) {
        return <p>No se pudieron cargar los datos de la empresa.</p>;
    }

    return (
        <div>
            <h1>Bienvenido a FactuPlus</h1>
            <h2>{empresa.nombre}</h2>
            <p>{empresa.rnc}</p>
            <p>{empresa.uuid}</p>
            <p>{empresa.direccion}</p>
        </div>
    );
}