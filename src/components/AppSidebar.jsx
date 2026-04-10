import "@/css/globals.css";
import "@/css/post.css";
import { useNavigate, useLocation } from "react-router-dom";

function AppSidebar() {
    return (
        <header className="app-navbar-wrapper">
            <nav className="app-navbar">
                <ElementiBarra />
            </nav>
        </header>
    );
}

function ElementiBarra() {
    const navigate = useNavigate();
    const location = useLocation();

    const rawUser = localStorage.getItem("user");
    const currentUser = rawUser ? JSON.parse(rawUser) : null;

    const elementi = [
        { nome: "Home", link: "/" },
        { nome: "Profilo", link: null },
        { nome: "Utenti", link: "/utenti" },
        { nome: "LogOut", link: "/logout" }
    ];

    function handleNavigate(elemento) {
        if (elemento.nome === "Profilo") {
            if (!currentUser || !currentUser.id) {
                alert("Utente non loggato o ID non disponibile");
                return;
            }

            navigate(`/profile/${currentUser.id}`);
            return;
        }

        navigate(elemento.link);
    }

    return (
        <ul className="app-navbar-list">
            {elementi.map((el, idx) => {
                const profilePath =
                    currentUser && currentUser.id ? `/profile/${currentUser.id}` : "";
                const currentPath = el.nome === "Profilo" ? profilePath : el.link;
                const isActive = currentPath !== "" && location.pathname === currentPath;

                return (
                    <li key={idx} className="app-navbar-item">
                        <button
                            type="button"
                            className={`app-navbar-link ${isActive ? "active" : ""}`}
                            onClick={() => handleNavigate(el)}
                        >
                            {el.nome}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

export default AppSidebar;