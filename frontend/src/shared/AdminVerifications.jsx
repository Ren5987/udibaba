// import { useEffect, useState } from 'react';
// import { api, money } from './api';
// import { toast, confirmBox, promptBox } from './ui';

// const TABS = ['Overview', 'Applications', 'Users', 'Products', 'Orders', 'Categories', 'Admins'];
// const ROLES = ['customer', 'retailer', 'wholesaler', 'manufacturer'];
// const DOC_LABELS = {
//   citizenship: 'Citizenship certificate', registration: 'Business registration', pan: 'PAN certificate',
//   bank: 'Bank proof', other: 'Other document', categoryPrimary: 'Category document', categorySecondary: 'Additional category document',
// };

// const card = 'box-border rounded-xl border border-solid border-[#e3e0f5] bg-white shadow-[0_4px_14px_#6d28d914]';
// const field = 'box-border rounded-md border border-solid border-slate-300 bg-white px-3 py-2 text-sm text-[#102a43]';
// const btn = 'cursor-pointer rounded-md border border-solid border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#102a43] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
// const dangerBtn = 'cursor-pointer rounded-md border border-solid border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40';
// const primaryBtn = 'cursor-pointer rounded-md border-0 bg-violet-700 px-4 py-1.5 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50';
// const th = 'px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500';
// const td = 'border-0 border-t border-solid border-[#f1effa] px-3 py-2.5 align-middle text-sm';
// const pill = 'rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold capitalize text-violet-700';

// // Loads a list from the API and lets the caller reload it. Ignores answers that arrive late.
// function useData(path) {
//   const [data, setData] = useState(null);
//   const [error, setError] = useState('');
//   const [tick, setTick] = useState(0);
//   useEffect(() => {
//     let stale = false;
//     api(path)
//       .then((d) => { if (!stale) { setData(d); setError(''); } })
//       .catch((e) => { if (!stale) setError(e.message); });
//     return () => { stale = true; };
//   }, [path, tick]);
//   return [data, () => setTick((t) => t + 1), error];
// }

// function useDebounced(value, ms = 300) {
//   const [v, setV] = useState(value);
//   useEffect(() => {
//     const t = setTimeout(() => setV(value), ms);
//     return () => clearTimeout(t);
//   }, [value, ms]);
//   return v;
// }

// const date = (d) => new Date(d).toLocaleDateString();
// const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
// const ErrorNote = ({ message }) => message ? <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{message}</p> : null;
// const Empty = ({ children }) => <p className="m-0 opacity-60">{children}</p>;
// const Loading = () => <p className="m-0 opacity-60">Loading…</p>;
// const Avatar = ({ name }) => (
//   <div aria-hidden="true" className="flex size-11 flex-none items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-700">
//     {initials(name)}
//   </div>
// );

// function Overview({ stats }) {
//   if (!stats) return <Loading />;
//   const items = [
//     ['👥', 'Total users', stats.users.total],
//     ['🛍️', 'Customers', stats.users.customer],
//     ['🏪', 'Retailers', stats.users.retailer],
//     ['🏬', 'Wholesalers', stats.users.wholesaler],
//     ['🏭', 'Manufacturers', stats.users.manufacturer],
//     ['📦', 'Products', stats.products],
//     ['🧾', 'Paid orders', stats.paidOrders],
//     ['⏳', 'Awaiting payment', stats.unpaidOrders],
//     ['💰', 'Paid order volume', money(stats.volume)],
//     ['📝', 'Pending applications', stats.pending],
//   ];
//   return (
//     <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
//       {items.map(([icon, label, value]) => (
//         <div key={label} className={`${card} flex items-center gap-3.5 p-4`}>
//           <div className="flex size-[46px] flex-none items-center justify-center rounded-xl bg-violet-50 text-[1.4rem]">{icon}</div>
//           <div className="min-w-0">
//             <span className="block text-xs font-bold uppercase opacity-55">{label}</span>
//             <strong className="block text-2xl">{value}</strong>
//           </div>
//         </div>
//       ))}
//     </div>
//   );
// }

// function Applications({ onChange }) {
//   const [list, reload, error] = useData('/admin/verifications');

//   const view = async (id, key) => {
//     const tab = window.open('', '_blank');
//     try {
//       const res = await fetch(`/api/admin/verifications/${id}/documents/${key}`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
//       });
//       if (!res.ok) throw new Error();
//       tab.location = URL.createObjectURL(await res.blob());
//     } catch { tab?.close(); toast('Could not open the document', 'error'); }
//   };

//   const decide = async (v, status) => {
//     let note = '';
//     if (status === 'rejected') {
//       note = await promptBox({
//         title: 'Reject this application?',
//         message: 'Tell the seller why. They will see this reason.',
//         placeholder: 'Reason for rejecting…',
//         confirmText: 'Reject',
//         multiline: true,
//       });
//       if (!note) return;
//     } else {
//       const ok = await confirmBox({
//         title: 'Approve this seller?',
//         message: `${v.businessName} will become a ${v.role} account.`,
//         confirmText: 'Approve',
//       });
//       if (!ok) return;
//     }
//     try {
//       await api(`/admin/verifications/${v._id}`, 'PATCH', { status, note });
//       toast(status === 'approved' ? 'Seller approved' : 'Application rejected');
//       reload();
//       onChange();
//     } catch (e) { toast(e.message, 'error'); }
//   };

