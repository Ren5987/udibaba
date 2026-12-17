import { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Header from '../shared/Header';
import Footer from '../shared/Footer';
import Auth from '../shared/Auth';
import UserMenu from '../shared/UserMenu';
import Inquiries from '../shared/Inquiries';
import Account from '../shared/Account';
import Shop from './Shop';
import ProductCard from './ProductCard';
import Cart from './Cart';
import Success from './Success';
import Orders from './Orders';

const load = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; } };
const roles = ['customer', 'retailer', 'manufacturer', 'wholesaler'];

export default function CustomerSite({ user, login, logout }) {
  const [cart, setCart] = useState(() => load('cart'));
  const [favorites, setFavorites] = useState(() => load('favorites'));
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('favorites', JSON.stringify(favorites)), [favorites]);

  const add = (p) => setCart((c) => c.some((i) => i._id === p._id) ? c : [...c, { ...p, qty: p.moq }]);
  const toggle = (p) => setFavorites((f) => f.some((i) => i._id === p._id) ? f.filter((i) => i._id !== p._id) : [...f, p]);
  const signOut = () => { setCart([]); setFavorites([]); logout(); };
  const only = (page) => user ? page : <Navigate to="/login" />;
  const card = { user, cart, add, favorites, toggle };

  const home = (<>
    {!user && (
      <div className="choose">
        {roles.map((r) => (
          <Link key={r} to={`/register/${r}`}>I am a {r}<span>{r === 'customer' ? 'Buy products' : 'Sell products'}</span></Link>
        ))}
      </div>
    )}
    <Shop {...card} />
  </>);

  return (<>
    <Header title="Udibaba" showCategories>
      <Link to="/cart">🛒 Cart ({cart.length})</Link>
      {user ? <UserMenu user={user} logout={signOut} /> : (<>
        <Link to="/login">Sign in</Link>
        <Link to="/register/customer" className="create">Create account</Link>
      </>)}
    </Header>
    <main>
      <Routes>
        <Route path="/" element={home} />
        <Route path="/login" element={<Auth key="login" login={login} />} />
        {roles.map((r) => <Route key={r} path={`/register/${r}`} element={<Auth key={r} login={login} type={r} />} />)}
        <Route path="/cart" element={<Cart user={user} cart={cart} setCart={setCart} />} />
        <Route path="/success" element={only(<Success setCart={setCart} />)} />
        <Route path="/orders" element={only(<Orders />)} />
        <Route path="/messages" element={only(<Inquiries key="m" user={user} type="message" />)} />
        <Route path="/rfqs" element={only(<Inquiries key="r" user={user} type="rfq" />)} />
        <Route path="/account" element={only(<Account user={user} />)} />
        <Route path="/favorites" element={only(
          <div className="grid">
            {favorites.length ? favorites.map((p) => <ProductCard key={p._id} p={p} {...card} />) : <p>No favorites yet.</p>}
          </div>
        )} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <Footer />
  </>);
}