import { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import UserMenu from './UserMenu';
import Dashboard from './Dashboard';
import Market from './Market';
import Purchases from './Purchases';
import Cart from '../customer/Cart';
import Success from '../customer/Success';
import ProductPage from './ProductPage';

export default function SellerLayout({ title, user, logout, products, orders }) {
  const buys = user.role !== 'manufacturer'; // manufacturers have no one to buy from
  const key = `cart-${user.role}`;
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; } });
  useEffect(() => localStorage.setItem(key, JSON.stringify(cart)), [cart]);

  const add = (p) => setCart((c) => c.some((i) => i._id === p._id) ? c : [...c, { ...p, qty: p.moq }]);
  const signOut = () => { setCart([]); logout(); };

  return (<>
    <Header title={title} showCategories={buys} base="/">
      <Link to="/dashboard">Dashboard</Link>
      {buys && <Link to="/cart">🛒 Cart ({cart.length})</Link>}
      <UserMenu user={user} logout={signOut} />
    </Header>
    <main>
      <Routes>
        {/* Home: retailers see wholesaler products, wholesalers see manufacturer products, manufacturers go to their dashboard */}
        <Route path="/" element={buys ? <Market user={user} cart={cart} add={add} /> : <Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard user={user} logout={signOut} productsPage={products} ordersPage={orders} />} />
        <Route path="/cart" element={buys ? <Cart user={user} cart={cart} setCart={setCart} /> : <Navigate to="/" />} />
        <Route path="/success" element={buys ? <Success setCart={setCart} /> : <Navigate to="/" />} />
        <Route path="/orders" element={buys ? <Purchases /> : <Navigate to="/dashboard?tab=Orders" />} />
        <Route path="/product/:id" element={buys ? <ProductPage user={user} cart={cart} add={add} /> : <Navigate to="/" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <Footer />
  </>);
}