//   if (!list) return <><ErrorNote message={error} />{!error && <Loading />}</>;
//   return (<>
//     <ErrorNote message={error} />
//     {!list.length && <Empty>Nothing waiting for review.</Empty>}
//     {list.map((v) => (
//       <div key={v._id} className={`${card} mb-4 flex flex-col gap-3 p-5`}>
//         <h3 className="m-0 text-lg font-bold">{v.businessName} <small className="font-normal capitalize opacity-60">({v.role})</small></h3>
//         <dl className="m-0 [display:grid] grid-cols-[150px_1fr] gap-x-3 gap-y-1 text-sm">
//           <dt className="opacity-60">Applicant</dt><dd className="m-0 break-words">{v.user?.name}, {v.user?.email}</dd>
//           <dt className="opacity-60">Registration no.</dt><dd className="m-0 break-words">{v.registrationNumber}</dd>
//           <dt className="opacity-60">PAN / VAT</dt><dd className="m-0">{v.pan} / {v.vat || 'none'}</dd>
//           <dt className="opacity-60">Address</dt><dd className="m-0 break-words">{v.address}, {v.city}</dd>
//           <dt className="opacity-60">Contact</dt><dd className="m-0 break-words">{v.phone}{v.businessEmail && `, ${v.businessEmail}`}</dd>
//           <dt className="opacity-60">Agreement accepted</dt><dd className="m-0">{v.agreedAt ? new Date(v.agreedAt).toLocaleString() : 'No'}</dd>
//           <dt className="opacity-60">Submitted</dt><dd className="m-0">{date(v.createdAt)}</dd>
//         </dl>
//         <div className="flex flex-wrap gap-2">
//           {v.documents.map((d) => (
//             <button key={d.key} className={btn} onClick={() => view(v._id, d.key)}>📄 {DOC_LABELS[d.key] || d.key}</button>
//           ))}
//           {!v.documents.length && <span className="text-sm opacity-60">No documents (old application, reject it)</span>}
//         </div>
//         <div className="flex gap-2">
//           <button className={primaryBtn} onClick={() => decide(v, 'approved')}>Approve</button>
//           <button className={dangerBtn} onClick={() => decide(v, 'rejected')}>Reject</button>
//         </div>
//       </div>
//     ))}
//   </>);
// }

// function Users() {
//   const [q, setQ] = useState('');
//   const [role, setRole] = useState('');
//   const query = useDebounced(q);
//   const [users, reload, error] = useData(`/admin/users?${new URLSearchParams({ q: query, role })}`);

//   const changeRole = async (u, next) => {
//     const ok = await confirmBox({
//       title: 'Change account type?',
//       message: `${u.name} (${u.email}) will become a ${next} account.`,
//       confirmText: 'Change',
//     });
//     if (!ok) return;
//     try { await api(`/admin/users/${u._id}/role`, 'PATCH', { role: next }); toast('Account type updated'); }
//     catch (e) { toast(e.message, 'error'); }
//     reload();
//   };

//   const remove = async (u) => {
//     const ok = await confirmBox({
//       title: 'Delete this user?',
//       message: `${u.name} (${u.email}) and everything they listed will be removed permanently. Past orders are kept.`,
//       confirmText: 'Delete user',
//       danger: true,
//     });
//     if (!ok) return;
//     try { await api(`/admin/users/${u._id}`, 'DELETE'); toast('User deleted'); }
//     catch (e) { toast(e.message, 'error'); }
//     reload();
//   };

//   return (<>
//     <div className="mb-3 flex flex-wrap gap-2">
//       <input className={`${field} w-72 max-w-full`} placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
//       <select className={`${field} w-auto capitalize`} aria-label="Filter by account type" value={role} onChange={(e) => setRole(e.target.value)}>
//         <option value="">All account types</option>
//         {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
//       </select>
//     </div>
//     <ErrorNote message={error} />
//     {!users ? (!error && <Loading />) : !users.length ? <Empty>No users found.</Empty> : (
//       <div className={`${card} overflow-x-auto`}>
//         <table className="w-full border-collapse">
//           <thead><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Account type</th><th className={th}>Joined</th><th className={th} /></tr></thead>
//           <tbody>
//             {users.map((u) => {
//               const locked = u.isAdmin || u.isSelf;
//               return (
//                 <tr key={u._id}>
//                   <td className={`${td} font-semibold`}>
//                     {u.name}
//                     {u.isAdmin && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Admin</span>}
//                   </td>
//                   <td className={`${td} break-all`}>{u.email}</td>
//                   <td className={td}>
//                     {locked
//                       ? <span className={pill}>{u.role}</span>
//                       : (
//                         <select className={`${field} w-auto capitalize`} aria-label={`Account type for ${u.name}`} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
//                           {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
//                         </select>
//                       )}
//                   </td>
//                   <td className={td}>{date(u.joined)}</td>
//                   <td className={`${td} text-right`}>
//                     <button className={dangerBtn} disabled={locked} onClick={() => remove(u)}>Delete</button>
//                   </td>
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       </div>
//     )}
//   </>);
// }

// function Products() {
//   const [q, setQ] = useState('');
//   const query = useDebounced(q);
//   const [products, reload, error] = useData(`/admin/products?${new URLSearchParams({ q: query })}`);

//   const remove = async (p) => {
//     const ok = await confirmBox({
//       title: 'Remove this product?',
//       message: `"${p.title}" by ${p.retailer?.name || 'a deleted seller'} and its photos and videos will be removed permanently.`,
//       confirmText: 'Remove product',
//       danger: true,
//     });
//     if (!ok) return;
//     try { await api(`/admin/products/${p._id}`, 'DELETE'); toast('Product removed'); }
//     catch (e) { toast(e.message, 'error'); }
//     reload();
//   };

//   return (<>
//     <div className="mb-3">
//       <input className={`${field} w-72 max-w-full`} placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
//     </div>
//     <ErrorNote message={error} />
//     {!products ? (!error && <Loading />) : !products.length ? <Empty>No products found.</Empty> : (
//       <div className={`${card} overflow-x-auto`}>
//         <table className="w-full border-collapse">
//           <thead><tr><th className={th}>Product</th><th className={th}>Seller</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th} /></tr></thead>
//           <tbody>
//             {products.map((p) => (
//               <tr key={p._id}>
//                 <td className={`${td} font-semibold`}>
//                   <div className="flex items-center gap-2.5">
//                     {(p.images?.[0] || p.image)
//                       ? <img className="size-10 flex-none rounded-md object-cover" src={p.images?.[0] || p.image} alt="" />
//                       : <div className="flex size-10 flex-none items-center justify-center rounded-md bg-slate-100">📦</div>}
//                     <span className="break-words">{p.title}</span>
//                   </div>
//                 </td>
//                 <td className={td}>{p.retailer ? <>{p.retailer.name} <span className="opacity-60">({p.retailer.role})</span></> : <span className="opacity-60">Deleted seller</span>}</td>
//                 <td className={td}>{p.category}</td>
//                 <td className={td}>{money(p.price)}</td>
//                 <td className={`${td} ${p.stock <= 10 ? 'font-bold text-amber-600' : ''}`}>{p.stock}</td>
//                 <td className={`${td} text-right`}><button className={dangerBtn} onClick={() => remove(p)}>Remove</button></td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     )}
//   </>);
// }

