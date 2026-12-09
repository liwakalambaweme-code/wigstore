import { formatMoney } from '../utils/money';

export default function WigCard({ wig, index = 0 }) {
  return (
    <article className="wig-card" style={{ '--i': Math.min(index, 8) }}>
      <div className="wig-photo-wrap">
        {wig.coverImageUrl ? (
          <img className="wig-photo" src={wig.coverImageUrl} alt={wig.name} loading="lazy" />
        ) : (
          <div className="wig-photo empty">No photo yet</div>
        )}
      </div>
      <div className="wig-info">
        <h3 className="wig-name">{wig.name}</h3>
        <div className="wig-price">{formatMoney(wig.displayPrice, wig.displayCurrency)}</div>
        <div className="wig-meta">
          {wig.lengthInches}" · {wig.densityPercent}% · {wig.hairType === 'NATURAL' ? 'Natural' : 'Synthetic'}
        </div>
        {wig.stockQuantity === 0 && <div className="wig-meta">Sold out</div>}
      </div>
    </article>
  );
}
