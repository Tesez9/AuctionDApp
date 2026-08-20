import { Link } from "react-router-dom";
import Countdown from "./Countdown";
import { cidToUrl } from "../services/pinata";

export default function AuctionCard({ auction }) {
  const hasBid = Number(auction.highestBidEth) > 0;
  const currentBid = hasBid ? auction.highestBidEth : auction.startPriceEth;

  return (
    <Link to={`/auction/${auction.contractAuctionId}`} className="auction-card-link">
      <article className="auction-card">
        <div className="image-wrap">
          <img
            src={cidToUrl(auction.imageCid)}
            alt={auction.title}
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
          <span className="contract-chip">#{auction.contractAuctionId}</span>
          {!auction.active && <span className="status-chip ended corner">Завершён</span>}
          <div className="image-overlay" />
        </div>
        <div className="auction-content">
          <p className="lot-label">DIGITAL AUCTION</p>
          <h3 className="lot-title">{auction.title}</h3>
          <p className="lot-description">
            {auction.description || "Описание появится после публикации."}
          </p>
          <div className="auction-meta">
            <span>{hasBid ? "Текущая ставка" : "Стартовая цена"}</span>
            <b>{currentBid} ETH</b>
          </div>
        </div>
        <div className="card-actions">
          {auction.active ? (
            <span className="bid-button">
              <span>Сделать ставку</span>
              <Countdown endTime={auction.endTime} />
            </span>
          ) : (
            <span className="bid-button ended">Аукцион завершён</span>
          )}
        </div>
      </article>
    </Link>
  );
}
