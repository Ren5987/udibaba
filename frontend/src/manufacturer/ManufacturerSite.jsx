import SellerLayout from '../shared/SellerLayout';
import Products from './Products';
import Orders from './Orders';

export default function ManufacturerSite(props) {
  return <SellerLayout {...props} title="Udibaba Manufacturer" products={<Products />} orders={<Orders />} />;
}