
import logo from "../assets/logo.png";

export default function Loader({ texto = "Cargando...", pantallaCompleta = false }) {
    return (
        <div className={`loader-general ${pantallaCompleta ? "loader-completo" : ""}`}>
            <img src={logo} alt="FactuPlus" className="loader-logo" />
            {texto && <p>{texto}</p>}
        </div>
    );
}
