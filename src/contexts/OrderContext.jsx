import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useCart } from "./CartContext";
import { readApiResponse } from "../lib/api";

const OrderContext = createContext();

export const OrderProvider = ({ children }) => {
  const { user } = useAuth();
  const { setCartItems } = useCart();
  const [orderNumber, setOrderNumber] = useState(null);
  const [orderSummary, setOrderSummary] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    number: "",
    address: "",
    note: "",
  });
  const saveOrderToFireStore = async (reference) => {
    if (!user || !reference)
      throw new Error("A signed-in payment session is required.");

    const token = await user.getIdToken();
    const response = await fetch("/api/paystack/verify", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reference }),
    });
    const result = await readApiResponse(response);

    setOrderNumber(result.orderNumber);
    setOrderSummary(result.order);
    setCartItems([]);
    localStorage.setItem("orderNumber", result.orderNumber);
    localStorage.removeItem("pendingPaymentReference");
    return result;
  };

  const fetchOrderDetails = async (orderNumber) => {
    if (!orderNumber) {
      console.warn("No order number provided.");
      return null;
    }
    const orderRef = doc(db, "orders", orderNumber);
    try {
      const orderSnapshot = await getDoc(orderRef);
      if (orderSnapshot.exists()) {
        return orderSnapshot.data();
      } else {
        console.warn("Order not found.");
        return null;
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
      return null;
    }
  };

  useEffect(() => {
    const storedOrderNumber = localStorage.getItem("orderNumber");
    storedOrderNumber && setOrderNumber(storedOrderNumber);
  }, []);

  useEffect(() => {
    const pendingReference = localStorage.getItem("pendingPaymentReference");
    if (!user || !pendingReference) return undefined;

    let active = true;
    const recoverPaidOrder = async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/paystack/verify", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reference: pendingReference }),
        });
        const result = await readApiResponse(response);
        if (!active) return;
        setOrderNumber(result.orderNumber);
        setOrderSummary(result.order);
        setCartItems([]);
        localStorage.setItem("orderNumber", result.orderNumber);
        localStorage.removeItem("pendingPaymentReference");
      } catch (error) {
        console.error("Unable to recover pending payment:", error);
      }
    };

    recoverPaidOrder();
    return () => {
      active = false;
    };
  }, [user, setCartItems]);

  useEffect(() => {
    let active = true;
    const checkOrder = async () => {
      const result = await fetchOrderDetails(orderNumber);
      if (active) setOrderSummary(result);
    };

    if (orderNumber) {
      checkOrder();
    }

    return () => {
      active = false;
    };
  }, [orderNumber]);

  return (
    <OrderContext.Provider
      value={{
        formData,
        setFormData,
        saveOrderToFireStore,
        orderNumber,
        orderSummary,
      }}>
      {children}
    </OrderContext.Provider>
  );
};

// Context providers and their hooks are intentionally exported together.
// eslint-disable-next-line react-refresh/only-export-components
export const useOrder = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error("useOrder must be used within an OrderProvider");
  }
  return context;
};
