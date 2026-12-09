import { useEffect, useState } from 'react';
import { CONTACT, WHATSAPP_NUMBER } from '../config';
import '../styles/social.css';

// Put the logo files in  public/logos/  named instagram, tiktok, whatsapp  (svg, png, webp or jpg).
// They are shown as a single colour: black on a light page, white on a dark page.
// Use the transparent "glyph" versions from each company's brand page.
const TYPES = ['svg', 'png', 'webp'];

const LINKS = [
  { name: 'instagram', label: 'Instagram', href: CONTACT.instagram },
  { name: 'tiktok', label: 'TikTok', href: CONTACT.tiktok },
  { name: 'whatsapp', label: 'WhatsApp', href: WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : '' },
];

// find which file exists: svg first, then png, then webp
function useLogoUrl(name) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (function tryNext(i) {
      if (i >= TYPES.length || cancelled) return;
      const src = `/logos/${name}.${TYPES[i]}`;
      const img = new Image();
      img.onload = () => { if (!cancelled) setUrl(src); };
      img.onerror = () => tryNext(i + 1);
      img.src = src;
    })(0);
    return () => { cancelled = true; };
  }, [name]);
  return url;
}

function Social({ name, label, href }) {
  const url = useLogoUrl(name);
  if (!href) return null;
  return (
    <a className="social-link" href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>
      {url
        ? <span className="social-mark" style={{ '--logo': `url(${url})` }} />
        : <span className="social-text">{label}</span>}     {/* until the file is added */}
    </a>
  );
}

export default function SocialLinks() {
  return (
    <div className="social">
      <a className="social-link" href={`mailto:${CONTACT.email}`} aria-label="Email" title={CONTACT.email}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.25"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
          <path d="M4 7.5l8 6 8-6" />
        </svg>
      </a>
      {LINKS.map((l) => <Social key={l.name} {...l} />)}
    </div>
  );
}
