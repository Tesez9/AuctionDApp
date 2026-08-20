import { NavLink } from "react-router-dom";
import WalletButton from "./WalletButton";
import { useWallet } from "../context/WalletContext";

const linkClass = ({ isActive }) => (isActive ? "active" : "");

export default function Navbar() {
  const { address, isOwner } = useWallet();

  return (
    <header className="topbar">
      <div className="navbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">N</span>
          NEXUS <em>AUCTION</em>
        </NavLink>

        <nav className="nav-links">
          <NavLink to="/auctions" className={linkClass}>Аукционы</NavLink>
          {address && <NavLink to="/organizer" className={linkClass}>Мои лоты</NavLink>}
          {address && <NavLink to="/user" className={linkClass}>Кабинет</NavLink>}
          {isOwner && <NavLink to="/owner" className={linkClass}>Owner</NavLink>}
        </nav>

        <div className="nav-actions">
          {address && (
            <NavLink to="/organizer/create" className="create-button">
              + Создать лот
            </NavLink>
          )}
          <WalletButton />
        </div>
      </div>
    </header>
  );
}
