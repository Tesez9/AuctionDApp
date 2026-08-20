import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuctionCard from "../components/AuctionCard";
import { useWallet } from "../context/WalletContext";
import { getMergedAuctions } from "../services/auctionData";

export default function Home() {
  const { address, connect } = useWallet();
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    getMergedAuctions()
      .then((list) => mounted && setAuctions(list))
      .catch((e) => console.error(e))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [address]);

  const active = auctions.filter((a) => a.active);
  const featured = active.slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-eyebrow">
            <span /> WEB3 MARKETPLACE
          </div>
          <h1 className="hero-title">
            Находите редкое.
            <br />
            <i>Делайте ставку.</i>
          </h1>
          <p className="hero-description">
            Прозрачные аукционы на блокчейне. Каждый лот, ставка и результат — под вашим
            контролем.
          </p>
          <div className="hero-metrics">
            <div>
              <b>{auctions.length}</b>
              <span>лотов на платформе</span>
            </div>
            <div>
              <b>{active.length}</b>
              <span>активных сейчас</span>
            </div>
            <div>
              <b>100%</b>
              <span>on-chain сделок</span>
            </div>
          </div>
          <div className="hero-actions">
            <Link to="/auctions" className="submit-button">
              Смотреть аукционы
            </Link>
            {!address && (
              <button className="cancel-button" onClick={connect}>
                Подключить MetaMask
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p>LIVE NOW</p>
            <h2>Активные лоты</h2>
          </div>
          <Link to="/auctions" className="section-link">
            Все аукционы →
          </Link>
        </div>

        {loading && <p className="muted">Загрузка...</p>}
        {!loading && !featured.length && (
          <div className="empty-state">
            <h3>Аукционов пока нет</h3>
            <p>Будьте первым — создайте лот на платформе.</p>
            {address && (
              <Link to="/organizer/create" className="submit-button">
                Создать лот
              </Link>
            )}
          </div>
        )}
        <div className="auction-grid">
          {featured.map((a) => (
            <AuctionCard key={a.contractAuctionId} auction={a} />
          ))}
        </div>
      </section>
    </>
  );
}
