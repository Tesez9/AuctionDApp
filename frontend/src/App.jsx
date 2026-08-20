import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WalletProvider, useWallet } from "./context/WalletContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Auctions from "./pages/Auctions";
import Auction from "./pages/Auction";
import CreateAuction from "./pages/CreateAuction";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import UserDashboard from "./pages/UserDashboard";
import OwnerDashboard from "./pages/OwnerDashboard";
import Users from "./pages/Users";
import "./App.css";

function NetworkBanner() {
  const { address, isCorrectNetwork, switchNetwork } = useWallet();
  if (!address || isCorrectNetwork) return null;
  return (
    <div className="network-banner">
      <span>Подключена не та сеть. Переключитесь на {"Anvil (Chain ID 31337)"}.</span>
      <button onClick={switchNetwork}>Переключить сеть</button>
    </div>
  );
}

function AppShell() {
  return (
    <div className="app-shell">
      <Navbar />
      <NetworkBanner />
      <main className="main-container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auctions" element={<Auctions />} />
          <Route path="/auction/:id" element={<Auction />} />
          <Route path="/organizer" element={<OrganizerDashboard />} />
          <Route path="/organizer/create" element={<CreateAuction />} />
          <Route path="/user" element={<UserDashboard />} />
          <Route path="/user/bids" element={<UserDashboard />} />
          <Route path="/user/won" element={<UserDashboard />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/owner/users" element={<Users />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <WalletProvider>
        <AppShell />
      </WalletProvider>
    </BrowserRouter>
  );
}
