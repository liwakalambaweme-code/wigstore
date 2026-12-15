import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { revealFrom } from '../utils/motion';
import { api } from '../api/client';
import { formatMoney } from '../utils/money';

const PrefsContext = createContext(null);

function read(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}
function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'SYSTEM') root.removeAttribute('data-theme');   // follow the phone
  else root.setAttribute('data-theme', theme.toLowerCase());
}

export function PrefsProvider({ children }) {
  const [theme, setThemeState] = useState(() => read('theme', 'SYSTEM'));       // LIGHT | DARK | SYSTEM
  const [currency, setCurrencyState] = useState(() => read('currency', 'USD')); // USD | ZMW

  useEffect(() => { applyTheme(theme); }, [theme]);

  // The kwacha rate (live from the bank, through our backend). It is read when the shop opens and
  // again every 15 minutes while the page stays open. Every kwacha price uses this one number.
  // refreshRate(true) asks the backend for a brand new rate (used on the payment page).
  const [rate, setRate] = useState(null);
  const [rateSource, setRateSource] = useState('');
  const refreshRate = useCallback((fresh = false) =>
    api(`/api/exchange-rate${fresh ? '?fresh=true' : ''}`)
      .then((r) => {
        setRate(Number(r.usdToZmw));
        setRateSource(r.source ?? '');
        return Number(r.usdToZmw);
      })
      .catch(() => null),            // if it fails, keep showing the rate we already have
  []);
  useEffect(() => {
    refreshRate();
    const timer = setInterval(() => refreshRate(), 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, [refreshRate]);

  // price in USD in, price in the visitor's currency out
  function money(usd) {
    if (currency === 'ZMW' && rate) return formatMoney(Number(usd) * rate, 'ZMW');
    return formatMoney(usd, 'USD');
  }

  // originEl is the knob that was tapped: the colour change grows out of it
  function setTheme(next, originEl) {
    if (next === theme) return;
    revealFrom(originEl, () => {
      applyTheme(next);
      setThemeState(next);
      write('theme', next);
    });
  }

  function setCurrency(next) {
    setCurrencyState(next);
    write('currency', next);
  }

  return (
    <PrefsContext.Provider value={{ theme, setTheme, currency, setCurrency, rate, rateSource, refreshRate, money }}>
      {children}
    </PrefsContext.Provider>
  );
}

export function usePrefs() {
  return useContext(PrefsContext);
}