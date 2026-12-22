import { useState } from 'react';
import ChangePassword from './ChangePassword';
import DeleteAccount from './DeleteAccount';

const ROLES = {
  customer: { buy: 'Retailers', sell: null },
  retailer: { buy: 'Wholesalers', sell: 'Customers' },
  wholesaler: { buy: 'Manufacturers', sell: 'Retailers' },
  manufacturer: { buy: null, sell: 'Wholesalers' },
};

const MENU = [
  ['details', '👤', 'Account details'],
  ['trade', '🔁', 'How you trade'],
  ['password', '🔒', 'Change password'],
  ['delete', '⚠️', 'Delete account'],
];

const card = 'box-border overflow-hidden rounded-2xl border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]';
const cardTitle = 'm-0 border-0 border-b border-solid border-[#f1effa] px-6 py-4 text-lg font-bold text-[#1e1b4b]';
const line = 'box-border flex flex-col gap-1 border-0 border-b border-solid border-[#f1effa] px-6 py-4 last:border-b-0 sm:flex-row sm:gap-4';
const label = 'm-0 text-sm font-semibold text-slate-500 sm:w-48 sm:flex-none';
const value = 'm-0 min-w-0 flex-1 break-words font-medium text-[#102a43]';
const badge = 'rounded-full px-3 py-1.5 text-xs font-bold';

export default function Account({ user }) {
  const [tab, setTab] = useState('details');
  const initials = user.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const chain = ROLES[user.role] || {};
  const seller = user.role !== 'customer';

  const rows = tab === 'trade'
    ? [['You buy from', chain.buy], ['You sell to', chain.sell]]
    : [
      ['Full name', user.name],
      ['Email address', user.email],
      ['Account type', <span className="capitalize">{user.role}</span>],
      ['Verification', seller && '✓ Approved by the Udibaba admin'],
      ['Account ID', String(user.id).slice(-8).toUpperCase()],
    ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className={card}>
        <div className="h-28 bg-gradient-to-r from-violet-700 via-violet-500 to-pink-500" />
        <div className="flex flex-wrap items-center gap-4 px-6 py-5">
          <div aria-hidden="true" className="-mt-16 flex size-24 flex-none items-center justify-center rounded-full border-4 border-solid border-white bg-violet-100 text-3xl font-extrabold text-violet-700 shadow-lg">
            {initials}
          </div>
          <div className="min-w-[200px] flex-1">
            <h2 className="m-0 break-words text-2xl font-bold text-[#102a43]">{user.name}</h2>
            <p className="m-0 break-words text-sm text-slate-500">{user.email}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`${badge} bg-violet-50 capitalize text-violet-700`}>{user.role}</span>
            {seller && <span className={`${badge} bg-green-100 text-green-700`}>✓ Verified</span>}
            {user.isAdmin && <span className={`${badge} bg-amber-100 text-amber-700`}>Admin</span>}
          </div>
        </div>
      </div>

      <div className="[display:grid] grid-cols-1 items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav className={`${card} flex flex-col gap-1 p-3`}>
          {MENU.map(([id, icon, text]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 px-4 py-3 text-left text-sm font-semibold transition-colors ${tab === id
                ? (id === 'delete' ? 'bg-red-600 text-white' : 'bg-violet-700 text-white')
                : `bg-transparent ${id === 'delete' ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-violet-50'}`}`}
            >
              <span>{icon}</span>{text}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {(tab === 'details' || tab === 'trade') && (
            <div className={card}>
              <h3 className={cardTitle}>{tab === 'trade' ? 'How you trade' : 'Account details'}</h3>
              <dl className="m-0">
                {rows.filter(([, text]) => text).map(([name, text]) => (
                  <div key={name} className={line}>
                    <dt className={label}>{name}</dt>
                    <dd className={value}>{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {tab === 'password' && <ChangePassword />}
          {tab === 'delete' && <DeleteAccount />}
        </div>
      </div>
    </div>
  );
}