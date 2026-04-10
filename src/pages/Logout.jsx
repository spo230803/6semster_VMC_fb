import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Logout() {
    const navigate = useNavigate();

    useEffect(() => {
        const doLogout = async () => {
            try {
                const response = await fetch(
                    "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/logout.php",
                    {
                        method: "POST",
                        credentials: "include", // importante per inviare il cookie di sessione
                        headers: {
                            "Content-Type": "application/json",
                        },
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Errore durante il logout");
                }

                // pulizia eventuale lato frontend
                localStorage.removeItem("user");
                sessionStorage.removeItem("user");

                // torna alla pagina di login
                navigate("/");
            } catch (error) {
                console.error("Logout fallito:", error);
                navigate("/");
            }
        };

        doLogout();
    }, [navigate]);

    return null;
}