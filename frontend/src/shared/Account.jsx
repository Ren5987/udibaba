const ROLES = {
  customer: { buy: 'Retailers', sell: null },
  retailer: { buy: 'Wholesalers', sell: 'Customers' },
  wholesaler: { buy: 'Manufacturers', sell: 'Retailers' },
  manufacturer: { buy: null, sell: 'Wholesalers' },
};

const card = 'box-border overflow-hidden rounded-2xl border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]';
const cardTitle = 'm-0 box-border border-b border-solid border-[#eee] px-6 py-4 text-[1.05rem] font-bold';
const line = 'box-border flex flex-col gap-0.5 border-b border-solid border-[#f1effa] px-6 py-3.5 last:border-b-0 sm:flex-row sm:gap-3';
const label = 'm-0 text-sm font-bold opacity-55 sm:w-[200px] sm:flex-none';
const value = 'm-0 min-w-0 flex-1 break-words';

export default function Account({ user }) {
  const initials = user.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const chain = ROLES[user.role] || {};
  const seller = user.role !== 'customer';

  return (
    <div className="flex max-w-[860px] flex-col gap-4">
      <div className={card}>
        <div className="h-24 bg-gradient-to-r from-violet-700 via-violet-500 to-pink-500" />
        <div className="-mt-11 box-border flex flex-wrap items-end gap-[18px] px-6 pb-5">
          <div
            aria-hidden="true"
            className="box-border flex h-22 w-22 flex-none items-center justify-center rounded-full border-4 border-solid border-white bg-violet-100 text-[2rem] font-extrabold leading-none text-violet-700 shadow-[0_4px_12px_#6d28d933]"
          >
            {initials}
          </div>
          <div className="min-w-[200px] flex-1 pt-2 sm:pt-12">
            <h2 className="m-0 mb-0.5 break-words text-2xl font-bold">{user.name}</h2>
            <p className="m-0 break-words opacity-65">{user.email}</p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 sm:pt-12">
            <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[13px] font-bold capitalize text-violet-700">
              {user.role}
            </span>
            {user.isAdmin && (
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[13px] font-bold text-amber-700">
                Admin
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={card}>
        <h3 className={cardTitle}>Account details</h3>
        <dl className="m-0">
          <div className={line}><dt className={label}>Full name</dt><dd className={value}>{user.name}</dd></div>
          <div className={line}><dt className={label}>Email address</dt><dd className={value}>{user.email}</dd></div>
          <div className={line}>
            <dt className={label}>Account type</dt>
            <dd className={`${value} capitalize`}>
              {user.role}
              <small className="mt-0.5 block normal-case opacity-60">
                {seller ? 'Verified seller account' : 'Buyer account'}
              </small>
            </dd>
          </div>
          <div className={line}><dt className={label}>Account ID</dt><dd className={value}>{String(user.id).slice(-8).toUpperCase()}</dd></div>
        </dl>
      </div>

      <div className={card}>
        <h3 className={cardTitle}>How you trade</h3>
        <dl className="m-0">
          {chain.buy && <div className={line}><dt className={label}>You buy from</dt><dd className={value}>{chain.buy}</dd></div>}
          {chain.sell && <div className={line}><dt className={label}>You sell to</dt><dd className={value}>{chain.sell}</dd></div>}
        </dl>
      </div>
    </div>
  );
}