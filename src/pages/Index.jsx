import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// Import CSS della pagina login
import "@/css/login.css";

// URL API per il login
const LOGIN_API =
    "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/login.php";

export default function Index() {
    // Stato per email e password
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // Stato per gestione caricamento e errori
    const [caricamento, setCaricamento] = useState(false);
    const [errore, setErrore] = useState("");

    // Hook per navigazione
    const navigate = useNavigate();

    // Al primo caricamento → verifica se già loggato
    useEffect(() => {
        verificaSeLoggato();
    }, []);

    // Funzione che controlla se esiste già una sessione attiva
    async function verificaSeLoggato() {
        try {
            const risposta = await fetch(LOGIN_API, {
                method: "GET",
                credentials: "include", // include cookie/sessione
                headers: {
                    Accept: "application/json"
                }
            });

            const risultato = await risposta.json();

            // Se l'utente è già loggato → salva e reindirizza
            if (risultato.success && risultato.logged) {
                localStorage.setItem("user", JSON.stringify(risultato.user));
                navigate("/home");
            } else {
                // Se NON loggato → pulisce eventuali dati
                localStorage.removeItem("user");
            }
        } catch (err) {
            console.error("Errore controllo login:", err);
            localStorage.removeItem("user");
        }
    }

    // Funzione per gestire il login
    async function gestisciLogin(e) {
        e.preventDefault(); // evita reload pagina

        // Pulizia input
        const emailPulita = email.trim();
        const passwordPulita = password;

        // Controllo campi vuoti
        if (!emailPulita || !passwordPulita) {
            setErrore("Inserisci E-mail e password");
            return;
        }

        try {
            setCaricamento(true);
            setErrore("");

            // Chiamata API login
            const risposta = await fetch(LOGIN_API, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify({
                    email: emailPulita,
                    password: passwordPulita
                })
            });

            const risultato = await risposta.json();

            // Se errore dal server
            if (!risposta.ok || !risultato.success) {
                throw new Error(risultato.message || "Login fallito");
            }

            // Salva utente nel localStorage
            localStorage.setItem("user", JSON.stringify(risultato.user));

            // Vai alla home
            navigate("/home");
        } catch (err) {
            setErrore(err.message || "Errore durante il login");
        } finally {
            setCaricamento(false);
        }
    }

    return (
        <div className="login-page">
            {/* Form di login */}
            <form className="login-box" onSubmit={gestisciLogin}>
                <h1 className="h1">Accesso</h1>

                {/* Campo email */}
                <label>E-Mail</label>
                <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                {/* Campo password */}
                <label>Password</label>
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                {/* Messaggio di errore */}
                {errore && <div className="login-error">{errore}</div>}

                {/* Bottone login */}
                <button type="submit" disabled={caricamento}>
                    {caricamento ? "Accesso..." : "Accedi"}
                </button>
            </form>
        </div>
    );
}