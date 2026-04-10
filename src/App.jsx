import { Routes, Route } from "react-router-dom";
import AppSidebar from "./components/AppSidebar";
import Profile from "@/pages/Profile.jsx";
import Home from "@/pages/Home.jsx";
import Index from "@/pages/Index.jsx";
import Logout from "@/pages/Logout.jsx"
import Utenti from "@/pages/Utenti.jsx";


function App() {
    return (
        <>
            <AppSidebar />
            <main className="main">
                <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/profile/:id" element={<Profile />} />
                    <Route path="/utenti" element={<Utenti />} />
                    <Route path="/logout" element={<Logout/>} />
                </Routes>
            </main>
        </>
    );
}

export default App;