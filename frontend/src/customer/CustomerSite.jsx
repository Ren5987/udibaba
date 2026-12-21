import { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Header from '../shared/Header';
import Footer from '../shared/Footer';
import Login from '../shared/Login';
import Register from '../shared/Register';
import Verify from '../shared/Verify';
import AdminVerifications from '../shared/AdminVerifications';
import UserMenu from '../shared/UserMenu';
import Inquiries from '../shared/Inquiries';
import Account from '../shared/Account';
import Shop from './Shop';
import ProductCard from './ProductCard';
import Cart from './Cart';
import Success from './Success';
import Orders from './Orders';
import ProductPage from '../shared/ProductPage';

const load = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; } };

export default function CustomerSite({ user, login, logout, refresh }) {
  const [cart, setCart] = useState(() => load('cart'));
  const [favorites, setFavorites] = useState(() => load('favorites'));
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('favorites', JSON.stringify(favorites)), [favorites]);

  const add = (p) => setCart((c) => c.some((i) => i._id === p._id) ? c : [...c, { ...p, qty: p.moq }]);
  const toggle = (p) => setFavorites((f) => f.some((i) => i._id === p._id) ? f.filter((i) => i._id !== p._id) : [...f, p]);
  const signOut = () => { setCart([]); setFavorites([]); logout(); };
  const only = (page) => user ? page : <Navigate to="/login" />;
  const guest = (page) => user ? <Navigate to="/" /> : page;
  const card = { user, cart, add, favorites, toggle };

  return (<>
    <Header title="Udibaba" showCategories>
      <Link to="/verify-seller" className="sell">Sell on Udibaba</Link>
      <Link to="/cart">🛒 Cart ({cart.length})</Link>
      {user ? <UserMenu user={user} logout={signOut} /> : (<>
        <Link to="/login">Sign in</Link>
        <Link to="/register" className="create">Create account</Link>
      </>)}
    </Header>
    <main>
      <Routes>
        <Route path="/" element={<Shop {...card} />} />
        <Route path="/login" element={guest(<Login login={login} />)} />
        <Route path="/register" element={guest(<Register login={login} />)} />
        <Route path="/verify-seller" element={only(<Verify refresh={refresh} />)} />
        <Route path="/admin" element={only(user?.isAdmin ? <AdminVerifications /> : <Navigate to="/" />)} />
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
        <Route path="/product/:id" element={<ProductPage user={user} cart={cart} add={add} favorites={favorites} toggle={toggle} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <Footer />
  </>);
}