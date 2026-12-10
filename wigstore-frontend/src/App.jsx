import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Soon from './components/Soon';
import Shop from './pages/Shop';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Wishlist from './pages/Wishlist';
import Account from './pages/Account';
import Payment from './pages/Payment';
import Reviews from './pages/Reviews';
import Receipt from './pages/Receipt';
import Receipts from './pages/Receipts';
import Seller from './pages/Seller';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Shop />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="pay" element={<Payment />} />
        <Route path="receipt/:id" element={<Receipt />} />
        <Route path="receipts" element={<Receipts />} />
        <Route path="seller" element={<Seller />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<Soon title="Page not found" />} />
      </Route>
    </Routes>
  );
}