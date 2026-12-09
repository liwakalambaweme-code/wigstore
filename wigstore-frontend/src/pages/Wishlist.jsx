import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { usePrefs } from '../context/PrefsContext';

export default function Wishlist() {
  const { wishlist, toggleWish } = useCart();
  const { money } = usePrefs();
  if (wishlist.length === 0) {
    return (<><h1>Wishlist</h1><p>Tap the heart on a wig to save it here.</p><Link className="btn" to="/">Browse wigs</Link></>);
  }
  return (
    <>
      <h1>Wishlist</h1>
      <ul className="lines">
        {wishlist.map((w) => (
          <li key={w.wigId} className="line">
            <div className="line-photo">{w.image && <img src={w.image} alt="" />}</div>
            <div className="line-body">
              <div className="line-name">{w.name}</div>
              <div className="wig-meta">{w.lengthInches}" · {w.hairType === 'NATURAL' ? 'Natural' : 'Synthetic'}</div>
              <div>{money(w.priceUsd)}</div>
              <button className="link-btn" onClick={() => toggleWish({ id: w.wigId, name: w.name, priceUsd: w.priceUsd,
                coverImageUrl: w.image, lengthInches: w.lengthInches, hairType: w.hairType, stockQuantity: w.stock })}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}