// function Orders() {
//   const [status, setStatus] = useState('');
//   const [orders, , error] = useData(`/admin/orders?${new URLSearchParams({ status })}`);

//   return (<>
//     <div className="mb-3">
//       <select className={`${field} w-auto`} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
//         <option value="">All orders</option>
//         <option value="paid">Paid</option>
//         <option value="pending">Awaiting payment</option>
//       </select>
//     </div>
//     <ErrorNote message={error} />
//     {!orders ? (!error && <Loading />) : !orders.length ? <Empty>No orders found.</Empty> : orders.map((o) => (
//       <div key={o._id} className={`${card} mb-3 p-4`}>
//         <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
//           <div>
//             <strong className="text-lg">{money(o.total)}</strong>
//             <span className="ml-2 text-sm opacity-60">#{String(o._id).slice(-6).toUpperCase()}</span>
//           </div>
//           <div className="flex items-center gap-2 text-sm">
//             <span className={`${pill} ${o.status === 'paid' ? '' : '!bg-amber-100 !text-amber-700'}`}>{o.status === 'paid' ? 'paid' : 'awaiting payment'}</span>
//             <span className="opacity-60">{date(o.createdAt)}</span>
//           </div>
//         </div>
//         {o.items.map((i) => (
//           <div key={i._id} className="flex justify-between gap-3 border-0 border-t border-solid border-[#f1effa] py-1.5 text-sm">
//             <span>{i.qty} × {i.title} <span className="opacity-60">at {money(i.price)}</span></span>
//             <span className={i.shipped ? 'font-semibold text-green-600' : 'font-semibold text-amber-600'}>{i.shipped ? 'shipped' : 'not shipped'}</span>
//           </div>
//         ))}
//         <p className="m-0 mt-2 text-sm opacity-70">
//           Buyer: {o.customer ? `${o.customer.name}, ${o.customer.email} (${o.customer.role})` : 'Deleted user'}<br />{o.address}
//         </p>
//       </div>
//     ))}
//   </>);
// }

// function Categories() {
//   const [list, reload, error] = useData('/admin/categories');

//   const remove = async (c) => {
//     const ok = await confirmBox({
//       title: 'Delete this category?',
//       message: `"${c.name}" will no longer appear in the category list.`,
//       confirmText: 'Delete category',
//       danger: true,
//     });
//     if (!ok) return;
//     try { await api(`/admin/categories/${c._id}`, 'DELETE'); toast('Category deleted'); }
//     catch (e) { toast(e.message, 'error'); }
//     reload();
//   };

//   return (<>
//     <p className="m-0 mb-3 text-sm opacity-60">These are categories added by sellers. The six built-in categories cannot be removed. A category can be deleted only when no product uses it.</p>
//     <ErrorNote message={error} />
//     {!list ? (!error && <Loading />) : !list.length ? <Empty>No custom categories yet.</Empty> : (
//       <div className={`${card} overflow-x-auto`}>
//         <table className="w-full border-collapse">
//           <thead><tr><th className={th}>Category</th><th className={th}>Added by</th><th className={th}>Products</th><th className={th} /></tr></thead>
//           <tbody>
//             {list.map((c) => (
//               <tr key={c._id}>
//                 <td className={`${td} font-semibold`}>{c.name}</td>
//                 <td className={td}>{c.createdBy || <span className="opacity-60">Unknown</span>}</td>
//                 <td className={td}>{c.count}</td>
//                 <td className={`${td} text-right`}><button className={dangerBtn} disabled={c.count > 0} onClick={() => remove(c)}>Delete</button></td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     )}
//   </>);
// }

// // Who can use this admin panel: add, remove or hand over admin access
// function Admins() {
//   const [admins, reload, error] = useData('/admin/team');
//   const [q, setQ] = useState('');
//   const query = useDebounced(q.trim());
//   const [results, setResults] = useState(null);
//   const [searching, setSearching] = useState(false);
//   const [busy, setBusy] = useState('');

//   // Search runs again after every change, so a new admin disappears from the results
//   useEffect(() => {
//     if (query.length < 2) { setResults(null); return; }
//     let stale = false;
//     setSearching(true);
//     api(`/admin/team/search?${new URLSearchParams({ q: query })}`)
//       .then((d) => { if (!stale) setResults(d); })
//       .catch((e) => { if (!stale) toast(e.message, 'error'); })
//       .finally(() => { if (!stale) setSearching(false); });
//     return () => { stale = true; };
//   }, [query, admins]);

//   const add = async (u) => {
//     const ok = await confirmBox({
//       title: 'Give admin access?',
//       message: `${u.name} (${u.email}) will be able to manage users, sellers, products and orders. You can remove this later.`,
//       confirmText: 'Make admin',
//     });
//     if (!ok) return;
//     setBusy(u._id);
//     try { await api('/admin/team', 'POST', { userId: u._id }); toast(`${u.name} is now an admin`); setQ(''); }
//     catch (e) { toast(e.message, 'error'); }
//     setBusy('');
//     reload();
//   };

//   const remove = async (a) => {
//     const ok = await confirmBox({
//       title: 'Remove admin access?',
//       message: `${a.name} (${a.email}) keeps their account but can no longer open the admin panel.`,
//       confirmText: 'Remove admin',
//       danger: true,
//     });
//     if (!ok) return;
//     setBusy(a._id);
//     try { await api(`/admin/team/${a._id}`, 'DELETE'); toast(`${a.name} is no longer an admin`); }
//     catch (e) { toast(e.message, 'error'); }
//     setBusy('');
//     reload();
//   };

