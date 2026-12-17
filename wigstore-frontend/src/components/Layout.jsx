import { Link, NavLink, Outlet } from 'react-router-dom';
import PendingOrderBanner from './PendingOrderBanner';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { useCart } from '../context/CartContext';
import { STORE_NAME } from '../config';
import Icon from './Icon';
import Knob from './Knob';
import '../styles/accent.css';
import Popover from './Popover';
import SocialLinks from './SocialLinks';

const CURRENCIES = [
  { value: 'USD', label: 'USD' },
  { value: 'ZMW', label: 'ZMW' },
];
const THEMES = [
  { value: 'SYSTEM', label: 'Auto', icon: 'half' },
  { value: 'LIGHT', label: 'Light', icon: 'sun' },
  { value: 'DARK', label: 'Dark', icon: 'moon' },
];

export default function Layout() {
  const { user } = useAuth();
  const { theme, setTheme, currency, setCurrency } = usePrefs();
  const { count } = useCart();

  const tabs = [
    { to: '/', icon: 'grid', label: 'Shop', end: true },
    { to: '/wishlist', icon: 'heart', label: 'Wishlist' },
    { to: '/cart', icon: 'bag', label: 'Cart', count },
    ...(user && ['SELLER', 'ADMIN'].includes(user.role) ? [{ to: '/seller', icon: 'sliders', label: 'Seller' }] : []),
    
    user
      ? { to: '/account', icon: 'person', label: 'Account' }
      : { to: '/login', icon: 'person', label: 'Log in' },
  ];

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand">{STORE_NAME}</Link>

          <nav className="nav" aria-label="Main">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} data-tab={t.label}>
                <Icon name={t.icon} />
                <span>{t.label}</span>
                {t.count > 0 && <b className="badge">{t.count}</b>}
              </NavLink>
            ))}
          </nav>

          <Popover label="Preferences" icon="sliders">
            <div className="pop-row" style={{ '--i': 0 }}>
              <span className="pop-label">Currency</span>
              <Knob label="Currency" options={CURRENCIES} value={currency}
                    onChange={(v) => setCurrency(v)} />
            </div>
            <div className="pop-row" style={{ '--i': 1 }}>
              <span className="pop-label">Theme</span>
              <Knob label="Theme" iconOnly options={THEMES} value={theme}
                    onChange={(v, el) => setTheme(v, el)} />
            </div>
          </Popover>
        </div>
      </header>

      <main>
        <PendingOrderBanner />
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <SocialLinks />
          <Link to="/reviews">Reviews</Link>
        </div>
      </footer>
    </div>
  );
}