import { createContext, useContext, useEffect, useState } from 'react';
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

  // today's USD to ZMW rate, so prices already on the page can switch currency
  const [rate, setRate] = useState(null);
  useEffect(() => {
    api('/api/exchange-rate').then((r) => setRate(Number(r.usdToZmw))).catch(() => {});
  }, []);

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
    <PrefsContext.Provider value={{ theme, setTheme, currency, setCurrency, rate, money }}>
      {children}
    </PrefsContext.Provider>
  );
}

export function usePrefs() {
  return useContext(PrefsContext);
}