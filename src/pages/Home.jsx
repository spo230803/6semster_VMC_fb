import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@/css/post.css";
import imgProfileDefault from "@/img/default.jpg";

// Carica automaticamente tutte le immagini presenti in /src/img
const moduliImmagini = import.meta.glob("/src/img/*", {
    eager: true,
    import: "default"
});

// API per i post
const API_POST =
    "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/posts.php";

// API per il login
const API_LOGIN =
    "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/login.php";

// API per i commenti
const API_COMMENTI =
    "https://spo230803.webspace.spengergasse.at/8_Semester/wmc/posts.php?type=comments";

export default function Home() {
    const navigate = useNavigate();

    // Utente attualmente loggato
    const [utenteCorrente, setUtenteCorrente] = useState(null);

    // Lista dei post caricati
    const [post, setPost] = useState([]);

    // Testo del nuovo post
    const [testoNuovoPost, setTestoNuovoPost] = useState("");

    // Oggetto che contiene il testo dei commenti, uno per ogni post
    const [inputCommenti, setInputCommenti] = useState({});

    // Stato di caricamento generale
    const [caricamento, setCaricamento] = useState(true);

    // Stato per il controllo iniziale del login
    const [controlloLogin, setControlloLogin] = useState(true);

    // Stato per il salvataggio del post
    const [salvataggioPost, setSalvataggioPost] = useState(false);

    // Stato per il salvataggio dei commenti
    const [salvataggioCommenti, setSalvataggioCommenti] = useState({});

    // Stato per eventuali errori
    const [errore, setErrore] = useState("");

    // Funzione per formattare data e ora in formato italiano
    function formattaDataOra(stringaData) {
        if (!stringaData) return "";

        const data = new Date(stringaData);

        if (Number.isNaN(data.getTime())) return stringaData;

        return data.toLocaleString("it-IT", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    // Funzione per ottenere il percorso corretto dell'immagine
    function ottieniPercorsoImmagine(nomeImmagine) {
        if (!nomeImmagine) return imgProfileDefault;

        const percorsoImmagine = `/src/img/${nomeImmagine}`;
        return moduliImmagini[percorsoImmagine] || imgProfileDefault;
    }

    // Controlla se l'utente è loggato e poi carica i post
    async function controllaLoginECarica() {
        try {
            setControlloLogin(true);
            setErrore("");

            const risposta = await fetch(API_LOGIN, {
                method: "GET",
                credentials: "include",
                headers: {
                    Accept: "application/json"
                }
            });

            const risultato = await risposta.json();

            if (!risposta.ok || !risultato.success) {
                throw new Error(risultato.message || "Errore durante il controllo login");
            }

            // Se non è loggato, cancella il localStorage e torna alla pagina iniziale
            if (!risultato.logged) {
                localStorage.removeItem("user");
                navigate("/");
                return;
            }

            // Costruisce l'oggetto utente usando i dati del backend
            const utenteDalBackend = {
                id: risultato.user.id,
                username: risultato.user.username,
                img: risultato.user.img || ""
            };

            setUtenteCorrente(utenteDalBackend);
            localStorage.setItem("user", JSON.stringify(utenteDalBackend));

            await caricaPost();
        } catch (err) {
            setErrore(err.message || "Errore generico");
            navigate("/");
        } finally {
            setControlloLogin(false);
        }
    }

    // Carica tutti i post e, per ciascun post, anche i commenti
    async function caricaPost(mostraLoader = true) {
        try {
            setCaricamento(true);
            setErrore("");

            const rispostaPost = await fetch(API_POST, {
                method: "GET",
                headers: {
                    Accept: "application/json"
                }
            });

            const risultatoPost = await rispostaPost.json();

            if (!rispostaPost.ok || !risultatoPost.success) {
                throw new Error(risultatoPost.message || "Errore nel recupero dei post");
            }

            // Prepara i post base senza commenti
            const postBase = (risultatoPost.data || []).map((singoloPost) => ({
                id: singoloPost.id,
                fk_user: singoloPost.fk_user,
                img: singoloPost.img || "",
                username: singoloPost.username || "utente",
                text: singoloPost.text || "",
                createdAt: singoloPost.created_at || "",
                commenti: []
            }));

            // Per ogni post recupera anche i commenti associati
            const postConCommenti = await Promise.all(
                postBase.map(async (singoloPost) => {
                    try {
                        const rispostaCommenti = await fetch(
                            `${API_COMMENTI}&fk_post=${singoloPost.id}`,
                            {
                                method: "GET",
                                headers: {
                                    Accept: "application/json"
                                }
                            }
                        );

                        const risultatoCommenti = await rispostaCommenti.json();

                        if (!rispostaCommenti.ok || !risultatoCommenti.success) {
                            return singoloPost;
                        }

                        const commenti = (risultatoCommenti.data || []).map((commento) => ({
                            id: commento.id,
                            fk_user: commento.fk_user,
                            fk_post: commento.fk_post,
                            username: commento.username || "utente",
                            img: commento.img || "",
                            text: commento.text || "",
                            createdAt: commento.created_at || ""
                        }));

                        return {
                            ...singoloPost,
                            commenti
                        };
                    } catch {
                        return singoloPost;
                    }
                })
            );

            setPost(postConCommenti);
        } catch (err) {
            setErrore(err.message || "Errore nel caricamento dei post");
        } finally {
            if (mostraLoader) setCaricamento(false);
            setCaricamento(false);
        }
    }

    // Eseguito al primo caricamento:
    // 1. controlla il login
    // 2. carica i post
    // 3. attiva aggiornamento automatico ogni 10 secondi
    useEffect(() => {
        controllaLoginECarica();

        const idIntervallo = setInterval(() => {
            caricaPost(false);
        }, 10000);

        return () => clearInterval(idIntervallo);
    }, []);

    // Salva un nuovo post
    async function gestisciAggiuntaPost() {
        const testoPulito = testoNuovoPost.trim();

        if (testoPulito === "") return;
        if (!utenteCorrente) return;

        try {
            setSalvataggioPost(true);
            setErrore("");

            const risposta = await fetch(API_POST, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify({
                    fk_user: utenteCorrente.id,
                    text: testoPulito
                })
            });

            const risultato = await risposta.json();

            if (!risposta.ok || !risultato.success) {
                throw new Error(risultato.message || "Errore nel salvataggio del post");
            }

            const nuovoPostDaApi = {
                id: risultato.data.id,
                fk_user: risultato.data.fk_user,
                img: risultato.data.img || "",
                username: risultato.data.username || utenteCorrente.username,
                text: risultato.data.text || testoPulito,
                createdAt: risultato.data.created_at || new Date().toISOString(),
                commenti: []
            };

            setPost((precedenti) => [nuovoPostDaApi, ...precedenti]);
            setTestoNuovoPost("");
        } catch (err) {
            setErrore(err.message || "Errore generico");
        } finally {
            setSalvataggioPost(false);
        }
    }

    // Aggiorna il testo del commento relativo a un determinato post
    function gestisciCambioCommento(idPost, valore) {
        setInputCommenti((precedenti) => ({
            ...precedenti,
            [idPost]: valore
        }));
    }

    // Salva un nuovo commento per un determinato post
    async function gestisciAggiuntaCommento(idPost) {
        const testoPulito = (inputCommenti[idPost] || "").trim();

        if (testoPulito === "") return;
        if (!utenteCorrente) return;

        try {
            setSalvataggioCommenti((precedenti) => ({
                ...precedenti,
                [idPost]: true
            }));
            setErrore("");

            const risposta = await fetch(API_COMMENTI, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify({
                    fk_user: utenteCorrente.id,
                    fk_post: idPost,
                    text: testoPulito
                })
            });

            const risultato = await risposta.json();

            if (!risposta.ok || !risultato.success) {
                throw new Error(risultato.message || "Errore nel salvataggio del commento");
            }

            const nuovoCommento = {
                id: risultato.data.id,
                fk_user: risultato.data.fk_user,
                fk_post: risultato.data.fk_post,
                username: risultato.data.username || utenteCorrente.username,
                img: risultato.data.img || utenteCorrente.img || "",
                text: risultato.data.text || testoPulito,
                createdAt: risultato.data.created_at || new Date().toISOString()
            };

            setPost((precedenti) =>
                precedenti.map((singoloPost) =>
                    singoloPost.id === idPost
                        ? { ...singoloPost, commenti: [...singoloPost.commenti, nuovoCommento] }
                        : singoloPost
                )
            );

            setInputCommenti((precedenti) => ({
                ...precedenti,
                [idPost]: ""
            }));
        } catch (err) {
            setErrore(err.message || "Errore generico");
        } finally {
            setSalvataggioCommenti((precedenti) => ({
                ...precedenti,
                [idPost]: false
            }));
        }
    }

    // Durante il controllo iniziale del login mostra schermata di attesa
    if (controlloLogin) {
        console.log("Verifica dell'accesso");
        return (
            <div className="post-Contenitore">
                <div className="post-test">Verifica del login...</div>
            </div>
        );
    }

    return (
        <>
            {/* Messaggio di errore API */}
            {errore && <div className="api-error">{errore}</div>}

            {/* Area creazione nuovo post */}
            {utenteCorrente && (
                <div className="post-Contenitore-new-post">
                    <div className="post-imgProfile">
                        <img
                            src={ottieniPercorsoImmagine(utenteCorrente.img)}
                            alt={"User: " + utenteCorrente.username}
                            onClick={() => {
                                navigate("/profile/" + utenteCorrente.id);
                            }}
                        />
                        <span>{utenteCorrente.username}</span>
                    </div>

                    <div className="post-test">
                        <textarea
                            className="post-input"
                            placeholder="Scrivi un nuovo post..."
                            value={testoNuovoPost}
                            onChange={(e) => setTestoNuovoPost(e.target.value)}
                        />
                        <button
                            className="post-button"
                            onClick={gestisciAggiuntaPost}
                            disabled={salvataggioPost}
                        >
                            {salvataggioPost ? "Salvataggio..." : "Salva post"}
                        </button>
                    </div>
                </div>
            )}

            {/* Se i post sono in caricamento */}
            {caricamento ? (
                <div className="post-Contenitore">
                    <div className="post-test">Caricamento post...</div>
                </div>
            ) : post.length > 0 ? (
                // Lista post
                post.map((singoloPost) => (
                    <div key={singoloPost.id} className="post-Contenitore">
                        <div className="post-imgProfile">
                            <img
                                src={ottieniPercorsoImmagine(singoloPost.img)}
                                alt={"User: " + singoloPost.username}
                                onClick={() => navigate("/profile/" + singoloPost.fk_user)}
                            />
                            <span>{singoloPost.username}</span>
                        </div>

                        <div className="post-test">
                            <div className="post-text-main">{singoloPost.text}</div>
                            <div className="post-date">
                                {formattaDataOra(singoloPost.createdAt)}
                            </div>

                            {/* Commenti del post */}
                            {singoloPost.commenti.map((commento) => (
                                <div key={commento.id} className="commento">
                                    <div className="post-imgProfile">
                                        <img
                                            src={ottieniPercorsoImmagine(commento.img)}
                                            alt={"User: " + commento.username}
                                            onClick={() => navigate("/profile/" + commento.fk_user)}
                                        />
                                        <span>{commento.username}</span>
                                    </div>

                                    <div className="post-test">
                                        <div className="post-text">{commento.text}</div>
                                        <div className="post-date">
                                            {formattaDataOra(commento.createdAt)}
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* Form per aggiungere un commento */}
                            {utenteCorrente && (
                                <div className="commento commento-form">
                                    <div className="post-imgProfile">
                                        <img
                                            src={ottieniPercorsoImmagine(utenteCorrente.img)}
                                            alt={"User: " + utenteCorrente.username}
                                        />
                                        <span>{utenteCorrente.username}</span>
                                    </div>

                                    <div className="post-test">
                                        <textarea
                                            className="post-input comment-input"
                                            placeholder="Scrivi un commento..."
                                            value={inputCommenti[singoloPost.id] || ""}
                                            onChange={(e) =>
                                                gestisciCambioCommento(singoloPost.id, e.target.value)
                                            }
                                        />
                                        <button
                                            className="post-button"
                                            onClick={() => gestisciAggiuntaCommento(singoloPost.id)}
                                            disabled={!!salvataggioCommenti[singoloPost.id]}
                                        >
                                            {salvataggioCommenti[singoloPost.id]
                                                ? "Salvataggio..."
                                                : "Salva commento"}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))
            ) : (
                // Nessun post presente
                <div className="post-Contenitore">
                    <div className="post-test">Nessun post disponibile</div>
                </div>
            )}
        </>
    );
}