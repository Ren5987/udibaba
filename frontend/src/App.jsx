import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CustomerSite from './customer/CustomerSite';
import RetailerSite from './retailer/RetailerSite';
import ManufacturerSite from './manufacturer/ManufacturerSite';
import WholesalerSite from './wholesaler/WholesalerSite';

const sellerSites = { retailer: RetailerSite, manufacturer: ManufacturerSite, wholesaler: WholesalerSite };
const loadUser = () => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } };

export default function App() {
  const [user, setUser] = useState(loadUser);
  const nav = useNavigate();

  const login = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    nav('/');
  };
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    nav('/');
  };

  const SellerSite = sellerSites[user?.role];
  return SellerSite
    ? <SellerSite user={user} logout={logout} />
    : <CustomerSite user={user} login={login} logout={logout} />;
}