//   const handOver = async (u) => {
//     const ok = await confirmBox({
//       title: 'Hand over your admin access?',
//       message: `${u.name} (${u.email}) becomes the admin. You lose access to this panel right away and will be taken to the shop.`,
//       confirmText: 'Hand over',
//       danger: true,
//     });
//     if (!ok) return;
//     setBusy(u._id);
//     try {
//       await api('/admin/team/transfer', 'POST', { userId: u._id });
//       try {
//         const me = JSON.parse(localStorage.getItem('user'));
//         if (me) localStorage.setItem('user', JSON.stringify({ ...me, isAdmin: false }));
//       } catch { /* the reload below re-reads the account anyway */ }
//       window.location.assign('/');
//     } catch (e) {
//       toast(e.message, 'error');
//       setBusy('');
//     }
//   };

//   return (
//     <div className="flex max-w-[860px] flex-col gap-4">
//       <div className={`${card} p-5`}>
//         <h3 className="m-0 mb-1 text-lg font-bold">Current admins{admins ? ` (${admins.length})` : ''}</h3>
//         <p className="m-0 mb-3 text-sm opacity-60">Admins can review seller applications and manage users, products, orders and categories.</p>
//         <ErrorNote message={error} />
//         {!admins ? (!error && <Loading />) : admins.map((a) => (
//           <div key={a._id} className="mb-2 box-border flex flex-wrap items-center gap-3 rounded-[10px] border border-solid border-[#e3e0f5] bg-[#faf9ff] px-3.5 py-3">
//             <Avatar name={a.name} />
//             <div className="min-w-0 flex-1">
//               <div className="break-words font-bold">
//                 {a.name}
//                 {a.isSelf && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">You</span>}
//               </div>
//               <div className="break-all text-sm opacity-70">{a.email}</div>
//               <div className="text-xs opacity-55">Member since {date(a.joined)}</div>
//             </div>
//             {a.isSelf
//               ? <span className="max-w-[210px] text-xs opacity-60">To step down, hand your access over to someone below.</span>
//               : <button className={dangerBtn} disabled={busy === a._id} onClick={() => remove(a)}>Remove admin</button>}
//           </div>
//         ))}
//       </div>

//       <div className={`${card} p-5`}>
//         <h3 className="m-0 mb-1 text-lg font-bold">Add an admin or hand over your access</h3>
//         <p className="m-0 mb-3 text-sm opacity-60">Search by name or email. The person must already have an Udibaba account.</p>
//         <input
//           className={`${field} w-full`}
//           placeholder="Search by name or email"
//           aria-label="Search people to make admin"
//           value={q}
//           onChange={(e) => setQ(e.target.value)}
//         />
//         <div className="mt-3">
//           {query.length < 2 && <Empty>Type at least 2 letters to search.</Empty>}
//           {query.length >= 2 && searching && !results && <Loading />}
//           {query.length >= 2 && results && !results.length && (
//             <Empty>No matching account. Ask the person to create an account first, then search again.</Empty>
//           )}
//           {query.length >= 2 && results?.map((u) => (
//             <div key={u._id} className="mb-2 box-border flex flex-wrap items-center gap-3 rounded-[10px] border border-solid border-[#e3e0f5] px-3.5 py-3">
//               <Avatar name={u.name} />
//               <div className="min-w-0 flex-1">
//                 <div className="break-words font-bold">{u.name} <span className={pill}>{u.role}</span></div>
//                 <div className="break-all text-sm opacity-70">{u.email}</div>
//               </div>
//               <div className="flex flex-wrap gap-2">
//                 <button className={primaryBtn} disabled={busy === u._id} onClick={() => add(u)}>Make admin</button>
//                 <button className={btn} disabled={busy === u._id} onClick={() => handOver(u)}>Hand over my access</button>
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function AdminVerifications() {
//   const [tab, setTab] = useState('Overview');
//   const [stats, reloadStats, statsError] = useData('/admin/stats');
//   const pending = stats?.pending || 0;

//   return (<>
//     <h2 className="m-0 mb-4 text-[2rem] font-bold text-violet-700">Admin dashboard</h2>
//     <div className="mb-5 flex flex-wrap gap-2">
//       {TABS.map((t) => (
//         <button
//           key={t}
//           onClick={() => { setTab(t); if (t === 'Overview') reloadStats(); }}
//           className={`cursor-pointer rounded-full border border-solid px-4 py-2 text-sm font-semibold ${tab === t ? 'border-violet-700 bg-violet-700 text-white' : 'border-[#e3e0f5] bg-white text-[#102a43] hover:bg-violet-50'}`}
//         >
//           {t}
//           {t === 'Applications' && pending > 0 && (
//             <span className="ml-2 rounded-full bg-red-500 px-1.5 py-px text-xs font-bold text-white">{pending}</span>
//           )}
//         </button>
//       ))}
//     </div>

//     {tab === 'Overview' && <><ErrorNote message={statsError} /><Overview stats={stats} /></>}
//     {tab === 'Applications' && <Applications onChange={reloadStats} />}
//     {tab === 'Users' && <Users />}
//     {tab === 'Products' && <Products />}
//     {tab === 'Orders' && <Orders />}
//     {tab === 'Categories' && <Categories />}
//     {tab === 'Admins' && <Admins />}
//   </>);
// }

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, money } from './api';
import { toast, confirmBox, promptBox } from './ui';

