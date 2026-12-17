import SellerLayout from '../shared/SellerLayout';
import Products from './Products';
import Orders from './Orders';

export default function RetailerSite(props) {
  return <SellerLayout {...props} title="Udibaba Retailer" products={<Products />} orders={<Orders />} />;
}