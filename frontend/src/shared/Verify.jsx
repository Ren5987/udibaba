import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import './seller.css';

const STEPS = ['Account', 'Seller type', 'Business info', 'Documents', 'Category proof', 'Submit'];
const FIELDS = ['role', 'businessName', 'registrationNumber', 'pan', 'vat', 'address', 'city', 'phone', 'businessEmail'];
const empty = Object.fromEntries(FIELDS.map((k) => [k, '']));

const TYPES = {
  retailer: { title: 'Retailer', text: 'Sell to customers', primary: 'Shop licence or storefront photo', secondary: 'Recent supplier invoice or stock proof' },
  wholesaler: { title: 'Wholesaler', text: 'Sell to retailers', primary: 'Wholesale trade licence or warehouse proof', secondary: 'Distributor agreement or supplier invoices' },
  manufacturer: { title: 'Manufacturer', text: 'Sell to wholesalers', primary: 'Factory or industry registration', secondary: 'Quality or safety certificate' },
};
const COMMON = [
  ['citizenship', 'Citizenship certificate (business owner)', true],
  ['registration', 'Business registration certificate', true],
  ['pan', 'PAN certificate', true],
  ['bank', 'Bank proof (cancelled cheque or statement)', true],
  ['other', 'Other applicable document', false],
];
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

