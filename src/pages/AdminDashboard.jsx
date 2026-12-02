import { useCallback, useEffect, useState } from "react";

import { usePerfumes } from "../contexts/PerfumeContext";
import SideBar from "../components/admin/SideBar";
import Dashboard from "../components/admin/DashboardOverview";
import RenderProducts from "../components/admin/RenderProducts";
import AddProduct from "../components/admin/AddProduct";
import Orders from "../components/admin/Orders";
import { collection, getDocs } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "../lib/firebase";
import Customers from "../components/admin/Customers";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const { perfumes, loading: productsLoading } = usePerfumes();
  const [recentOrders, setRecentOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  const renderPlaceholderPage = (title) => (
    <div className="flex items-center justify-center h-96">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{title}</h1>
        <p className="text-gray-600">This section is coming soon...</p>
      </div>
    </div>
  );

  const fetchDashboardData = useCallback(async () => {
    setLoadingDashboard(true);
    const [ordersResult, customersResult] = await Promise.allSettled([
      getDocs(collection(db, "orders")),
      getDocs(collection(db, "customers")),
    ]);

    if (ordersResult.status === "fulfilled") {
      const orders = ordersResult.value.docs.map((snapshot) => ({
        id: snapshot.id,
        ...snapshot.data(),
      }));
      orders.sort((first, second) => {
        const firstDate = first.createdAt?.toDate?.() || new Date(first.createdAt || 0);
        const secondDate = second.createdAt?.toDate?.() || new Date(second.createdAt || 0);
        return secondDate.getTime() - firstDate.getTime();
      });
      setRecentOrders(orders);
    } else {
      console.error("Error fetching admin orders:", ordersResult.reason);
      toast.error("Failed to load orders. Check your admin Firestore access.");
      setRecentOrders([]);
    }

    if (customersResult.status === "fulfilled") {
      setCustomers(customersResult.value.docs.map((snapshot) => ({
        id: snapshot.id,
        ...snapshot.data(),
      })));
    } else {
      console.error("Error fetching admin customers:", customersResult.reason);
      toast.error("Failed to load customer records.");
      setCustomers([]);
    }

    setLoadingDashboard(false);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard perfumes={perfumes} recentOrders={recentOrders} customers={customers} loading={loadingDashboard} productsLoading={productsLoading} onRefresh={fetchDashboardData} />;
      case "products":
        return (
          <RenderProducts perfumes={perfumes} setActiveTab={setActiveTab} />
        );
      case "add-product":
        return <AddProduct setActiveTab={setActiveTab} />;
      case "orders":
        return <Orders recentOrders={recentOrders} />;
      case "customers":
        return <Customers />;
      case "analytics":
        return renderPlaceholderPage("Analytics");
      case "settings":
        return renderPlaceholderPage("Settings");
      default:
        return <Dashboard perfumes={perfumes} recentOrders={recentOrders} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <SideBar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="px-4 md:p-8">{renderContent()}</div>
      </div>
    </div>
  );
};

export default AdminDashboard;
