import { useEffect, useMemo, useState } from "react";
import AuctionCard from "../components/AuctionCard";
import { useWallet } from "../context/WalletContext";
import { getMergedAuctions } from "../services/auctionData";

const FILTERS = [
  ["all", "Все"],
  ["active", "Активные"],
  ["ended", "Завершённые"],
];

export default function Auctions() {
  const { address } = useWallet();
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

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

  const filtered = useMemo(() => {
    return auctions
      .filter((a) => (filter === "all" ? true : filter === "active" ? a.active : !a.active))
      .filter((a) => a.title.toLowerCase().includes(search.toLowerCase()));
  }, [auctions, filter, search]);

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <p>EXPLORE COLLECTION</p>
          <h2>Все аукционы</h2>
        </div>
        <div className="filter-tabs">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              className={filter === key ? "active" : ""}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <input
        className="search-input"
        placeholder="Поиск по названию..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading && <p className="muted">Загрузка...</p>}
      {!loading && !filtered.length && (
        <div className="empty-state">
          <h3>Ничего не найдено</h3>
          <p>Попробуйте изменить фильтр или запрос.</p>
        </div>
      )}
      <div className="auction-grid">
        {filtered.map((a) => (
          <AuctionCard key={a.contractAuctionId} auction={a} />
        ))}
      </div>
    </section>
  );
}
