import React from "react";
import ReactDOM from "react-dom/client";
import './index.css'
import App from "./App";
import { EmpresaProvider } from "./components/EmpresaContext";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <EmpresaProvider>
            <App />
        </EmpresaProvider>
    </React.StrictMode>
);