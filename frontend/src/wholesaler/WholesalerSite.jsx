import SellerLayout from '../shared/SellerLayout';
import Products from './Products';
import Orders from './Orders';

export default function WholesalerSite(props) {
  return <SellerLayout {...props} title="Udibaba Wholesaler" products={<Products />} orders={<Orders />} />;
}