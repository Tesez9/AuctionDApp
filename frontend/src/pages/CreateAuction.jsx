import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { uploadToIPFS } from "../services/pinata";
import * as chain from "../services/blockchain";
import { api } from "../services/api";

export default function CreateAuction() {
  const { address, isBlocked, connect } = useWallet();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startPrice, setStartPrice] = useState("");
  const [increment, setIncrement] = useState("0.01");
  const [durationValue, setDurationValue] = useState("1");
  const [durationUnit, setDurationUnit] = useState("hours");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("");
  const [error, setError] = useState(null);

  const canSubmit = Boolean(
    title && startPrice && increment && durationValue && file
  );

  const totalDurationMinutes = () => {
    const v = Math.max(0, Number(durationValue) || 0);
    return durationUnit === "hours" ? v * 60 : v;
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0] || null;
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = selected.name.split(".").pop().toLowerCase();
    const validType = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "image/svg+xml",
    ].includes(selected.type);
    const validExt = ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext);
    if (!validType || !validExt) {
      setError("Можно загрузить только изображения: PNG, JPG, WEBP, GIF или SVG.");
      setFile(null);
      e.target.value = "";
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError("Файл слишком большой. Максимальный размер — 10 МБ.");
      setFile(null);
      e.target.value = "";
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address) return connect();
    if (!canSubmit || isBlocked) return;

    setLoading(true);
    setError(null);
    try {
      setStep("Загрузка изображения в IPFS...");
      const imageCid = await uploadToIPFS(file);

      setStep("Подтвердите транзакцию в MetaMask...");
      const { auctionId } = await chain.createAuctionOnChain({
        metadataCID: imageCid,
        startPriceEth: startPrice,
        minimumIncrementEth: increment,
        durationMinutes: totalDurationMinutes(),
      });

      setStep("Сохранение описания лота...");
      await api.createAuctionRecord({
        contract_auction_id: auctionId,
        title,
        description,
        seller: address,
        image_cid: imageCid,
        metadata_cid: imageCid,
        start_price_eth: Number(startPrice),
        minimum_increment_eth: Number(increment),
      });

      navigate(`/auction/${auctionId}`);
    } catch (err) {
      setError(chain.describeTxError(err));
    } finally {
      setLoading(false);
      setStep("");
    }
  };

  return (
    <section className="section narrow">
      <div className="section-heading">
        <div>
          <p>ORGANIZER</p>
          <h2>
            Создать <i>новый лот</i>
          </h2>
        </div>
      </div>
      <p className="dialog-intro">
        Изображение будет загружено в IPFS через Pinata, а лот создан в смарт-контракте.
        Потребуется подтверждение транзакции в MetaMask.
      </p>

      {!address && <div className="banner">Подключите кошелёк, чтобы создать аукцион.</div>}
      {isBlocked && (
        <div className="banner banner-error">Ваш аккаунт заблокирован платформой.</div>
      )}
      {error && <div className="banner banner-error">{error}</div>}

      <form className="create-form" onSubmit={handleSubmit}>
        <label>
          Название лота
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="MacBook Pro M3"
          />
        </label>
        <label>
          Описание
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder='MacBook Pro 14", 16 GB RAM...'
          />
        </label>
        <div className="form-row">
          <label>
            Стартовая цена
            <div className="input-with-unit">
              <input
                required
                type="number"
                min="0"
                step="0.0001"
                value={startPrice}
                onChange={(e) => setStartPrice(e.target.value)}
              />
              <span className="input-unit">ETH</span>
            </div>
          </label>
          <label>
            Мин. шаг ставки
            <div className="input-with-unit">
              <input
                required
                type="number"
                min="0"
                step="0.0001"
                value={increment}
                onChange={(e) => setIncrement(e.target.value)}
              />
              <span className="input-unit">ETH</span>
            </div>
          </label>
          <label>
            Длительность
            <div className="input-with-unit">
              <input
                required
                type="number"
                min="1"
                step="1"
                value={durationValue}
                onChange={(e) => setDurationValue(e.target.value)}
              />
              <select
                className="duration-unit"
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value)}
              >
                <option value="hours">ч</option>
                <option value="minutes">мин</option>
              </select>
            </div>
          </label>
        </div>

        <label className={`file-upload ${file ? "has-file" : ""}`}>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          <span className="upload-icon">+</span>
          <span>{file ? file.name : "Загрузить изображение"}</span>
          <small>PNG, JPG или WEBP</small>
        </label>

        <button className="submit-button" type="submit" disabled={!canSubmit || loading || isBlocked}>
          {loading ? step || "Публикация..." : "Опубликовать аукцион"}
        </button>
      </form>
    </section>
  );
}
