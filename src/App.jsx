import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import RootLayout from "./layouts/RootLayout";
import Store from "./pages/Store";
import ProductDetails from "./pages/ProductDetails";
import NotFound from "./pages/NotFound";
import Contact from "./pages/Contact";
import CartPage from "./pages/Cart";
import Checkout from "./pages/Checkout";
import { CartProvider } from "./contexts/CartContext";
import OrderSuccessful from "./pages/OrderSuccessful";
import { Toaster } from "sonner";

import ScrollToTop from "./components/ScrollToTop";
import Wishlist from "./pages/Wishlist";
import { WishProvider } from "./contexts/WishContext";
import AuthLayout from "./layouts/AuthLayout";
import Login from "./components/Login";
import Register from "./components/Register";
import ProtectedRoute from "./components/ProtectedRoutes";
import { PerfumeProvider } from "./contexts/PerfumeContext";
import AdminDashboard from "./pages/AdminDashboard";
import { OrderProvider } from "./contexts/OrderContext";
import ProtectedAdminRoute from "./pages/ProtectedAdminRoute";
// import TawkWidget from "./components/TawkWidget";

function App() {
  return (
    <PerfumeProvider>
      <CartProvider>
        <WishProvider>
          <OrderProvider>
            <Toaster
              position="top-right"
              offset={100}
            />
            <BrowserRouter>
              <ScrollToTop />
              {/* <TawkWidget /> */}
              <Routes>
                <Route
                  path="/"
                  element={<RootLayout />}>
                  <Route
                    index
                    element={<Home />}
                  />
                  <Route
                    path="store"
                    element={<Store />}
                  />
                  <Route
                    path="store/:id"
                    element={<ProductDetails />}
                  />
                  <Route
                    path="contact"
                    element={<Contact />}
                  />
                  <Route
                    path="cart"
                    element={<CartPage />}
                  />
                  <Route
                    path="checkout"
                    element={
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="wishlist"
                    element={
                      <ProtectedRoute>
                        <Wishlist />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="order-successful"
                    element={
                      <ProtectedRoute>
                        <OrderSuccessful />
                      </ProtectedRoute>
                    }
                  />
                </Route>
                <Route
                  path="/login"
                  element={<AuthLayout />}>
                  <Route
                    index
                    element={<Login />}
                  />
                </Route>
                <Route
                  path="/register"
                  element={<AuthLayout />}>
                  <Route
                    index
                    element={<Register />}
                  />
                </Route>
                <Route
                  path="admin-dashboard"
                  element={
                    <ProtectedAdminRoute>
                      <AdminDashboard />
                    </ProtectedAdminRoute>
                  }
                />

                <Route
                  path="*"
                  element={<NotFound />}
                />
              </Routes>
            </BrowserRouter>
          </OrderProvider>
        </WishProvider>
      </CartProvider>
    </PerfumeProvider>
  );
}

export default App;