function FileField({ label, required, file, onPick }) {
  const url = useMemo(() => (file?.type.startsWith('image/') ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  return (
    <label className={`upload ${file ? 'has' : ''}`}>
      <span>{label}{required && <b> *</b>}</span>
      <div className="box">
        {url ? <img src={url} alt="" /> : <div className="icon">{file ? '📄' : '⬆️'}</div>}
        <span className="name">{file ? file.name : 'Click to upload (PDF, JPG or PNG, up to 5 MB)'}</span>
      </div>
      <input type="file" accept={ALLOWED.join(',')} onChange={(e) => onPick(e.target.files[0])} />
    </label>
  );
}

export default function Verify({ refresh }) {
  const me = useMemo(() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } }, []);
  const [v, setV] = useState(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(empty);
  const [files, setFiles] = useState({});
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/verification').then((data) => {
      setV(data);
      if (data.status !== 'none') setForm(Object.fromEntries(FIELDS.map((k) => [k, data[k] ?? ''])));
    }).catch((e) => setError(e.message));
    // Checks every 10 seconds, so approval switches your account to the seller site by itself
    const timer = setInterval(() => {
      refresh();
      api('/verification').then((d) => setV((old) => ({ ...old, status: d.status, note: d.note }))).catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const type = TYPES[form.role];

  const pick = (key) => (file) => {
    if (!file) return;
    if (!ALLOWED.includes(file.type)) return setError('Use a PDF, JPG or PNG file');
    if (file.size > 5 * 1024 * 1024) return setError('Each file must be 5 MB or smaller');
    setError('');
    setFiles((f) => ({ ...f, [key]: file }));
  };

  const check = (s) => {
    if (s === 1 && !form.role) return 'Choose what kind of seller you are';
    if (s === 2) {
      if (['businessName', 'registrationNumber', 'address', 'city', 'phone'].some((k) => !form[k].trim())) return 'Fill in all required fields';
      if (!/^\d{9}$/.test(form.pan.trim())) return 'PAN must be 9 digits';
      if (form.vat.trim() && !/^\d{9}$/.test(form.vat.trim())) return 'VAT number must be 9 digits';
    }
    if (s === 3 && COMMON.some(([k, , req]) => req && !files[k])) return 'Upload all required documents';
    if (s === 4 && !files.categoryPrimary) return 'Upload the required category document';
    if (s === 5 && !agree) return 'Accept the seller agreement to submit';
    return '';
  };

  const next = () => {
    const message = check(step);
    setError(message);
    if (!message) setStep(step + 1);
  };

  const submit = async () => {
    const message = check(5);
    if (message) return setError(message);
    const data = new FormData();
    FIELDS.forEach((k) => data.append(k, form[k].trim()));
    Object.entries(files).forEach(([k, file]) => data.append(k, file));
    data.append('agree', 'true');
    setBusy(true);
    setError('');
    try {
      await api('/verification', 'POST', data);
      setV({ ...form, status: 'pending' });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  if (!v) return <p>{error || 'Loading…'}</p>;

  if (v.status === 'pending') return (
    <div className="apply">
      <div className="apply-card">
        <h2>Application under review</h2>
        <p>We received your documents for <b>{v.businessName}</b> ({v.role}). An admin is checking them. This page updates by itself once you are approved, and your account switches to a seller account.</p>
      </div>
    </div>
  );

  const field = (label, name, props = {}) => (
    <label>{label}{props.required && <b style={{ color: '#d92d20' }}> *</b>}
      <input type="text" value={form[name]} onChange={set(name)} {...props} />
    </label>
  );

  return (
    <div className="apply">
      <h1>Become a seller</h1>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'now' : i < step ? 'done' : ''}><span>{i < step ? '✓' : i + 1}</span>{s}</li>
        ))}
      </ol>

      <div className="apply-card">
        {v.status === 'rejected' && (
          <p className="error">Your last application was rejected{v.note ? `: ${v.note}` : '.'} Please correct it and submit again.</p>
        )}

        {step === 0 && (<>
          <h2>1. Your account</h2>
          <p>You are signed in as <b>{me?.name}</b> ({me?.email}). Your seller application will be linked to this account, and you will keep using it as a customer until you are approved.</p>
        </>)}

        {step === 1 && (<>
          <h2>2. What kind of seller are you?</h2>
          <div className="types">
            {Object.entries(TYPES).map(([key, t]) => (
              <button type="button" key={key} className={form.role === key ? 'on' : ''}
                onClick={() => setForm((f) => ({ ...f, role: key }))}>
                {t.title}<span>{t.text}</span>
              </button>
            ))}
          </div>
        </>)}

        {step === 2 && (<>
          <h2>3. Business information</h2>
          {field('Business name', 'businessName', { required: true })}
          <div className="grid2">
            {field('Registration number', 'registrationNumber', { required: true })}
            {field('PAN number (9 digits)', 'pan', { required: true, inputMode: 'numeric', maxLength: 9 })}
          </div>
          {field('VAT number (only if registered)', 'vat', { inputMode: 'numeric', maxLength: 9 })}
          {field('Business address', 'address', { required: true })}
          <div className="grid2">
            {field('City', 'city', { required: true })}
            <label>Business phone <b style={{ color: '#d92d20' }}>*</b>
              <input type="tel" value={form.phone} onChange={set('phone')} />
            </label>
          </div>
          <label>Business email
            <input type="email" value={form.businessEmail} onChange={set('businessEmail')} />
          </label>
        </>)}

        {step === 3 && (<>
          <h2>4. Upload common documents</h2>
          {COMMON.map(([key, label, req]) => (
            <FileField key={key} label={label} required={req} file={files[key]} onPick={pick(key)} />
          ))}
        </>)}

        {step === 4 && type && (<>
          <h2>5. {type.title} documents</h2>
          <FileField label={type.primary} required file={files.categoryPrimary} onPick={pick('categoryPrimary')} />
          <FileField label={`${type.secondary} (optional)`} file={files.categorySecondary} onPick={pick('categorySecondary')} />
        </>)}

        {step === 5 && type && (<>
          <h2>6. Review and submit</h2>
          <dl className="review">
            <dt>Seller type</dt><dd>{type.title}</dd>
            <dt>Business name</dt><dd>{form.businessName}</dd>
            <dt>Registration no.</dt><dd>{form.registrationNumber}</dd>
            <dt>PAN</dt><dd>{form.pan}</dd>
            <dt>VAT</dt><dd>{form.vat || 'Not registered'}</dd>
            <dt>Address</dt><dd>{form.address}, {form.city}</dd>
            <dt>Contact</dt><dd>{form.phone}{form.businessEmail && `, ${form.businessEmail}`}</dd>
            <dt>Documents</dt><dd>{Object.keys(files).length} uploaded</dd>
          </dl>
          <div className="terms">
            <p><b>Seller agreement</b></p>
            <p>1. The information and documents I submit are true, complete and belong to my business.</p>
            <p>2. I will only list products I am legally allowed to sell. Counterfeit, stolen or prohibited goods are not allowed.</p>
            <p>3. I will describe products and prices honestly, keep stock up to date and ship paid orders on time.</p>
            <p>4. I will follow Udibaba's platform policies and the laws that apply to my business, including tax rules.</p>
            <p>5. Udibaba may reject my application, or suspend or remove my seller account or listings if these terms are broken.</p>
          </div>
          <label className="agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            I have read and accept the seller agreement, platform policies and terms.
          </label>
        </>)}

        {error && <p className="error" role="alert">{error}</p>}

        <div className="nav">
          {step > 0 ? <button type="button" onClick={() => { setError(''); setStep(step - 1); }}>Back</button> : <span />}
          {step < 5
            ? <button type="button" className="go" onClick={next}>Continue</button>
            : <button type="button" className="go" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit application'}</button>}
        </div>
      </div>
    </div>
  );
}