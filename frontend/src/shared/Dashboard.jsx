import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { api, money } from './api';
import { useCategories, addCategory, refreshCategories } from './categories';
import { toast, confirmBox } from './ui';
import Inquiries from './Inquiries';
import Purchases from './Purchases';
import Account from './Account';

const card = 'box-border rounded-[14px] border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]';
const rowBox = 'mb-2 box-border flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-solid border-[#e3e0f5] px-3.5 py-3';
const linkBtn = 'cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-violet-700 underline';
const navBtn = 'flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 px-3 py-[11px] text-left text-base transition-colors max-[800px]:w-auto';
const heading = 'm-0 mb-4 text-[2rem] font-bold text-violet-700';
const field = 'box-border w-full rounded-md border border-solid border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-[#102a43]';

const buildMenu = (role) => [
  ['Dashboard', '📊'],
  ['Products', '📦'],
  ['Categories', '🗂️'],
  ['Orders', '🧾'],
  ...(role !== 'manufacturer' ? [['Purchases', '🛒']] : []),
  ['Messages', '💬'],
  ...(role === 'retailer' ? [['RFQs', '📝']] : []),
  ['Account', '👤'],
];

export default function Dashboard({ user, logout, productsPage, ordersPage }) {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [count, setCount] = useState({ message: 0, rfq: 0 });
  const [error, setError] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const known = useCategories();
  const [mine, setMine] = useState([]);

  const seller = user.role !== 'customer';
  const menu = buildMenu(user.role);
  const names = menu.map(([name]) => name);
  const tab = names.includes(params.get('tab')) ? params.get('tab') : 'Dashboard';
  const setTab = (t) => setParams(t === 'Dashboard' ? {} : { tab: t });

  useEffect(() => {
    if (user.role === 'customer' || tab !== 'Categories') return;
    api('/my-categories').then(setMine).catch((e) => setError(e.message));
  }, [tab, known]);
  // Refresh numbers whenever the overview or categories tab is opened
  useEffect(() => {
    if (!seller || !['Dashboard', 'Categories'].includes(tab)) return;
    api('/orders').then(setOrders).catch((e) => setError(e.message));
    api('/my-products').then(setProducts).catch((e) => setError(e.message));
  }, [tab]);

  // Unread badges for the sidebar
  useEffect(() => {
    if (!seller) return;
    const check = () => api('/notifications').then(setCount).catch(() => {});
    check();
    const timer = setInterval(check, 3000);
    window.addEventListener('messages-read', check);
    return () => { clearInterval(timer); window.removeEventListener('messages-read', check); };
  }, []);

  if (!seller) return <Navigate to="/" />; // sellers only

  const submitCategory = async (e) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    try {
      const added = await addCategory(name);
      setNewCategory('');
      toast(`Category "${added}" added`);
    } catch (err) { toast(err.message, 'error'); }
  };

    const removeCategory = async (name) => {
    const ok = await confirmBox({
      title: 'Delete this category?',
      message: `"${name}" will be removed from the category list.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/categories/${encodeURIComponent(name)}`, 'DELETE');
      await refreshCategories();
      toast('Category deleted');
    } catch (err) { toast(err.message, 'error'); }
  };

  const byCategory = products.reduce((all, p) => ({ ...all, [p.category]: (all[p.category] || 0) + 1 }), {});
  const allCategories = [...known, ...Object.keys(byCategory).filter((c) => !known.includes(c))];
  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const toShip = orders.filter((o) => o.items.some((i) => !i.shipped)).length;
  const lowStock = products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock).slice(0, 5);
  const badges = { Messages: count.message, RFQs: count.rfq };

  const stats = [
    ['📦', 'Products', products.length],
    ['🗂️', 'Categories', Object.keys(byCategory).length],
    ['🧾', 'Orders', orders.length],
    ['🚚', 'To ship', toShip],
    ['💰', 'Revenue', money(revenue)],
  ];
  const actions = menu.filter(([name]) => !['Dashboard', 'Categories', 'Account'].includes(name));
  const showTitle = ['Dashboard', 'Categories', 'Account'].includes(tab);

  return (
    <div className="relative left-1/2 flex min-h-[70vh] w-[min(1280px,calc(100vw-32px))] -translate-x-1/2 items-start gap-5 max-[800px]:flex-col">
      {/* Sidebar */}
      <aside className="sticky top-4 box-border flex min-h-[70vh] w-60 flex-none flex-col gap-1 rounded-2xl bg-[#1e1b4b] p-4 text-white shadow-[0_8px_24px_#1e1b4b33] max-[800px]:static max-[800px]:min-h-0 max-[800px]:w-full">
        <div className="mb-2 flex flex-col border-0 border-b border-solid border-white/15 px-2 pb-3.5 pt-1">
          <strong className="text-[1.05rem] capitalize text-violet-300">{user.role} panel</strong>
          <span className="break-words text-[13px] opacity-70">{user.name}</span>
        </div>

        <nav className="flex flex-col gap-1 max-[800px]:flex-row max-[800px]:flex-wrap">
          {menu.map(([name, icon]) => (
            <button
              key={name}
              onClick={() => setTab(name)}
              className={`${navBtn} ${tab === name
                ? 'bg-gradient-to-r from-violet-600 to-violet-700 font-bold text-white'
                : 'bg-transparent font-normal text-[#e0e7ff] hover:bg-white/10'}`}
            >
              <span className="w-[22px] text-center">{icon}</span>
              <span className="flex-1">{name}</span>
              {badges[name] > 0 && (
                <span className="min-w-5 rounded-full bg-red-500 px-1.5 py-px text-center text-xs font-bold text-white">{badges[name]}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex-1 max-[800px]:hidden" />
        <button
          onClick={logout}
          className="mt-3 flex w-full cursor-pointer items-center justify-center rounded-[10px] border-0 bg-gradient-to-r from-red-500 to-pink-500 px-3 py-[11px] text-base font-bold text-white"
        >
          Logout
        </button>
      </aside>

      {/* Main area */}
      <div className="min-w-0 flex-1">
        {showTitle && <h2 className={heading}>{tab === 'Account' ? 'My account' : tab}</h2>}
        {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}

        {tab === 'Dashboard' && (<>
          <div className="mb-4 rounded-2xl bg-gradient-to-r from-violet-700 to-violet-500 p-6 text-white shadow-[0_8px_24px_#6d28d933]">
            <h3 className="m-0 mb-1.5 text-2xl font-bold">Welcome back, {user.name}</h3>
            <p className="m-0 opacity-85">Manage your products, orders and messages in one place.</p>
          </div>

          <div className="mb-2 [display:grid] grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
            {stats.map(([icon, label, value]) => (
              <div key={label} className={`${card} flex items-center gap-3.5 p-4`}>
                <div className="flex size-[46px] flex-none items-center justify-center rounded-xl bg-violet-50 text-[1.4rem]">{icon}</div>
                <div>
                  <span className="block text-xs font-bold uppercase opacity-55">{label}</span>
                  <strong className="block text-2xl">{value}</strong>
                </div>
              </div>
            ))}
          </div>

          <h3 className="m-0 mb-2.5 mt-5 text-lg font-bold">Quick actions</h3>
          <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            {actions.map(([name, icon]) => (
              <button
                key={name}
                onClick={() => setTab(name)}
                className={`${card} flex cursor-pointer flex-col items-center gap-1.5 p-[18px] font-semibold text-[#102a43] transition hover:-translate-y-0.5 hover:border-violet-700`}
              >
                <span className="text-[1.6rem]">{icon}</span>
                {name === 'Products' ? 'Add product' : name}
              </button>
            ))}
          </div>

          <div className="mt-5 [display:grid] grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-4">
            <div className={`${card} p-4`}>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="m-0 text-lg font-bold">Recent orders</h3>
                {orders.length > 0 && <button className={linkBtn} onClick={() => setTab('Orders')}>View all</button>}
              </div>
              {!orders.length && <p className="m-0 opacity-60">No orders yet.</p>}
              {orders.slice(0, 5).map((o) => (
                <div key={o._id} className={`${rowBox} bg-[#faf9ff]`}>
                  <span className="min-w-0 break-words">{o.customer?.name}: {o.items.map((i) => `${i.qty} × ${i.title}`).join(', ')}</span>
                  <span>{money(o.total)} · {new Date(o.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>

            <div className={`${card} p-4`}>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="m-0 text-lg font-bold">Low stock</h3>
                {products.length > 0 && <button className={linkBtn} onClick={() => setTab('Products')}>Manage</button>}
              </div>
              {!lowStock.length && <p className="m-0 opacity-60">All products are well stocked.</p>}
              {lowStock.map((p) => (
                <div key={p._id} className={`${rowBox} bg-[#faf9ff]`}>
                  <span>{p.title}</span>
                  <span className={`font-bold ${p.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stock} left</span>
                </div>
              ))}
            </div>
          </div>
        </>)}

        {tab === 'Products' && productsPage}

        {tab === 'Categories' && (<>
          <form onSubmit={submitCategory} className={`${card} mb-4 flex flex-wrap items-end gap-3 p-4`}>
            <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-sm font-semibold">Add a new category
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                maxLength={30}
                placeholder="For example: Sports and Outdoors"
                className={field}
              />
            </label>
            <button
              disabled={!newCategory.trim()}
              className="cursor-pointer rounded-md border-0 bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add category
            </button>
          </form>

          <p className="m-0 mb-3 text-sm opacity-60">
            All categories are shared across the marketplace. The bars show how many of your own products use each one.
          </p>
                      <div className="[display:grid] grid-cols-2 items-start gap-5 max-[800px]:grid-cols-1">
            {[
              ['Your categories', allCategories.filter((c) => mine.includes(c))],
              ['Other categories', allCategories.filter((c) => !mine.includes(c))],
            ].map(([title, list]) => (
              <section key={title} className={`${card} min-w-0 p-4`}>
                <div className="mb-3 flex items-center justify-between border-0 border-b border-solid border-violet-100 pb-3">
                  <h3 className="m-0 text-lg font-bold text-[#1e1b4b]">{title}</h3>
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700">{list.length}</span>
                </div>
                {!list.length && (
                  <p className="m-0 rounded-xl border border-dashed border-violet-200 bg-violet-50 px-3 py-6 text-center text-sm text-slate-500">
                    No categories here yet.
                  </p>
                )}
                <div className="flex flex-col gap-2.5">
                  {list.map((name) => {
                    const n = byCategory[name] || 0;
                    return (
                      <div key={name} className="box-border rounded-xl border border-solid border-[#e3e0f5] bg-[#faf9ff] px-4 py-3 transition hover:-translate-y-0.5 hover:border-violet-400 hover:bg-white hover:shadow-[0_6px_16px_#6d28d91f]">
                        <div className="mb-2.5 flex items-center justify-between gap-3">
                          <span className="min-w-0 break-words font-semibold capitalize text-[#102a43]">{name}</span>
                          <span className="flex flex-none items-center gap-2">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${n ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                              {n} product(s)
                            </span>
                            {mine.includes(name) && (
                              <button type="button" onClick={() => removeCategory(name)} className="cursor-pointer rounded-md border border-solid border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white">
                                Delete
                              </button>
                            )}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-violet-100">
                          <i className="block h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400" style={{ width: `${products.length ? (n / products.length) * 100 : 0}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </>)}

        {tab === 'Orders' && ordersPage}

        {tab === 'Purchases' && <Purchases />}

        {tab === 'Messages' && <Inquiries key="m" user={user} type="message" />}

        {tab === 'RFQs' && <Inquiries key="r" user={user} type="rfq" />}

        {tab === 'Account' && <Account user={user} />}
      </div>
    </div>
  );
}