const PAGES = {
  Overview: { icon: '📊', title: 'Overview', text: 'A quick look at how the marketplace is doing.' },
  Applications: { icon: '📝', title: 'Seller applications', text: 'Review and approve people who want to sell on Udibaba.' },
  Users: { icon: '👥', title: 'Users', text: 'Search accounts, change account types or remove users.' },
  Products: { icon: '📦', title: 'Products', text: 'Every listing on the marketplace. Remove anything that breaks the rules.' },
  Orders: { icon: '🧾', title: 'Orders', text: 'All orders placed across the marketplace.' },
  Categories: { icon: '🗂️', title: 'Categories', text: 'Categories added by sellers.' },
  Admins: { icon: '🛡️', title: 'Admins', text: 'Control who can open this admin panel.' },
};
const TABS = Object.keys(PAGES);
const GROUPS = [
  [null, ['Overview']],
  ['Manage', ['Applications', 'Users', 'Products', 'Orders', 'Categories']],
  ['Settings', ['Admins']],
];
const ROLES = ['customer', 'retailer', 'wholesaler', 'manufacturer'];
const PEOPLE = [
  ['customer', 'Customers', 'bg-sky-500'],
  ['retailer', 'Retailers', 'bg-orange-500'],
  ['wholesaler', 'Wholesalers', 'bg-emerald-500'],
  ['manufacturer', 'Manufacturers', 'bg-violet-500'],
];
const DOC_LABELS = {
  citizenship: 'Citizenship certificate', registration: 'Business registration', pan: 'PAN certificate',
  bank: 'Bank proof', other: 'Other document', categoryPrimary: 'Category document', categorySecondary: 'Additional category document',
};

const card = 'box-border rounded-xl border border-solid border-slate-200 bg-white shadow-[0_1px_3px_#1029431a]';
const field = 'box-border rounded-md border border-solid border-slate-300 bg-white px-3 py-2 text-sm text-[#102a43] outline-none focus:border-[#e85d04]';
const btn = 'cursor-pointer rounded-md border border-solid border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#102a43] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const dangerBtn = 'cursor-pointer rounded-md border border-solid border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40';
const primaryBtn = 'cursor-pointer rounded-md border-0 bg-[#e85d04] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#c94e03] disabled:cursor-not-allowed disabled:opacity-50';
const th = 'bg-slate-50 px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500';
const td = 'border-0 border-t border-solid border-slate-100 px-3 py-2.5 align-middle text-sm';
const pill = 'rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold capitalize text-[#e85d04]';
const sectionTitle = 'm-0 mb-3 mt-6 text-xs font-bold uppercase tracking-wider text-slate-500';

// Loads a list from the API and lets the caller reload it. Ignores answers that arrive late.
function useData(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let stale = false;
    api(path)
      .then((d) => { if (!stale) { setData(d); setError(''); } })
      .catch((e) => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [path, tick]);
  return [data, () => setTick((t) => t + 1), error];
}

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const date = (d) => new Date(d).toLocaleDateString();
const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const ErrorNote = ({ message }) => message ? <p className="m-0 mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p> : null;
const Loading = () => <p className="m-0 text-sm text-slate-500">Loading…</p>;
const Hint = ({ children }) => <p className="m-0 text-sm text-slate-500">{children}</p>;
const Empty = ({ icon = '📭', title, children }) => (
  <div className={`${card} flex flex-col items-center gap-1 px-6 py-12 text-center`}>
    <span className="text-4xl">{icon}</span>
    <strong className="mt-1 text-base text-[#102a43]">{title}</strong>
    {children && <span className="max-w-sm text-sm text-slate-500">{children}</span>}
  </div>
);
const Avatar = ({ name }) => (
  <div aria-hidden="true" className="flex size-11 flex-none items-center justify-center rounded-full bg-orange-100 text-sm font-extrabold text-[#e85d04]">
    {initials(name)}
  </div>
);
const Stat = ({ icon, label, value }) => (
  <div className={`${card} flex items-center gap-3.5 p-4`}>
    <div className="flex size-11 flex-none items-center justify-center rounded-xl bg-orange-50 text-xl">{icon}</div>
    <div className="min-w-0">
      <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
      <strong className="block text-2xl text-[#102a43]">{value}</strong>
    </div>
  </div>
);

