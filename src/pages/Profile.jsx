import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "@/css/globals.css";

import imgProfileDefault from "@/img/default.jpg";

// Carica automaticamente tutte le immagini presenti nella cartella /src/img
const moduliImmagini = import.meta.glob("/src/img/*", {
    eager: true,
    import: "default"
});

// URL base delle API
const API_BASE = "https://spo230803.webspace.spengergasse.at/8_Semester/wmc";

function Profilo() {
    // Recupera l'id dalla route /profile/:id
    const { id } = useParams();

    // Hook per navigare tra le pagine
    const navigate = useNavigate();

    // Stato caricamento pagina
    // Utente attualmente loggato
    const [utenteCorrente, setUtenteCorrente] = useState(null);

    // Utente del profilo visualizzato
    const [utenteProfilo, setUtenteProfilo] = useState(null);

    // Lista dei post dell'utente del profilo
    const [post, setPost] = useState([]);

    // Numero di commenti dell'utente
    const [numeroCommenti, setNumeroCommenti] = useState(0);

    // Stato per eventuali errori
    const [errore, setErrore] = useState("");

    // Funzione per ottenere il percorso corretto dell'immagine profilo
    function ottieniPercorsoImmagine(nomeImmagine) {
        if (!nomeImmagine || String(nomeImmagine).trim() === "") {
            return imgProfileDefault;
        }

        const percorsoImmagine = `/src/img/${nomeImmagine}`;
        return moduliImmagini[percorsoImmagine] || imgProfileDefault;
    }

    // Memorizza l'immagine del profilo per evitare ricalcoli inutili
    const immagineProfilo = useMemo(() => {
        return ottieniPercorsoImmagine(utenteProfilo?.img);
    }, [utenteProfilo]);

    useEffect(() => {
        // Variabile di sicurezza per evitare aggiornamenti di stato
        // quando il componente viene smontato
        let componenteMontato = true;

        // Funzione principale di caricamento profilo
        async function caricaProfilo() {
            try {
                setCaricamento(true);
                setErrore("");

                // Controlla se l'utente è loggato
                const rispostaLogin = await fetch(`${API_BASE}/login.php`, {
                    method: "GET",
                    credentials: "include",
                });

                const datiLogin = await rispostaLogin.json();

                // Se non è loggato o non ci sono dati utente → torna alla home
                if (!datiLogin?.logged || !datiLogin?.user) {
                    navigate("/");
                    return;
                }

                if (!componenteMontato) return;

                const utenteLoggato = datiLogin.user;
                setUtenteCorrente(utenteLoggato);

                // Se esiste id nella route usa quello,
                // altrimenti mostra il profilo dell'utente loggato
                const idUtenteDestinazione = id ? Number(id) : Number(utenteLoggato.id);

                let postUtente = [];

                // Primo tentativo: recupera direttamente i post dell'utente
                try {
                    const rispostaPost = await fetch(
                        `${API_BASE}/posts.php?fk_user=${idUtenteDestinazione}`,
                        {
                            method: "GET",
                            credentials: "include",
                        }
                    );

                    const datiPost = await rispostaPost.json();

                    if (datiPost?.success && Array.isArray(datiPost.data)) {
                        postUtente = datiPost.data;
                    }
                } catch {
                    // In caso di errore lascia array vuoto
                }

                // Se non trova post con la query filtrata,
                // prova a prendere tutti i post e filtrarli lato frontend
                if (!Array.isArray(postUtente) || postUtente.length === 0) {
                    const rispostaTuttiPost = await fetch(`${API_BASE}/posts.php`, {
                        method: "GET",
                        credentials: "include",
                    });

                    const datiTuttiPost = await rispostaTuttiPost.json();

                    if (datiTuttiPost?.success && Array.isArray(datiTuttiPost.data)) {
                        postUtente = datiTuttiPost.data.filter(
                            (singoloPost) => Number(singoloPost.fk_user) === idUtenteDestinazione
                        );
                    } else {
                        postUtente = [];
                    }
                } else {
                    // Ulteriore filtro di sicurezza
                    postUtente = postUtente.filter(
                        (singoloPost) => Number(singoloPost.fk_user) === idUtenteDestinazione
                    );
                }

                // Recupera i commenti dell'utente
                let commentiUtente = [];
                try {
                    const rispostaCommenti = await fetch(
                        `${API_BASE}/posts.php?type=comments&fk_user=${idUtenteDestinazione}`,
                        {
                            method: "GET",
                            credentials: "include",
                        }
                    );

                    const datiCommenti = await rispostaCommenti.json();

                    if (datiCommenti?.success && Array.isArray(datiCommenti.data)) {
                        commentiUtente = datiCommenti.data.filter(
                            (commento) => Number(commento.fk_user) === idUtenteDestinazione
                        );
                    }
                } catch {
                    commentiUtente = [];
                }

                // Determina quale utente mostrare nel profilo
                let utenteSelezionato = null;

                // Caso 1: l'utente visualizza il proprio profilo
                if (Number(utenteLoggato.id) === idUtenteDestinazione) {
                    utenteSelezionato = utenteLoggato;
                }
                // Caso 2: ricava i dati utente dai post
                else if (postUtente.length > 0) {
                    utenteSelezionato = {
                        id: idUtenteDestinazione,
                        username: postUtente[0].username,
                        img: postUtente[0].img,
                        email: "",
                    };
                }
                // Caso 3: ricava i dati utente dai commenti
                else if (commentiUtente.length > 0) {
                    utenteSelezionato = {
                        id: idUtenteDestinazione,
                        username: commentiUtente[0].username,
                        img: commentiUtente[0].img,
                        email: "",
                    };
                }
                // Caso 4: utente non trovato
                else {
                    setErrore("Utente non trovato.");
                    setCaricamento(false);
                    return;
                }

                if (!componenteMontato) return;

                // Aggiorna lo stato del componente
                setUtenteProfilo(utenteSelezionato);
                setPost(postUtente);
                setNumeroCommenti(commentiUtente.length);
            } catch (err) {
                console.error("Errore caricamento profilo:", err);

                if (componenteMontato) {
                    setErrore("Errore durante il caricamento del profilo.");
                }
            } finally {
                if (componenteMontato) {
                    setCaricamento(false);
                }
            }
        }

        caricaProfilo();

        // Cleanup del componente
        return () => {
            componenteMontato = false;
        };
    }, [id, navigate]);

    // Schermata di caricamento
    if (caricamento) {
        return (
            <div className="post-Contenitore">
                Caricamento del Profilo ...
            </div>
        );
    }

    // Schermata di errore
    if (errore) {
        return (
            <div style={{ padding: "24px" }}>
                <div className="error-API">Si è verificato un Errore: {errore}</div>
            </div>
        );
    }

    // Render principale del profilo
    return (
        <div style={{ padding: "24px", maxWidth: "1400px", margin: "0 auto" }}>
            <h1 style={{ marginBottom: "24px" }} className="h1">Profilo</h1>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr 0.8fr",
                    gap: "32px",
                    alignItems: "start",
                }}
            >
                {/* Colonna sinistra: informazioni e post */}
                <div>
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "20px",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                            marginBottom: "24px",
                        }}
                    >
                        <h2 style={{ marginTop: 0, marginBottom: "16px" }}>
                            Informazioni utente
                        </h2>

                        <p><strong>Username:</strong> {utenteProfilo?.username || "-"}</p>
                        <p>
                            <strong>Email:</strong>{" "}
                            {utenteProfilo.email === ""
                                ? "Non disponibile"
                                : `${utenteProfilo.email}@vbgio.net`}
                        </p>
                        <p><strong>Numero di post:</strong> {post.length}</p>
                        <p><strong>Numero di commenti:</strong> {numeroCommenti}</p>
                    </div>

                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "20px",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                        }}
                    >
                        <h2 style={{ marginTop: 0, marginBottom: "16px" }}>
                            Post dell'utente
                        </h2>

                        {post.length === 0 ? (
                            <p>Nessun post trovato.</p>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                {post.map((singoloPost) => (
                                    <div
                                        key={singoloPost.id}
                                        style={{
                                            border: "1px solid #e5e7eb",
                                            borderRadius: "12px",
                                            padding: "16px",
                                            background: "#fafafa",
                                        }}
                                    >
                                        <div style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}>
                                            Post #{singoloPost.id} • {singoloPost.created_at}
                                        </div>
                                        <div style={{ whiteSpace: "pre-wrap" }}>{singoloPost.text}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Colonna destra: immagine grande del profilo */}
                <div>
                    <div
                        style={{
                            background: "#ffffff",
                            borderRadius: "16px",
                            padding: "20px",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                            textAlign: "center",
                            position: "sticky",
                            top: "24px",
                        }}
                    >
                        <img
                            src={immagineProfilo}
                            alt="Foto profilo"
                            style={{
                                width: "100%",
                                maxWidth: "500px",
                                aspectRatio: "1 / 1",
                                objectFit: "cover",
                                borderRadius: "20px",
                                display: "block",
                                margin: "0 auto 20px auto",
                            }}
                        />

                        <div
                            style={{
                                fontSize: "32px",
                                fontWeight: "700",
                                lineHeight: 1.2,
                            }}
                        >
                            {utenteProfilo?.username || "Utente"}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Profilo;