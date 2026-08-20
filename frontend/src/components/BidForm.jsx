import { useEffect, useState } from "react";

export default function BidForm({ minBidEth, onSubmit, disabled, loading }) {
  const [amount, setAmount] = useState(minBidEth);

  useEffect(() => {
    setAmount(minBidEth);
  }, [minBidEth]);

  const tooLow = amount === "" || Number(amount) < Number(minBidEth);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (tooLow || disabled) return;
    onSubmit(amount);
  };

  return (
    <form className="bid-form" onSubmit={handleSubmit}>
      <label htmlFor="bid-amount">Ваша ставка</label>
      <div className="bid-input-row">
        <input
          id="bid-amount"
          type="number"
          step="0.0001"
          min={minBidEth}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={disabled}
        />
        <span className="input-unit">ETH</span>
      </div>
      <p className="bid-hint">Минимальная ставка: {minBidEth} ETH</p>
      {tooLow && amount !== "" && <p className="bid-error">Ставка ниже минимально допустимой.</p>}
      <button type="submit" className="submit-button" disabled={disabled || tooLow || loading}>
        {loading ? "Подтверждение..." : "Сделать ставку"}
      </button>
    </form>
  );
}
