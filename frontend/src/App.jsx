import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './shared/api';
import AdminSite from './admin/AdminSite';
import CustomerSite from './customer/CustomerSite';
import RetailerSite from './retailer/RetailerSite';
import ManufacturerSite from './manufacturer/ManufacturerSite';
import WholesalerSite from './wholesaler/WholesalerSite';

const sellerSites = { retailer: RetailerSite, manufacturer: ManufacturerSite, wholesaler: WholesalerSite };
const loadUser = () => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } };

export default function App() {
  const [user, setUser] = useState(loadUser);
  const nav = useNavigate();

  const store = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  };
  // Admins land on the admin panel, everyone else on the home page
  const login = (data) => { store(data); nav(data.user.isAdmin ? '/admin' : '/'); };
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    nav('/');
  };
  // Re-reads the account so role changes (seller approval) show up without logging in again
  const refresh = () => api('/me').then(store).catch((e) => { if (e.message === 'Please log in again') logout(); });
  useEffect(() => { if (localStorage.getItem('token')) refresh(); }, []);

  // Admins get their own admin-only site, with no shop links
  if (user?.isAdmin) return <AdminSite user={user} logout={logout} />;

  const SellerSite = sellerSites[user?.role];
  return SellerSite
    ? <SellerSite user={user} logout={logout} />
    : <CustomerSite user={user} login={login} logout={logout} refresh={refresh} />;
}