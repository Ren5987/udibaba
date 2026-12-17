import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import UserMenu from './UserMenu';
import Inquiries from './Inquiries';
import Account from './Account';
import Market from './Market';

export default function SellerLayout({ title, user, logout, products, orders }) {
  return (<>
    <Header title={title} showCategories base="/market">
      <Link to="/">My products</Link>
      <Link to="/market">Marketplace</Link>
      <UserMenu user={user} logout={logout} />
    </Header>
    <main>
      <Routes>
        <Route path="/" element={products} />
        <Route path="/market" element={<Market user={user} />} />
        <Route path="/orders" element={orders} />
        <Route path="/messages" element={<Inquiries key="m" user={user} type="message" />} />
        <Route path="/rfqs" element={<Inquiries key="r" user={user} type="rfq" />} />
        <Route path="/account" element={<Account user={user} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <Footer />
  </>);
}