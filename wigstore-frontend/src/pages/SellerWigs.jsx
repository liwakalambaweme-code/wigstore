import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { usePrefs } from '../context/PrefsContext';
import Button from '../components/Button';
import '../styles/payment.css';
import '../styles/seller.css';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIDE = 1600;           // phone photos are huge; the shop only needs this much

// shrinks a phone photo to a JPEG of at most 1600px, so it uploads fast and stays under the 5MB limit
async function shrink(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;                 // could not read it here: send it as it is
  }
}

const EMPTY = { name: '', description: '', priceUsd: '', color: '', lengthInches: '', densityPercent: '', hairType: '', stockQuantity: '' };

function WigForm({ wig, onDone }) {
  const [form, setForm] = useState(() => wig ? {
    name: wig.name, description: wig.description ?? '', priceUsd: wig.priceUsd, color: wig.color ?? '',
    lengthInches: wig.lengthInches, densityPercent: wig.densityPercent, hairType: wig.hairType,
    stockQuantity: wig.stockQuantity,
  } : EMPTY);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const [images, setImages] = useState(wig?.images ?? []);     // photos already saved
  const [picked, setPicked] = useState([]);                      // new photos: { file, preview }
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');

  useEffect(() => () => picked.forEach((p) => URL.revokeObjectURL(p.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function choose(e) {
    setPhotoError('');
    const files = [...e.target.files];
    e.target.value = '';
    const bad = files.find((f) => !ALLOWED.includes(f.type));
    if (bad) { setPhotoError('Error: only JPG, PNG or WEBP photos can be used.'); return; }
    const ready = await Promise.all(files.map(async (f) => {
      const small = await shrink(f);
      return { file: small, preview: URL.createObjectURL(small) };
    }));
    setPicked((p) => [...p, ...ready]);
  }
  const dropPicked = (i) => setPicked((p) => p.filter((_, k) => k !== i));

  async function makeCover(img) {
    try {
      await api(`/api/wigs/${wig.id}/images/${img.id}/primary`, { method: 'PUT' });
      setImages((list) => list.map((x) => ({ ...x, primaryImage: x.id === img.id })));
    } catch (e) { setPhotoError(`Error: ${e.message}`); }
  }
  async function removeImage(img) {
    try {
      await api(`/api/wigs/${wig.id}/images/${img.id}`, { method: 'DELETE' });
      setImages((list) => list.filter((x) => x.id !== img.id));
    } catch (e) { setPhotoError(`Error: ${e.message}`); }
  }

  function check() {
    if (!form.name.trim()) return 'Error: enter the wig name.';
    if (!(Number(form.priceUsd) > 0)) return 'Error: the price must be more than zero.';
    if (!(Number(form.lengthInches) > 0)) return 'Error: enter the length in inches.';
    const d = Number(form.densityPercent);
    if (!(d > 0 && d <= 300)) return 'Error: enter the density as a percentage, for example 150.';
    if (!form.hairType) return 'Error: choose natural or synthetic.';
    if (form.stockQuantity === '' || Number(form.stockQuantity) < 0) return 'Error: enter how many are in stock.';
    return '';
  }

  async function save() {
    const problem = check();
    if (problem) { setError(problem); return; }
    setStatus('loading');
    setError('');
    let saved = wig;
    try {
      const body = {
        name: form.name.trim(), description: form.description.trim(), priceUsd: Number(form.priceUsd),
        color: form.color.trim(), lengthInches: Number(form.lengthInches),
        densityPercent: Number(form.densityPercent), hairType: form.hairType,
        stockQuantity: Number(form.stockQuantity),
      };
      saved = wig
        ? await api(`/api/wigs/${wig.id}`, { method: 'PUT', body })
        : await api('/api/wigs', { method: 'POST', body });
    } catch (e) {
      setStatus('error');
      setError(e instanceof TypeError ? 'Error: bad connection. Try again.' : `Error: ${e.message}`);
      return;
    }
    if (picked.length > 0) {
      try {
        const data = new FormData();
        picked.forEach((p) => data.append('files', p.file));
        await api(`/api/wigs/${saved.id}/images`, { method: 'POST', form: data });
      } catch (e) {
        // the wig itself is saved; only the photos are missing. Switch to editing it so a retry adds just the photos.
        setStatus('error');
        setError(`The wig was saved, but the photos did not upload (${e.message}). Press Save again to retry the photos.`);
        if (!wig) onDone(saved, { stay: true });
        return;
      }
    }
    setStatus('success');
    setTimeout(() => onDone(saved), 700);
  }

  return (
    <form className="form wig-form" onSubmit={(e) => e.preventDefault()}>
      <h2>{wig ? 'Edit wig' : 'Add a wig'}</h2>

      <div className="field">
        <label>Photos</label>
        <div className="photo-grid">
          {images.map((img) => (
            <div key={img.id} className="photo" data-cover={img.primaryImage}>
              <img src={img.url} alt="" />
              <div className="photo-bar">
                {img.primaryImage ? <span>Cover</span> : <button type="button" onClick={() => makeCover(img)}>Make cover</button>}
                <button type="button" onClick={() => removeImage(img)} aria-label="Delete photo">Delete</button>
              </div>
            </div>
          ))}
          {picked.map((p, i) => (
            <div key={p.preview} className="photo new">
              <img src={p.preview} alt="" />
              <div className="photo-bar">
                <span>New</span>
                <button type="button" onClick={() => dropPicked(i)} aria-label="Remove photo">Remove</button>
              </div>
            </div>
          ))}
          <label className="photo add">
            <span>+ Add photos</span>
            <input type="file" accept="image/*" multiple onChange={choose} />
          </label>
        </div>
        {photoError && <p className="error" role="alert">{photoError}</p>}
        {!wig && <small className="wig-meta">The first photo becomes the cover.</small>}
      </div>

      <div className="field"><label htmlFor="w-name">Name</label>
        <input id="w-name" value={form.name} onChange={set('name')} /></div>
      <div className="field"><label htmlFor="w-desc">Description</label>
        <textarea id="w-desc" rows="3" value={form.description} onChange={set('description')} /></div>
      <div className="field-row">
        <div className="field"><label htmlFor="w-price">Price (USD)</label>
          <input id="w-price" type="number" inputMode="decimal" step="0.01" min="0" value={form.priceUsd} onChange={set('priceUsd')} /></div>
        <div className="field"><label htmlFor="w-stock">In stock</label>
          <input id="w-stock" type="number" inputMode="numeric" min="0" value={form.stockQuantity} onChange={set('stockQuantity')} /></div>
      </div>
      <div className="field-row">
        <div className="field"><label htmlFor="w-len">Length (inches)</label>
          <input id="w-len" type="number" inputMode="numeric" min="1" value={form.lengthInches} onChange={set('lengthInches')} /></div>
        <div className="field"><label htmlFor="w-den">Density (%)</label>
          <input id="w-den" type="number" inputMode="numeric" min="1" value={form.densityPercent} onChange={set('densityPercent')} /></div>
      </div>
      <div className="field"><label htmlFor="w-color">Colour</label>
        <input id="w-color" value={form.color} onChange={set('color')} /></div>

      <div className="field">
        <label>Hair type</label>
        <div className="seller-chips" role="radiogroup" aria-label="Hair type">
          {[['NATURAL', 'Natural'], ['SYNTHETIC', 'Synthetic']].map(([v, l]) => (
            <button type="button" key={v} role="radio" aria-checked={form.hairType === v}
                    aria-selected={form.hairType === v}
                    onClick={() => setForm({ ...form, hairType: v })}>{l}</button>
          ))}
        </div>
      </div>

      <Button variant="primary" status={status} error={error} onClick={save}>
        {wig ? 'Save changes' : 'Add wig'}
      </Button>
      <Button variant="secondary" locked={status === 'loading'} onClick={() => onDone(null)}>Cancel</Button>
    </form>
  );
}

function WigRow({ wig, onEdit, onChanged }) {
  const { money } = usePrefs();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);   // "Delete for good?" step

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      if (wig.active) await api(`/api/wigs/${wig.id}`, { method: 'DELETE' });
      else await api(`/api/wigs/${wig.id}/show`, { method: 'PUT' });
      onChanged();
    } catch (e) {
      setError(`Error: ${e.message}`);
      setBusy(false);
    }
  }

  async function deleteForGood() {
    setBusy(true);
    setError('');
    try {
      await api(`/api/wigs/${wig.id}/permanent`, { method: 'DELETE' });
      onChanged();
    } catch (e) {
      setError(e.message);          // e.g. "This wig has been ordered before... Hide it instead."
      setAsking(false);
      setBusy(false);
    }
  }

  return (
    <li className="order wig-row" data-hidden={!wig.active}>
      <div className="wig-row-top">
        <div className="wig-thumb">{wig.coverImageUrl && <img src={wig.coverImageUrl} alt="" />}</div>
        <div className="wig-row-body">
          <strong>{wig.name}</strong>
          <span className="wig-meta order-contact">
            {wig.lengthInches}in · {wig.hairType === 'NATURAL' ? 'Natural' : 'Synthetic'} · {wig.stockQuantity} in stock
          </span>
          <span>{money(wig.priceUsd)}</span>
          {!wig.active && <span className="hidden-tag">Hidden from the shop</span>}
        </div>
      </div>
      {asking ? (
        <div className="delete-ask" role="alertdialog" aria-label="Delete this wig for good?">
          <p>Delete “{wig.name}” and its photos for good? This cannot be undone.</p>
          <div className="order-actions">
            <Button variant="secondary" onClick={() => setAsking(false)}>Keep it</Button>
            <Button variant="tertiary" status={busy ? 'loading' : 'idle'} onClick={deleteForGood}>Yes, delete</Button>
          </div>
        </div>
      ) : (
        <div className="order-actions">
          <Button variant="secondary" onClick={() => onEdit(wig)}>Edit</Button>
          <Button variant="tertiary" status={busy ? 'loading' : 'idle'} error={error} onClick={toggle}>
            {wig.active ? 'Hide from shop' : 'Show in shop again'}
          </Button>
          <Button variant="tertiary" onClick={() => { setError(''); setAsking(true); }}>Delete</Button>
        </div>
      )}
    </li>
  );
}

export default function SellerWigs() {
  const [wigs, setWigs] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null);      // null = the list, 'new' = new wig, or a wig being edited

  function load() {
    setFailed(false);
    api('/api/wigs/manage').then(setWigs).catch(() => setFailed(true));
  }
  useEffect(load, []);

  if (editing) {
    return (
      <WigForm key={editing === 'new' ? 'new' : editing.id} wig={editing === 'new' ? null : editing}
               onDone={(saved, opts) => {
                 load();
                 if (opts?.stay) setEditing({ ...saved, images: [] }); else setEditing(null);
               }} />
    );
  }

  return (
    <>
      <Button variant="primary" onClick={() => setEditing('new')}>Add a wig</Button>
      {failed && <p>Error: could not load the wigs. <button className="link-btn" onClick={load}>Try again</button></p>}
      {wigs && wigs.length === 0 && <p>No wigs yet. Add the first one.</p>}
      <ul className="orders">
        {wigs?.map((w) => <WigRow key={`${w.id}-${w.active}`} wig={w} onEdit={setEditing} onChanged={load} />)}
      </ul>
    </>
  );
}