function Overview({ stats, onGo }) {
  if (!stats) return <Loading />;
  const total = stats.users.total;
  const todo = [];
  if (stats.pending > 0) todo.push(['📝', `${stats.pending} seller application${stats.pending === 1 ? '' : 's'} waiting for review`, 'Review', 'Applications']);
  if (stats.unpaidOrders > 0) todo.push(['⏳', `${stats.unpaidOrders} order${stats.unpaidOrders === 1 ? '' : 's'} awaiting payment`, 'View orders', 'Orders']);

  return (<>
    <div className={`${card} p-5`}>
      <h3 className="m-0 mb-3 text-base font-bold text-[#102a43]">Needs your attention</h3>
      {!todo.length
        ? <Hint>✅ You're all caught up. Nothing is waiting for you.</Hint>
        : todo.map(([icon, text, action, tab]) => (
          <div key={tab} className="mb-2 flex flex-wrap items-center gap-3 rounded-lg bg-orange-50 px-3.5 py-3 last:mb-0">
            <span className="text-xl">{icon}</span>
            <span className="min-w-0 flex-1 text-sm font-semibold text-[#102a43]">{text}</span>
            <button className={primaryBtn} onClick={() => onGo(tab)}>{action}</button>
          </div>
        ))}
    </div>

    <h3 className={sectionTitle}>Marketplace</h3>
    <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
      <Stat icon="💰" label="Paid order volume" value={money(stats.volume)} />
      <Stat icon="🧾" label="Paid orders" value={stats.paidOrders} />
      <Stat icon="⏳" label="Awaiting payment" value={stats.unpaidOrders} />
      <Stat icon="📦" label="Products" value={stats.products} />
    </div>

    <h3 className={sectionTitle}>People ({total} accounts)</h3>
    <div className={`${card} p-5`}>
      <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
        {total > 0 && PEOPLE.map(([key, , color]) => stats.users[key] > 0 && (
          <div key={key} className={color} style={{ width: `${(stats.users[key] / total) * 100}%` }} />
        ))}
      </div>
      <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        {PEOPLE.map(([key, label, color]) => (
          <div key={key} className="flex items-center gap-2.5">
            <span className={`size-3 flex-none rounded-full ${color}`} />
            <div>
              <span className="block text-xs text-slate-500">{label}</span>
              <strong className="text-lg text-[#102a43]">{stats.users[key]}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  </>);
}

function Applications({ onChange }) {
  const [list, reload, error] = useData('/admin/verifications');

  const view = async (id, key) => {
    const tab = window.open('', '_blank');
    try {
      const res = await fetch(`/api/admin/verifications/${id}/documents/${key}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error();
      tab.location = URL.createObjectURL(await res.blob());
    } catch { tab?.close(); toast('Could not open the document', 'error'); }
  };

  const decide = async (v, status) => {
    let note = '';
    if (status === 'rejected') {
      note = await promptBox({
        title: 'Reject this application?',
        message: 'Tell the seller why. They will see this reason.',
        placeholder: 'Reason for rejecting…',
        confirmText: 'Reject',
        multiline: true,
      });
      if (!note) return;
    } else {
      const ok = await confirmBox({
        title: 'Approve this seller?',
        message: `${v.businessName} will become a ${v.role} account.`,
        confirmText: 'Approve',
      });
      if (!ok) return;
    }
    try {
      await api(`/admin/verifications/${v._id}`, 'PATCH', { status, note });
      toast(status === 'approved' ? 'Seller approved' : 'Application rejected');
      reload();
      onChange();
    } catch (e) { toast(e.message, 'error'); }
  };

  if (!list) return <><ErrorNote message={error} />{!error && <Loading />}</>;
  return (<>
    <ErrorNote message={error} />
    {!list.length && <Empty icon="🎉" title="All caught up">There are no seller applications waiting for review.</Empty>}
    {list.map((v) => (
      <div key={v._id} className={`${card} mb-4 overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-0 border-b border-solid border-slate-100 bg-slate-50 px-5 py-3">
          <h3 className="m-0 text-base font-bold text-[#102a43]">{v.businessName}</h3>
          <div className="flex items-center gap-2 text-sm">
            <span className={pill}>{v.role}</span>
            <span className="text-slate-500">Submitted {date(v.createdAt)}</span>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5">
          <dl className="m-0 [display:grid] grid-cols-[150px_1fr] gap-x-3 gap-y-1.5 text-sm">
            <dt className="text-slate-500">Applicant</dt><dd className="m-0 break-words">{v.user?.name}, {v.user?.email}</dd>
            <dt className="text-slate-500">Registration no.</dt><dd className="m-0 break-words">{v.registrationNumber}</dd>
            <dt className="text-slate-500">PAN / VAT</dt><dd className="m-0">{v.pan} / {v.vat || 'none'}</dd>
            <dt className="text-slate-500">Address</dt><dd className="m-0 break-words">{v.address}, {v.city}</dd>
            <dt className="text-slate-500">Contact</dt><dd className="m-0 break-words">{v.phone}{v.businessEmail && `, ${v.businessEmail}`}</dd>
            <dt className="text-slate-500">Agreement accepted</dt><dd className="m-0">{v.agreedAt ? new Date(v.agreedAt).toLocaleString() : 'No'}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            {v.documents.map((d) => (
              <button key={d.key} className={btn} onClick={() => view(v._id, d.key)}>📄 {DOC_LABELS[d.key] || d.key}</button>
            ))}
            {!v.documents.length && <span className="text-sm text-slate-500">No documents (old application, reject it)</span>}
          </div>
          <div className="flex gap-2 border-0 border-t border-solid border-slate-100 pt-4">
            <button className={primaryBtn} onClick={() => decide(v, 'approved')}>Approve</button>
            <button className={dangerBtn} onClick={() => decide(v, 'rejected')}>Reject</button>
          </div>
        </div>
      </div>
    ))}
  </>);
}

function Users() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const query = useDebounced(q);
  const [users, reload, error] = useData(`/admin/users?${new URLSearchParams({ q: query, role })}`);

  const changeRole = async (u, next) => {
    const ok = await confirmBox({
      title: 'Change account type?',
      message: `${u.name} (${u.email}) will become a ${next} account.`,
      confirmText: 'Change',
    });
    if (!ok) return;
    try { await api(`/admin/users/${u._id}/role`, 'PATCH', { role: next }); toast('Account type updated'); }
    catch (e) { toast(e.message, 'error'); }
    reload();
  };

  const remove = async (u) => {
    const ok = await confirmBox({
      title: 'Delete this user?',
      message: `${u.name} (${u.email}) and everything they listed will be removed permanently. Past orders are kept.`,
      confirmText: 'Delete user',
      danger: true,
    });
    if (!ok) return;
    try { await api(`/admin/users/${u._id}`, 'DELETE'); toast('User deleted'); }
    catch (e) { toast(e.message, 'error'); }
    reload();
  };

  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <input className={`${field} w-72 max-w-full`} placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className={`${field} w-auto capitalize`} aria-label="Filter by account type" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="">All account types</option>
        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      {users && <span className="ml-auto text-sm text-slate-500">{users.length} shown</span>}
    </div>
    <ErrorNote message={error} />
    {!users ? (!error && <Loading />) : !users.length ? <Empty icon="🔍" title="No users found">Try a different name, email or account type.</Empty> : (
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Account type</th><th className={th}>Joined</th><th className={th} /></tr></thead>
          <tbody>
            {users.map((u) => {
              const locked = u.isAdmin || u.isSelf;
              return (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className={`${td} font-semibold`}>
                    {u.name}
                    {u.isAdmin && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Admin</span>}
                  </td>
                  <td className={`${td} break-all`}>{u.email}</td>
                  <td className={td}>
                    {locked
                      ? <span className={pill}>{u.role}</span>
                      : (
                        <select className={`${field} w-auto capitalize`} aria-label={`Account type for ${u.name}`} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      )}
                  </td>
                  <td className={td}>{date(u.joined)}</td>
                  <td className={`${td} text-right`}>
                    <button className={dangerBtn} disabled={locked} onClick={() => remove(u)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </>);
}

function Products() {
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const [products, reload, error] = useData(`/admin/products?${new URLSearchParams({ q: query })}`);

  const remove = async (p) => {
    const ok = await confirmBox({
      title: 'Remove this product?',
      message: `"${p.title}" by ${p.retailer?.name || 'a deleted seller'} and its photos and videos will be removed permanently.`,
      confirmText: 'Remove product',
      danger: true,
    });
    if (!ok) return;
    try { await api(`/admin/products/${p._id}`, 'DELETE'); toast('Product removed'); }
    catch (e) { toast(e.message, 'error'); }
    reload();
  };

  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <input className={`${field} w-72 max-w-full`} placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      {products && <span className="ml-auto text-sm text-slate-500">{products.length} shown</span>}
    </div>
    <ErrorNote message={error} />
    {!products ? (!error && <Loading />) : !products.length ? <Empty icon="📦" title="No products found">Try a different search.</Empty> : (
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead><tr><th className={th}>Product</th><th className={th}>Seller</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th} /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50">
                <td className={`${td} font-semibold`}>
                  <div className="flex items-center gap-2.5">
                    {(p.images?.[0] || p.image)
                      ? <img className="size-10 flex-none rounded-md object-cover" src={p.images?.[0] || p.image} alt="" />
                      : <div className="flex size-10 flex-none items-center justify-center rounded-md bg-slate-100">📦</div>}
                    <span className="break-words">{p.title}</span>
                  </div>
                </td>
                <td className={td}>{p.retailer ? <>{p.retailer.name} <span className="text-slate-500">({p.retailer.role})</span></> : <span className="text-slate-500">Deleted seller</span>}</td>
                <td className={td}>{p.category}</td>
                <td className={td}>{money(p.price)}</td>
                <td className={`${td} ${p.stock <= 10 ? 'font-bold text-amber-600' : ''}`}>{p.stock}</td>
                <td className={`${td} text-right`}><button className={dangerBtn} onClick={() => remove(p)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </>);
}

function Orders() {
  const [status, setStatus] = useState('');
  const [orders, , error] = useData(`/admin/orders?${new URLSearchParams({ status })}`);

  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <select className={`${field} w-auto`} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All orders</option>
        <option value="paid">Paid</option>
        <option value="pending">Awaiting payment</option>
      </select>
      {orders && <span className="ml-auto text-sm text-slate-500">{orders.length} shown</span>}
    </div>
    <ErrorNote message={error} />
    {!orders ? (!error && <Loading />) : !orders.length ? <Empty icon="🧾" title="No orders found">Orders will appear here once customers start buying.</Empty> : orders.map((o) => (
      <div key={o._id} className={`${card} mb-3 p-4`}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-lg text-[#102a43]">{money(o.total)}</strong>
            <span className="ml-2 text-sm text-slate-500">#{String(o._id).slice(-6).toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className={`${pill} ${o.status === 'paid' ? '!bg-green-100 !text-green-700' : '!bg-amber-100 !text-amber-700'}`}>{o.status === 'paid' ? 'paid' : 'awaiting payment'}</span>
            <span className="text-slate-500">{date(o.createdAt)}</span>
          </div>
        </div>
        {o.items.map((i) => (
          <div key={i._id} className="flex justify-between gap-3 border-0 border-t border-solid border-slate-100 py-1.5 text-sm">
            <span>{i.qty} × {i.title} <span className="text-slate-500">at {money(i.price)}</span></span>
            <span className={i.shipped ? 'font-semibold text-green-600' : 'font-semibold text-amber-600'}>{i.shipped ? 'shipped' : 'not shipped'}</span>
          </div>
        ))}
        <p className="m-0 mt-2 text-sm text-slate-600">
          Buyer: {o.customer ? `${o.customer.name}, ${o.customer.email} (${o.customer.role})` : 'Deleted user'}<br />{o.address}
        </p>
      </div>
    ))}
  </>);
}

function Categories() {
  const [list, reload, error] = useData('/admin/categories');

  const remove = async (c) => {
    const ok = await confirmBox({
      title: 'Delete this category?',
      message: `"${c.name}" will no longer appear in the category list.`,
      confirmText: 'Delete category',
      danger: true,
    });
    if (!ok) return;
    try { await api(`/admin/categories/${c._id}`, 'DELETE'); toast('Category deleted'); }
    catch (e) { toast(e.message, 'error'); }
    reload();
  };

  return (<>
    <p className="m-0 mb-4 text-sm text-slate-500">The six built-in categories cannot be removed. A category can be deleted only when no product uses it.</p>
    <ErrorNote message={error} />
    {!list ? (!error && <Loading />) : !list.length ? <Empty icon="🗂️" title="No custom categories yet">Categories that sellers add will show up here.</Empty> : (
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead><tr><th className={th}>Category</th><th className={th}>Added by</th><th className={th}>Products</th><th className={th} /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id} className="hover:bg-slate-50">
                <td className={`${td} font-semibold`}>{c.name}</td>
                <td className={td}>{c.createdBy || <span className="text-slate-500">Unknown</span>}</td>
                <td className={td}>{c.count}</td>
                <td className={`${td} text-right`}><button className={dangerBtn} disabled={c.count > 0} onClick={() => remove(c)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </>);
}

// Who can use this admin panel: add, remove or hand over admin access
function Admins() {
  const [admins, reload, error] = useData('/admin/team');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState('');

  // Search runs again after every change, so a new admin disappears from the results
  useEffect(() => {
    if (query.length < 2) { setResults(null); return; }
    let stale = false;
    setSearching(true);
    api(`/admin/team/search?${new URLSearchParams({ q: query })}`)
      .then((d) => { if (!stale) setResults(d); })
      .catch((e) => { if (!stale) toast(e.message, 'error'); })
      .finally(() => { if (!stale) setSearching(false); });
    return () => { stale = true; };
  }, [query, admins]);

  const add = async (u) => {
    const ok = await confirmBox({
      title: 'Give admin access?',
      message: `${u.name} (${u.email}) will be able to manage users, sellers, products and orders. You can remove this later.`,
      confirmText: 'Make admin',
    });
    if (!ok) return;
    setBusy(u._id);
    try { await api('/admin/team', 'POST', { userId: u._id }); toast(`${u.name} is now an admin`); setQ(''); }
    catch (e) { toast(e.message, 'error'); }
    setBusy('');
    reload();
  };

  const remove = async (a) => {
    const ok = await confirmBox({
      title: 'Remove admin access?',
      message: `${a.name} (${a.email}) keeps their account but can no longer open the admin panel.`,
      confirmText: 'Remove admin',
      danger: true,
    });
    if (!ok) return;
    setBusy(a._id);
    try { await api(`/admin/team/${a._id}`, 'DELETE'); toast(`${a.name} is no longer an admin`); }
    catch (e) { toast(e.message, 'error'); }
    setBusy('');
    reload();
  };

  const handOver = async (u) => {
    const ok = await confirmBox({
      title: 'Hand over your admin access?',
      message: `${u.name} (${u.email}) becomes the admin. You lose access to this panel right away and will be taken to the shop.`,
      confirmText: 'Hand over',
      danger: true,
    });
    if (!ok) return;
    setBusy(u._id);
    try {
      await api('/admin/team/transfer', 'POST', { userId: u._id });
      try {
        const me = JSON.parse(localStorage.getItem('user'));
        if (me) localStorage.setItem('user', JSON.stringify({ ...me, isAdmin: false }));
      } catch { /* the reload below re-reads the account anyway */ }
      window.location.assign('/');
    } catch (e) {
      toast(e.message, 'error');
      setBusy('');
    }
  };

  return (
    <div className="flex max-w-[860px] flex-col gap-4">
      <div className={`${card} p-5`}>
        <h3 className="m-0 mb-1 text-base font-bold text-[#102a43]">Current admins{admins ? ` (${admins.length})` : ''}</h3>
        <p className="m-0 mb-3 text-sm text-slate-500">Admins can review seller applications and manage users, products, orders and categories.</p>
        <ErrorNote message={error} />
        {!admins ? (!error && <Loading />) : admins.map((a) => (
          <div key={a._id} className="mb-2 box-border flex flex-wrap items-center gap-3 rounded-lg border border-solid border-slate-200 bg-slate-50 px-3.5 py-3">
            <Avatar name={a.name} />
            <div className="min-w-0 flex-1">
              <div className="break-words font-bold">
                {a.name}
                {a.isSelf && <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-[#e85d04]">You</span>}
              </div>
              <div className="break-all text-sm text-slate-600">{a.email}</div>
              <div className="text-xs text-slate-500">Member since {date(a.joined)}</div>
            </div>
            {a.isSelf
              ? <span className="max-w-[210px] text-xs text-slate-500">To step down, hand your access over to someone below.</span>
              : <button className={dangerBtn} disabled={busy === a._id} onClick={() => remove(a)}>Remove admin</button>}
          </div>
        ))}
      </div>

      <div className={`${card} p-5`}>
        <h3 className="m-0 mb-1 text-base font-bold text-[#102a43]">Add an admin or hand over your access</h3>
        <p className="m-0 mb-3 text-sm text-slate-500">Search by name or email. The person must already have an Udibaba account.</p>
        <input
          className={`${field} w-full`}
          placeholder="Search by name or email"
          aria-label="Search people to make admin"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="mt-3">
          {query.length < 2 && <Hint>Type at least 2 letters to search.</Hint>}
          {query.length >= 2 && searching && !results && <Loading />}
          {query.length >= 2 && results && !results.length && (
            <Hint>No matching account. Ask the person to create an account first, then search again.</Hint>
          )}
          {query.length >= 2 && results?.map((u) => (
            <div key={u._id} className="mb-2 box-border flex flex-wrap items-center gap-3 rounded-lg border border-solid border-slate-200 px-3.5 py-3">
              <Avatar name={u.name} />
              <div className="min-w-0 flex-1">
                <div className="break-words font-bold">{u.name} <span className={pill}>{u.role}</span></div>
                <div className="break-all text-sm text-slate-600">{u.email}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={primaryBtn} disabled={busy === u._id} onClick={() => add(u)}>Make admin</button>
                <button className={btn} disabled={busy === u._id} onClick={() => handOver(u)}>Hand over my access</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminVerifications() {
  const [params, setParams] = useSearchParams();
  const [stats, reloadStats, statsError] = useData('/admin/stats');
  const pending = stats?.pending || 0;
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'Overview';
  const page = PAGES[tab];

  // The open page lives in the address (/admin?tab=Users), so a reload keeps you where you were
  const go = (t) => {
    setParams(t === 'Overview' ? {} : { tab: t });
    if (t === 'Overview') reloadStats();
  };

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
      <aside className={`${card} box-border w-full flex-none p-3 lg:sticky lg:top-24 lg:w-60`}>
        <div role="navigation" aria-label="Admin sections" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {GROUPS.map(([heading, names]) => (
            <div key={heading || 'main'} className="flex gap-1 lg:flex-col">
              {heading && (
                <span className="hidden px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400 lg:block">{heading}</span>
              )}
              {names.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => go(name)}
                  aria-current={tab === name ? 'page' : undefined}
                  className={`relative flex flex-none cursor-pointer items-center gap-3 whitespace-nowrap rounded-lg border-0 px-3 py-2.5 text-left text-sm lg:w-full ${tab === name ? 'bg-orange-50 font-bold text-[#e85d04]' : 'bg-transparent font-medium text-slate-700 hover:bg-slate-100'}`}
                >
                  {tab === name && <span className="absolute inset-y-2 left-0 hidden w-1 rounded-full bg-[#e85d04] lg:block" />}
                  <span className="w-5 text-center text-base">{PAGES[name].icon}</span>
                  <span className="flex-1">{name}</span>
                  {name === 'Applications' && pending > 0 && (
                    <span className="rounded-full bg-red-500 px-1.5 py-px text-xs font-bold text-white">{pending}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-5">
          <h2 className="m-0 text-2xl font-bold text-[#102a43]">{page.title}</h2>
          <p className="m-0 mt-1 text-sm text-slate-500">{page.text}</p>
        </div>

        {tab === 'Overview' && <><ErrorNote message={statsError} /><Overview stats={stats} onGo={go} /></>}
        {tab === 'Applications' && <Applications onChange={reloadStats} />}
        {tab === 'Users' && <Users />}
        {tab === 'Products' && <Products />}
        {tab === 'Orders' && <Orders />}
        {tab === 'Categories' && <Categories />}
        {tab === 'Admins' && <Admins />}
      </div>
    </div>
  );
}