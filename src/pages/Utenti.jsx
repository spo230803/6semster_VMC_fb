// Import degli hook React e del router
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// Import immagine di default per il profilo
import imgProfileDefault from "@/img/default.jpg";

// Carica dinamicamente tutte le immagini presenti in /src/img
// eager: true → caricate subito
// import: "default" → prende direttamente il path dell'immagine
const moduliImmagini = import.meta.glob("/src/img/*", {
    eager: true,
    import: "default"
});

export default function Utenti() {
    // Stato per salvare la lista utenti
    const [utenti, setUtenti] = useState([]);

    // Stato per gestire il caricamento
    const [caricamento, setCaricamento] = useState(true);

    // Stato per eventuali errori
    const [errore, setErrore] = useState("");

    // Hook per navigare tra le pagine
    const navigate = useNavigate();

    // useEffect eseguito al primo render
    useEffect(() => {
        inizializzaPagina();
    }, []);

    // Funzione principale per inizializzare la pagina
    async function inizializzaPagina() {
        try {
            setCaricamento(true);
            setErrore("");

            // Controllo se l'utente è loggato
            const rispostaLogin = await fetch(
                "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/login.php",
                {
                    method: "GET",
                    credentials: "include", // include cookie/sessione
                }
            );

            const datiLogin = await rispostaLogin.json();

            // Se NON è loggato → rimanda alla home
            if (!datiLogin.success || !datiLogin.logged) {
                navigate("/");
                return;
            }

            // Richiesta per ottenere gli utenti
            const rispostaUtenti = await fetch(
                "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/users.php",
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            const datiUtenti = await rispostaUtenti.json();

            // Se errore lato backend
            if (!datiUtenti.success) {
                setErrore(datiUtenti.message || "Errore nel caricamento utenti");
                return;
            }

            // Salva gli utenti nello stato
            setUtenti(datiUtenti.users || []);
        } catch (error) {
            console.error("Errore:", error);
            setErrore("Errore di connessione al server");
        } finally {
            setCaricamento(false);
        }
    }

    // Funzione per ottenere il percorso dell'immagine profilo
    function ottieniPercorsoImmagine(nomeImg) {
        // Se non esiste immagine → usa default
        if (!nomeImg || String(nomeImg).trim() === "") {
            return imgProfileDefault;
        }

        // Costruisce il path dell'immagine
        const percorsoImmagine = `/src/img/${nomeImg}`;

        // Se esiste nei moduli → restituisce quella
        // altrimenti usa default
        return moduliImmagini[percorsoImmagine] || imgProfileDefault;
    }

    // Funzione per aprire il profilo utente
    function apriProfiloUtente(idUtente) {
        navigate(`/profile/${idUtente}`);
    }

    // Se è in caricamento → mostra messaggio
    if (caricamento) {
        return (
            <div className="post-Contenitore">
                <div className="post-test">Caricamento degli Utenti...</div>
            </div>
        );
    }

    // Se c'è errore → mostra errore
    if (errore) {
        return (
            <div style={{ padding: "20px", color: "red" }}>
                {errore}
            </div>
        );
    }

    // Render principale
    return (
        <div style={{ padding: "20px" }}>
            <h1 className="h1">Utenti</h1>

            {/* Griglia utenti */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                    gap: "16px",
                    marginTop: "20px",
                }}
            >
                {utenti.map((utente) => (
                    <div
                        key={utente.id}

                        // Click → apre il profilo
                        onClick={() => apriProfiloUtente(utente.id)}

                        style={{
                            border: "1px solid #ccc",
                            borderRadius: "12px",
                            padding: "16px",
                            textAlign: "center",
                            cursor: "pointer",
                            backgroundColor: "#ffffff",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                            minHeight: "180px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "center",
                            alignItems: "center",
                        }}
                    >
                        {/* Immagine profilo */}
                        <img
                            src={ottieniPercorsoImmagine(utente.img)}
                            alt={utente.username}
                            style={{
                                width: "90px",
                                height: "90px",
                                borderRadius: "50%",
                                objectFit: "cover",
                                marginBottom: "12px",
                            }}

                            // Se immagine non trovata → fallback
                            onError={(e) => {
                                e.currentTarget.src = imgProfileDefault;
                            }}
                        />

                        {/* Username */}
                        <div style={{ fontWeight: "bold", fontSize: "16px" }}>
                            {utente.username}
                        </div>

                        {/* Email */}
                        <div style={{ fontSize: "13px", color: "#666", marginTop: "6px" }}>
                            {!utente || utente.email === ""
                                ? "Nessuna Email"
                                : `${utente.email}@vbgio.net`}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}