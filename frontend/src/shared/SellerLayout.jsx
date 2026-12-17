import { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import UserMenu from './UserMenu';
import Inquiries from './Inquiries';
import Account from './Account';
import Market from './Market';
import Cart from '../customer/Cart';
import Success from '../customer/Success';
import Purchases from '../customer/Orders';

const loadCart = () => { try { return JSON.parse(localStorage.getItem('cart')) ?? []; } catch { return []; } };

export default function SellerLayout({ title, user, logout, products, orders }) {
  const [cart, setCart] = useState(loadCart);
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  const canBuy = user.role !== 'manufacturer';
  const add = (p) => setCart((c) => c.some((i) => i._id === p._id) ? c : [...c, { ...p, qty: p.moq }]);
  const signOut = () => { localStorage.removeItem('cart'); logout(); };

  return (<>
    <Header title={title} showCategories>
      <Link to="/">Marketplace</Link>
      <Link to="/my-products">My products</Link>
      <Link to="/add-product">Add new product</Link>
      {canBuy && <Link to="/cart">🛒 Cart ({cart.length})</Link>}
      <UserMenu user={user} logout={signOut} />
    </Header>
    <main>
      <Routes>
        <Route path="/" element={<Market user={user} cart={cart} add={add} />} />
        <Route path="/my-products" element={products} />
        <Route path="/add-product" element={products} />
        {canBuy && <Route path="/cart" element={<Cart user={user} cart={cart} setCart={setCart} />} />}
        {canBuy && <Route path="/success" element={<Success setCart={setCart} />} />}
        <Route path="/orders" element={<>
          {orders}
          {canBuy && <Purchases heading="My purchases" />}
        </>} />
        <Route path="/messages" element={<Inquiries key="m" user={user} type="message" />} />
        <Route path="/rfqs" element={<Inquiries key="r" user={user} type="rfq" />} />
        <Route path="/account" element={<Account user={user} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <Footer />
  </>);
}