import useEmpresa from "../hooks/useEmpresa";

function Dashboard() {
    const { empresa, cargando } = useEmpresa();

    if (cargando) return null;

    if (!empresa) return <p>No se pudieron cargar los datos de la empresa.</p>;

    return (
        <div>
            <h1>Bienvenido a FactuPlus</h1>
            <h2>{empresa.nombre}</h2>
            <p>{empresa.rnc}</p>
            <p>{empresa.direccion}</p>
        </div>
    );
}

export default Dashboard;