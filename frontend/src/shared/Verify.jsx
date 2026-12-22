import { Fragment, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { toast } from './ui';

const STEPS = ['Account', 'Seller type', 'Business info', 'Documents', 'Category proof', 'Submit'];
const FIELDS = ['role', 'businessName', 'registrationNumber', 'pan', 'vat', 'address', 'city', 'phone', 'businessEmail'];
const empty = Object.fromEntries(FIELDS.map((k) => [k, '']));
const fromServer = (d) => Object.fromEntries(FIELDS.map((k) => [k, d[k] ?? '']));
const DAY = 24 * 60 * 60 * 1000;
const two = (n) => String(n).padStart(2, '0');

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

// Shared Tailwind styles
const card = 'box-border flex flex-col gap-4 rounded-lg border border-solid border-[#cbd5df] bg-white p-6';
const heading = 'm-0 text-xl font-bold';
const labelCls = 'flex flex-col gap-1 text-sm font-bold';
const inputCls = 'box-border w-full rounded border border-solid border-[#8d9096] bg-white px-3 py-2.5 text-base font-normal text-[#102a43] outline-none focus:border-[#e85d04]';
const goBtn = 'h-11 cursor-pointer rounded-full border-0 bg-[#e85d04] px-7 text-base font-bold text-white hover:bg-[#cf5203] disabled:cursor-default disabled:opacity-50';
const ghostBtn = 'h-11 cursor-pointer rounded-full border border-solid border-[#cbd5df] bg-white px-6 text-base font-semibold text-[#102a43] hover:bg-slate-50';
const twoCols = '[display:grid] grid-cols-1 gap-4 sm:grid-cols-2';

// Milliseconds left until `until`, counted with the server's clock
function useTimeLeft(until, offset) {
  const end = new Date(until).getTime();
  const [left, setLeft] = useState(() => end - (Date.now() + offset));
  useEffect(() => {
    const tick = () => setLeft(end - (Date.now() + offset));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [end, offset]);
  return Math.max(0, left);
}

function Clock({ left }) {
  const s = Math.floor(left / 1000);
  const parts = [['Hours', Math.floor(s / 3600)], ['Minutes', Math.floor((s % 3600) / 60)], ['Seconds', s % 60]];
  const low = left < 3600000; // last hour turns red
  return (
    <div className="flex items-center justify-center gap-2.5" role="timer">
      {parts.map(([label, n], i) => (
        <Fragment key={label}>
          {i > 0 && <b className="text-3xl text-[#e85d04]">:</b>}
          <div className={`flex min-w-[72px] flex-col items-center rounded-[10px] px-2.5 py-3.5 text-white sm:min-w-[88px] ${low ? 'bg-[#b42318]' : 'bg-[#102a43]'}`}>
            <strong className="text-3xl leading-none tabular-nums tracking-wide sm:text-4xl">{two(n)}</strong>
            <span className="mt-1.5 text-[11px] uppercase tracking-widest opacity-70">{label}</span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}

// Shown while the application is waiting for the admin
function EditWindow({ until, offset, onEdit }) {
  const left = useTimeLeft(until, offset);
  if (left <= 0) {
    return (
      <div className="flex flex-col gap-3.5 rounded-xl border border-solid border-[#cbd5df] bg-[#f7f9fb] p-5">
        <h3 className="m-0 text-lg font-bold">🔒 Editing is closed</h3>
        <p className="m-0 text-sm opacity-85">
          The 24-hour edit window has ended, so this application can no longer be changed. Please wait for the admin's decision.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3.5 rounded-xl border border-solid border-orange-200 bg-gradient-to-b from-orange-50 to-white p-5">
      <h3 className="m-0 text-lg font-bold">⏱ You can still edit your application</h3>
      <p className="m-0 text-sm opacity-85">
        Change anything and submit again as many times as you like until the timer reaches zero. After that your application is locked for review.
      </p>
      <Clock left={left} />
      <div className="h-2 overflow-hidden rounded-full bg-orange-100">
        <i className="block h-full rounded-full bg-[#e85d04] transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (left / DAY) * 100)}%` }} />
      </div>
      <p className="m-0 text-sm opacity-85">Editing closes on <b>{new Date(until).toLocaleString()}</b></p>
      <button type="button" className={`${goBtn} self-center`} onClick={onEdit}>Edit application</button>
    </div>
  );
}

// Small strip on top of the form while editing
function EditBar({ until, offset, onExpire, onCancel }) {
  const left = useTimeLeft(until, offset);
  useEffect(() => { if (left <= 0) onExpire(); }, [left <= 0]);
  const s = Math.floor(left / 1000);
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-solid border-orange-200 bg-orange-50 px-3.5 py-2.5 text-sm">
      <span>✏️ You are editing your submitted application.</span>
      <span>
        Editing closes in{' '}
        <strong className="tabular-nums text-[#e85d04]">{two(Math.floor(s / 3600))}:{two(Math.floor((s % 3600) / 60))}:{two(s % 60)}</strong>
        {' · '}
        <button type="button" onClick={onCancel} className="cursor-pointer border-0 bg-transparent p-0 text-sm text-[#102a43] underline">Cancel editing</button>
      </span>
    </div>
  );
}

function Details({ rows }) {
  return (
    <dl className="m-0 [display:grid] grid-cols-1 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[170px_1fr]">
      {rows.filter(Boolean).map(([key, value]) => (
        <Fragment key={key}>
          <dt className="opacity-60">{key}</dt>
          <dd className="m-0 break-words">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function FileField({ label, required, file, current, onPick }) {
  const url = useMemo(() => (file?.type.startsWith('image/') ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  const text = file ? file.name : current ? `Current file: ${current}. Click to replace it.` : 'Click to upload (PDF, JPG or PNG, up to 5 MB)';
  const filled = file || current;
  return (
    <label className="flex cursor-pointer flex-col gap-1 text-sm font-bold">
      <span>{label}{required && <b className="text-[#d92d20]"> *</b>}</span>
      <div className={`flex items-center gap-3.5 rounded-lg border-2 border-dashed bg-[#fafbfc] p-3.5 font-normal hover:border-[#e85d04] ${filled ? 'border-[#e85d04]' : 'border-[#8d9096]'}`}>
        {url
          ? <img src={url} alt="" className="size-16 rounded-md object-cover" />
          : <div className="flex size-16 flex-none items-center justify-center rounded-md bg-[#eef2f5] text-3xl">{filled ? '📄' : '⬆️'}</div>}
        <span className="min-w-0 break-words">{text}</span>
      </div>
      <input type="file" accept={ALLOWED.join(',')} className="hidden" onChange={(e) => onPick(e.target.files[0])} />
    </label>
  );
}

function MyDocuments({ documents = [], role }) {
  const labels = {
    ...Object.fromEntries(COMMON.map(([key, label]) => [key, label])),
    categoryPrimary: TYPES[role]?.primary,
    categorySecondary: TYPES[role]?.secondary,
  };

  const view = async (d) => {
    const tab = window.open('', '_blank');
    try {
      const res = await fetch(`http://localhost:5000/api/verification/documents/${d.key}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error('Could not open this document');
      const name = (d.originalName || '').toLowerCase();
      const type = name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.png') ? 'image/png' : 'image/jpeg';
      tab.location = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type }));
    } catch (e) {
      tab?.close();
      toast(e.message, 'error');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <h3 className="m-0 text-base font-bold">Your submitted documents</h3>
      {documents.map((d) => (
        <div key={d.key} className="flex items-center justify-between gap-3 rounded-lg border border-solid border-[#cbd5df] bg-[#fafbfc] px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-sm font-bold">📄 {labels[d.key] || d.key}</div>
            <div className="break-words text-xs opacity-60">{d.originalName}</div>
          </div>
          <button type="button" onClick={() => view(d)} className="flex-none cursor-pointer rounded-full border border-solid border-[#e85d04] bg-white px-4 py-1.5 text-sm font-bold text-[#e85d04]">
            View
          </button>
        </div>
      ))}
    </div>
  );
}

export default function Verify({ refresh }) {
  const me = useMemo(() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } }, []);
  const [v, setV] = useState(null);
  const [offset, setOffset] = useState(0); // server clock minus this device's clock
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(empty);
  const [files, setFiles] = useState({});
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const sync = (data) => {
    setV(data);
    if (data.serverNow) setOffset(data.serverNow - Date.now());
  };

  useEffect(() => {
    api('/verification').then((data) => {
      sync(data);
      if (data.status !== 'none') setForm(fromServer(data));
    }).catch((e) => setError(e.message));
    // Checks every 10 seconds, so approval switches your account to the seller site by itself
    const timer = setInterval(() => {
      refresh();
      api('/verification')
        .then((d) => setV((old) => ({ ...old, status: d.status, note: d.note, editUntil: d.editUntil })))
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // documents the server already has for this application
  const existing = useMemo(
    () => Object.fromEntries((v?.documents || []).map((d) => [d.key, d.originalName || 'uploaded file'])),
    [v]
  );

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const type = TYPES[form.role];
  const pending = v?.status === 'pending';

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
    if (s === 3 && COMMON.some(([k, , req]) => req && !files[k] && !existing[k])) return 'Upload all required documents';
    if (s === 4 && !files.categoryPrimary && !existing.categoryPrimary) return 'Upload the required category document';
    if (s === 5 && !agree) return 'Accept the seller agreement to submit';
    return '';
  };

  const go = (to) => { setError(''); setStep(to); };
  const next = () => {
    const message = check(step);
    setError(message);
    if (!message) setStep(step + 1);
  };

  const cancelEdit = () => {
    setForm(fromServer(v));
    setFiles({});
    setAgree(false);
    go(0);
    setEditing(false);
  };

  const submit = async () => {
    for (const s of [1, 2, 3, 4, 5]) {
      const message = check(s);
      if (message) { setStep(s); return setError(message); }
    }
    const data = new FormData();
    FIELDS.forEach((k) => data.append(k, form[k].trim()));
    Object.entries(files).forEach(([k, file]) => data.append(k, file));
    data.append('agree', 'true');
    setBusy(true);
    setError('');
    try {
      await api('/verification', 'POST', data);
      sync(await api('/verification'));
      toast('Application submitted. We will review it shortly.');
      setFiles({});
      setAgree(false);
      setStep(0);
      setEditing(false);
    } catch (e) {
      setError(e.message);
      api('/verification').then(sync).catch(() => {});
    }
    setBusy(false);
  };

  if (!v) return <p>{error || 'Loading…'}</p>;

  // Waiting for the admin: view only
  if (pending) {
    return (
      <div className="mx-auto max-w-[820px]">
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={heading}>Application under review</h2>
            <span className="rounded-full bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-700">⏳ Pending</span>
          </div>
          <p className="m-0">
            We received your documents for <b>{v.businessName}</b> ({v.role}). An admin is checking them. This page updates by itself once you are approved, and your account switches to a seller account.
          </p>

          <Details rows={[
            ['Seller type', <span className="capitalize">{v.role}</span>],
            ['Business name', v.businessName],
            ['Registration no.', v.registrationNumber],
            ['PAN / VAT', `${v.pan} / ${v.vat || 'none'}`],
            ['Address', `${v.address}, ${v.city}`],
            ['Contact', `${v.phone}${v.businessEmail ? `, ${v.businessEmail}` : ''}`],
            ['Documents', `${v.documents?.length || 0} uploaded`],
          ]} />
          <MyDocuments documents={v.documents} role={v.role} />
        </div>
      </div>
    );
  }

  const field = (label, name, props = {}) => (
    <label className={labelCls}>
      <span>{label}{props.required && <b className="text-[#d92d20]"> *</b>}</span>
      <input type="text" value={form[name]} onChange={set(name)} className={inputCls} {...props} />
    </label>
  );
  const docCount = new Set([...Object.keys(existing), ...Object.keys(files)]).size;

  return (
    <div className="mx-auto max-w-[820px]">
      <h1 className="m-0 mb-4 text-3xl font-bold">{pending ? 'Edit your application' : 'Become a seller'}</h1>

      {pending && (
        <EditBar
          until={v.editUntil}
          offset={offset}
          onCancel={cancelEdit}
          onExpire={() => { setEditing(false); toast('The 24-hour edit window has ended.', 'info'); }}
        />
      )}

      <ol className="m-0 mb-5 flex list-none flex-wrap gap-2 p-0">
        {STEPS.map((s, i) => {
          const now = i === step;
          const done = i < step;
          const canJump = done || pending; // while editing you can jump to any section
          return (
            <li
              key={s}
              onClick={() => canJump && go(i)}
              className={`flex items-center gap-2 rounded-full border border-solid bg-white px-3 py-2 text-sm ${now ? 'border-[#e85d04] font-bold' : 'border-[#cbd5df]'} ${now || done ? 'opacity-100' : 'opacity-60'} ${canJump ? 'cursor-pointer hover:border-[#e85d04] hover:opacity-100' : ''}`}
            >
              <span className={`inline-grid size-[22px] flex-none place-items-center rounded-full text-xs font-bold ${now ? 'bg-[#e85d04] text-white' : done ? 'bg-green-600 text-white' : 'bg-[#cbd5df]'}`}>
                {done ? '✓' : i + 1}
              </span>
              {s}
            </li>
          );
        })}
      </ol>

      <div className={card}>
        {v.status === 'rejected' && (
          <div role="alert" className="flex gap-3 rounded-xl border border-solid border-red-200 bg-red-50 p-4">
            <span className="flex size-10 flex-none items-center justify-center rounded-full bg-red-100 text-xl">❌</span>
            <div className="min-w-0 flex-1">
              <h3 className="m-0 text-base font-bold text-red-800">Your application was rejected</h3>
              {v.note && (
                <p className="m-0 mt-2 break-words rounded-lg border border-solid border-red-100 bg-white px-3 py-2 text-sm text-[#102a43]">
                  <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">Reason from admin</span>
                  {v.note}
                </p>
              )}
              <p className="m-0 mt-2 text-sm text-red-700">Please correct it and submit again.</p>
            </div>
          </div>
        )}

        {step === 0 && (<>
          <h2 className={heading}>1. Your account</h2>
          <div className="flex items-center gap-4 rounded-xl border border-solid border-slate-200 bg-slate-50 p-4">
            <span className="flex size-12 flex-none items-center justify-center rounded-full bg-orange-100 text-lg font-extrabold uppercase text-[#e85d04]">
              {me?.name?.[0] || '?'}
            </span>
            <div className="min-w-0">
              <strong className="block break-words text-base">{me?.name}</strong>
              <span className="block break-all text-sm text-slate-500">{me?.email}</span>
            </div>
          </div>
          <p className="m-0 text-sm leading-relaxed text-slate-600">
            Your seller application will be linked to this account. You can keep using it as a customer until you are approved.
          </p>
          {pending && <p className="m-0 text-sm text-slate-600">Your earlier answers and documents are already filled in.</p>}
        </>)}

        {step === 1 && (<>
          <h2 className={heading}>2. What kind of seller are you?</h2>
          <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
            {Object.entries(TYPES).map(([key, t]) => (
              <button
                type="button"
                key={key}
                onClick={() => setForm((f) => ({ ...f, role: key }))}
                className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 border-solid p-[18px] text-left text-base font-bold text-[#102a43] ${form.role === key ? 'border-[#e85d04] bg-[#fff7f0]' : 'border-[#cbd5df] bg-white hover:border-[#e85d04]'}`}
              >
                {t.title}
                <span className="text-sm font-normal opacity-70">{t.text}</span>
              </button>
            ))}
          </div>
        </>)}

        {step === 2 && (<>
          <h2 className={heading}>3. Business information</h2>
          {field('Business name', 'businessName', { required: true })}
          <div className={twoCols}>
            {field('Registration number', 'registrationNumber', { required: true })}
            {field('PAN number (9 digits)', 'pan', { required: true, inputMode: 'numeric', maxLength: 9 })}
          </div>
          {field('VAT number (only if registered)', 'vat', { inputMode: 'numeric', maxLength: 9 })}
          {field('Business address', 'address', { required: true })}
          <div className={twoCols}>
            {field('City', 'city', { required: true })}
            <label className={labelCls}>
              <span>Business phone <b className="text-[#d92d20]">*</b></span>
              <input type="tel" value={form.phone} onChange={set('phone')} className={inputCls} />
            </label>
          </div>
          <label className={labelCls}>
            <span>Business email</span>
            <input type="email" value={form.businessEmail} onChange={set('businessEmail')} className={inputCls} />
          </label>
        </>)}

        {step === 3 && (<>
          <h2 className={heading}>4. Upload common documents</h2>
          {COMMON.map(([key, label, req]) => (
            <FileField key={key} label={label} required={req} file={files[key]} current={existing[key]} onPick={pick(key)} />
          ))}
        </>)}

        {step === 4 && type && (<>
          <h2 className={heading}>5. {type.title} documents</h2>
          <FileField label={type.primary} required file={files.categoryPrimary} current={existing.categoryPrimary} onPick={pick('categoryPrimary')} />
          <FileField label={`${type.secondary} (optional)`} file={files.categorySecondary} current={existing.categorySecondary} onPick={pick('categorySecondary')} />
        </>)}

        {step === 5 && type && (<>
          <h2 className={heading}>6. Review and submit</h2>
          <Details rows={[
            ['Seller type', type.title],
            ['Business name', form.businessName],
            ['Registration no.', form.registrationNumber],
            ['PAN', form.pan],
            ['VAT', form.vat || 'Not registered'],
            ['Address', `${form.address}, ${form.city}`],
            ['Contact', `${form.phone}${form.businessEmail ? `, ${form.businessEmail}` : ''}`],
            ['Documents', `${docCount} uploaded`],
          ]} />

          <div className="max-h-[180px] overflow-y-auto rounded-lg border border-solid border-[#cbd5df] bg-[#f7f9fb] px-3.5 py-3 text-sm font-normal">
            <p className="m-0 mb-2"><b>Seller agreement</b></p>
            <p className="m-0 mb-2">1. The information and documents I submit are true, complete and belong to my business.</p>
            <p className="m-0 mb-2">2. I will only list products I am legally allowed to sell. Counterfeit, stolen or prohibited goods are not allowed.</p>
            <p className="m-0 mb-2">3. I will describe products and prices honestly, keep stock up to date and ship paid orders on time.</p>
            <p className="m-0 mb-2">4. I will follow Udibaba's platform policies and the laws that apply to my business, including tax rules.</p>
            <p className="m-0">5. Udibaba may reject my application, or suspend or remove my seller account or listings if these terms are broken.</p>
          </div>

          {/* Checkbox on the left, text on the right, in one bordered row */}
          <label className={`flex cursor-pointer flex-row items-center gap-3 rounded-lg border border-solid px-4 py-3.5 text-base font-normal leading-snug hover:border-[#e85d04] ${agree ? 'border-[#e85d04] bg-[#fff7f0]' : 'border-[#cbd5df] bg-[#fafbfc]'}`}>
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="m-0 size-5 flex-none cursor-pointer p-0 accent-[#e85d04]"
            />
            <span className="min-w-0 flex-1">I have read and accept the seller agreement, platform policies and terms.</span>
          </label>
        </>)}

        {error && <p className="m-0 text-[#b42318]" role="alert">{error}</p>}

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? <button type="button" className={ghostBtn} onClick={() => go(step - 1)}>Back</button> : <span />}
          {step < 5
            ? <button type="button" className={goBtn} onClick={next}>Continue</button>
            : <button type="button" className={goBtn} disabled={busy} onClick={submit}>
                {busy ? 'Submitting…' : pending ? 'Submit changes' : 'Submit application'}
              </button>}
        </div>
      </div>
    </div>
  );
}