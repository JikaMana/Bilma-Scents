import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Package,
  RefreshCw,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { createElement, useState } from "react";
import { toast } from "sonner";
import {
  createOrdersCsv,
  downloadCsv,
  getOrderDate,
  isPaidOrder,
} from "./adminReport";

const DAY_MS = 24 * 60 * 60 * 1000;
const money = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});
const compactMoney = new Intl.NumberFormat("en-NG", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const formatDate = (date, options = { day: "numeric", month: "short" }) =>
  date.toLocaleDateString("en-NG", options);

const dateRangeStart = (days, currentDate) => {
  const start = new Date(currentDate);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return start;
};

const orderStatus = (order) => {
  if (isPaidOrder(order)) {
    return { label: "Paid", className: "bg-emerald-50 text-emerald-800" };
  }
  const status = String(order.paymentStatus || order.status || "").toLowerCase();
  if (status.includes("refund")) {
    return { label: "Refunded", className: "bg-rose-50 text-rose-800" };
  }
  if (status.includes("fail")) {
    return { label: "Failed", className: "bg-rose-50 text-rose-800" };
  }
  if (status.includes("pending")) {
    return { label: "Pending", className: "bg-amber-50 text-amber-800" };
  }
  return { label: "Review", className: "bg-stone-100 text-stone-700" };
};

const Metric = ({ icon: Icon, label, value, detail, tone = "stone" }) => {
  const tones = {
    green: "bg-emerald-50 text-emerald-800",
    gold: "bg-amber-50 text-amber-800",
    blue: "bg-sky-50 text-sky-800",
    stone: "bg-stone-100 text-stone-700",
  };

  return (
    <article className="min-w-0 border border-[#e6e2db] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#716d65]">{label}</p>
        <span className={`grid size-9 shrink-0 place-items-center ${tones[tone]}`}>
          {createElement(Icon, { size: 18, strokeWidth: 1.8, "aria-hidden": true })}
        </span>
      </div>
      <p className="mt-5 truncate text-2xl font-semibold tracking-normal text-[#292922] sm:text-3xl">
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-[#817c73]">{detail}</p>
    </article>
  );
};

const ChartEmpty = ({ message }) => (
  <div className="grid h-56 place-items-center px-6 text-center text-sm text-[#817c73]">
    {message}
  </div>
);

const axisIndexes = (count) =>
  new Set([
    0,
    Math.floor((count - 1) / 3),
    Math.floor(((count - 1) * 2) / 3),
    count - 1,
  ]);

const RevenueChart = ({ points }) => {
  const width = 720;
  const height = 250;
  const inset = { top: 16, right: 12, bottom: 36, left: 58 };
  const plotWidth = width - inset.left - inset.right;
  const plotHeight = height - inset.top - inset.bottom;
  const maxValue = Math.max(1, ...points.map((point) => point.revenue));
  const ceiling = Math.ceil(maxValue / 4) * 4 || 4;
  const coords = points.map((point, index) => ({
    ...point,
    x: inset.left +
      (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth),
    y: inset.top + plotHeight - (point.revenue / ceiling) * plotHeight,
  }));
  const line = coords
    .map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`)
    .join(" ");
  const area = `${line} L${inset.left + plotWidth},${inset.top + plotHeight} L${inset.left},${inset.top + plotHeight} Z`;
  const labels = axisIndexes(points.length);

  if (!points.some((point) => point.revenue > 0)) {
    return <ChartEmpty message="Verified sales will appear here once paid orders arrive." />;
  }

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Verified revenue by day"
      >
        <defs>
          <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#657b57" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#657b57" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((step) => {
          const y = inset.top + (plotHeight / 3) * step;
          const value = ceiling * (1 - step / 3);
          return (
            <g key={step}>
              <line
                x1={inset.left}
                x2={width - inset.right}
                y1={y}
                y2={y}
                stroke="#eeeae3"
                strokeDasharray="3 5"
              />
              <text
                x={inset.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-[#938d82]"
                fontSize="11"
              >
                {compactMoney.format(value)}
              </text>
            </g>
          );
        })}
        <path d={area} fill="url(#revenueFill)" />
        <path
          d={line}
          fill="none"
          stroke="#657b57"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((point, index) => (
          <g key={point.key}>
            <title>{`${point.label}: ${money.format(point.revenue)}`}</title>
            <circle
              cx={point.x}
              cy={point.y}
              r={index === coords.length - 1 ? 4 : 2.5}
              fill="#fff"
              stroke="#657b57"
              strokeWidth="2"
            />
            {labels.has(index) && (
              <text
                x={point.x}
                y={height - 8}
                textAnchor={index === 0 ? "start" : index === coords.length - 1 ? "end" : "middle"}
                className="fill-[#938d82]"
                fontSize="11"
              >
                {point.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

const OrdersChart = ({ points }) => {
  const width = 720;
  const height = 250;
  const inset = { top: 16, right: 12, bottom: 36, left: 38 };
  const plotWidth = width - inset.left - inset.right;
  const plotHeight = height - inset.top - inset.bottom;
  const maxValue = Math.max(1, ...points.map((point) => point.orders));
  const ceiling = Math.max(4, Math.ceil(maxValue / 4) * 4);
  const slot = plotWidth / points.length;
  const barWidth = Math.max(2, Math.min(20, slot * 0.62));
  const labels = axisIndexes(points.length);

  if (!points.some((point) => point.orders > 0)) {
    return <ChartEmpty message="Order activity will appear here when verified orders arrive." />;
  }

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Verified order count by day"
      >
        {[0, 1, 2, 3].map((step) => {
          const y = inset.top + (plotHeight / 3) * step;
          const value = Math.round(ceiling * (1 - step / 3));
          return (
            <g key={step}>
              <line
                x1={inset.left}
                x2={width - inset.right}
                y1={y}
                y2={y}
                stroke="#eeeae3"
                strokeDasharray="3 5"
              />
              <text x={inset.left - 10} y={y + 4} textAnchor="end" className="fill-[#938d82]" fontSize="11">
                {value}
              </text>
            </g>
          );
        })}
        {points.map((point, index) => {
          const barHeight = (point.orders / ceiling) * plotHeight;
          const x = inset.left + index * slot + (slot - barWidth) / 2;
          const y = inset.top + plotHeight - barHeight;
          return (
            <g key={point.key}>
              <title>{`${point.label}: ${point.orders} verified ${point.orders === 1 ? "order" : "orders"}`}</title>
              <rect x={x} y={y} width={barWidth} height={Math.max(0, barHeight)} fill="#b58a4d" rx="2" />
              {labels.has(index) && (
                <text
                  x={x + barWidth / 2}
                  y={height - 8}
                  textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
                  className="fill-[#938d82]"
                  fontSize="11"
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const DashboardOverview = ({
  perfumes = [],
  recentOrders = [],
  customers = [],
  loading = false,
  productsLoading = false,
  onRefresh,
}) => {
  const [rangeDays, setRangeDays] = useState(30);
  const now = new Date();
  const start = dateRangeStart(rangeDays, now);
  const periodOrders = recentOrders.filter((order) => {
    const date = getOrderDate(order);
    return date && date >= start && date <= now;
  });
  const paidOrders = periodOrders.filter(isPaidOrder);
  const revenue = paidOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
  const averageOrder = paidOrders.length ? revenue / paidOrders.length : 0;
  const rangeLabel = rangeDays === 7 ? "Last 7 days" : rangeDays === 30 ? "Last 30 days" : "Last 90 days";

  const chartPoints = Array.from({ length: rangeDays }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const dayOrders = paidOrders.filter((order) => {
      const orderDate = getOrderDate(order);
      return orderDate && orderDate.getFullYear() === date.getFullYear() && orderDate.getMonth() === date.getMonth() && orderDate.getDate() === date.getDate();
    });
    return {
      key,
      label: formatDate(date, rangeDays > 45 ? { day: "numeric", month: "short" } : { day: "numeric", month: "short" }),
      revenue: dayOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0),
      orders: dayOrders.length,
    };
  });

  const soldProducts = new Map();
  paidOrders.forEach((order) => {
    (Array.isArray(order.items) ? order.items : []).forEach((item) => {
      const id = item.id || item.productId || item.name;
      if (!id) return;
      const current = soldProducts.get(id) || {
        id,
        name: item.name || "Product",
        imageUrl: item.imageUrl,
        quantity: 0,
        revenue: 0,
      };
      const quantity = Math.max(1, Number(item.quantity) || 1);
      current.quantity += quantity;
      current.revenue += (Number(item.price) || 0) * quantity;
      soldProducts.set(id, current);
    });
  });
  const topProducts = [...soldProducts.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
  const lowStock = perfumes.filter(
    (product) => product.inStock === false || (Number.isFinite(Number(product.stock)) && Number(product.stock) <= 5),
  );
  const stockCount = perfumes.filter((product) => product.inStock !== false).length;
  const pendingReview = periodOrders.filter((order) => {
    const status = String(order.paymentStatus || order.status || "").toLowerCase();
    return !isPaidOrder(order) && !["failed", "refunded", "cancelled"].includes(status);
  }).length;

  const handleExport = () => {
    const reportOrders = recentOrders.filter((order) => {
      const date = getOrderDate(order);
      return date && date >= start && date <= now;
    });
    if (!reportOrders.length) {
      toast.info("No orders found in the selected date range.");
      return;
    }
    const dateStamp = now.toISOString().slice(0, 10);
    downloadCsv(createOrdersCsv(reportOrders), `bilma-orders-${rangeDays}d-${dateStamp}.csv`);
    toast.success(`Exported ${reportOrders.length} ${reportOrders.length === 1 ? "order" : "orders"}.`);
  };

  return (
    <main className="space-y-7 pb-10 text-[#292922]">
      <header className="flex flex-col gap-5 border-b border-[#dedad2] pb-6 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#817c73]">Bilma Scents · Operations</p>
          <h1 className="font-display text-3xl sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-[#716d65]">A live overview of sales, orders, stock, and customers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-[#dedad2] bg-white p-1" role="group" aria-label="Dashboard date range">
            {[7, 30, 90].map((days) => (
              <button key={days} type="button" aria-pressed={rangeDays === days} onClick={() => setRangeDays(days)} className={`px-3 py-2 text-xs font-medium transition ${rangeDays === days ? "bg-[#292922] text-white" : "text-[#716d65] hover:bg-[#f4f2ee]"}`}>
                {days}d
              </button>
            ))}
          </div>
          <button type="button" onClick={onRefresh} disabled={loading} className="inline-flex h-10 items-center gap-2 border border-[#dedad2] bg-white px-3 text-sm font-medium text-[#504d45] transition hover:bg-[#f5f3ef] disabled:cursor-wait disabled:opacity-50" title="Refresh dashboard data">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button type="button" onClick={handleExport} className="inline-flex h-10 items-center gap-2 bg-[#292922] px-4 text-sm font-medium text-white transition hover:bg-[#49483f]">
            <Download size={16} aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      {pendingReview > 0 && (
        <div className="flex items-start gap-3 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p><strong>{pendingReview} order{pendingReview === 1 ? "" : "s"}</strong> in this period lack a verified payment status and are excluded from revenue totals. Review them before fulfillment.</p>
        </div>
      )}

      <section aria-label={`${rangeLabel} key metrics`} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Wallet} label="Verified revenue" value={money.format(revenue)} detail={rangeLabel} tone="green" />
        <Metric icon={ShoppingBag} label="Verified orders" value={paidOrders.length.toLocaleString()} detail={`${pendingReview} requiring review`} tone="gold" />
        <Metric icon={ArrowUpRight} label="Average order value" value={money.format(averageOrder)} detail="Verified orders only" tone="blue" />
        <Metric icon={Package} label="Products in stock" value={productsLoading ? "…" : `${stockCount} / ${perfumes.length}`} detail={`${lowStock.length} low or unavailable`} tone={lowStock.length ? "gold" : "stone"} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.8fr)]">
        <article className="min-w-0 border border-[#e6e2db] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><h2 className="font-semibold">Revenue trend</h2><p className="mt-1 text-xs text-[#817c73]">Settled payments · {rangeLabel.toLowerCase()}</p></div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#657b57]"><ArrowUpRight size={14} aria-hidden="true" /> Verified</span>
          </div>
          {loading ? <ChartEmpty message="Loading order data…" /> : <RevenueChart points={chartPoints} />}
        </article>
        <article className="min-w-0 border border-[#e6e2db] bg-white p-5 sm:p-6">
          <div className="mb-4"><h2 className="font-semibold">Order activity</h2><p className="mt-1 text-xs text-[#817c73]">Verified order count by day</p></div>
          {loading ? <ChartEmpty message="Loading order data…" /> : <OrdersChart points={chartPoints} />}
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(270px,0.8fr)]">
        <article className="min-w-0 border border-[#e6e2db] bg-white">
          <div className="flex items-center justify-between border-b border-[#eeeae3] px-5 py-4 sm:px-6">
            <div><h2 className="font-semibold">Recent orders</h2><p className="mt-1 text-xs text-[#817c73]">Latest records from Firestore</p></div>
            <span className="text-xs text-[#817c73]">{recentOrders.length} total</span>
          </div>
          {recentOrders.length ? (
            <div className="divide-y divide-[#f0ede7]">
              {recentOrders.slice(0, 6).map((order, index) => {
                const date = getOrderDate(order);
                const status = orderStatus(order);
                return (
                  <div key={order.orderNumber || order.paymentReference || `${order.userId}-${index}`} className="flex min-w-0 items-center gap-3 px-5 py-3.5 sm:px-6">
                    <span className={`size-2 shrink-0 rounded-full ${isPaidOrder(order) ? "bg-emerald-600" : status.label === "Failed" || status.label === "Refunded" ? "bg-rose-500" : "bg-amber-500"}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">#{order.orderNumber || order.paymentReference || "Order"}</p>
                      <p className="mt-0.5 truncate text-xs text-[#817c73]">{order.contactInfo?.name || order.contactInfo?.email || order.userId || "Customer"}{date ? ` · ${formatDate(date, { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
                    </div>
                    <div className="shrink-0 text-right"><p className="text-sm font-semibold">{money.format(Number(order.total) || 0)}</p><span className={`mt-1 inline-block px-2 py-0.5 text-[10px] font-medium ${status.className}`}>{status.label}</span></div>
                  </div>
                );
              })}
            </div>
          ) : <ChartEmpty message={loading ? "Loading orders…" : "No orders have been recorded yet."} />}
        </article>

        <article className="min-w-0 border border-[#e6e2db] bg-white">
          <div className="border-b border-[#eeeae3] px-5 py-4 sm:px-6"><h2 className="font-semibold">Best sellers</h2><p className="mt-1 text-xs text-[#817c73]">Units from verified orders · {rangeLabel.toLowerCase()}</p></div>
          {topProducts.length ? (
            <div className="divide-y divide-[#f0ede7]">
              {topProducts.map((product, index) => (
                <div key={product.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                  <span className="w-5 text-xs font-semibold text-[#9a9388]">{String(index + 1).padStart(2, "0")}</span>
                  <div className="grid size-11 shrink-0 place-items-center overflow-hidden bg-[#f3f1ec]">{product.imageUrl ? <img src={product.imageUrl} alt="" className="size-full object-contain" /> : <Package size={18} className="text-[#9a9388]" aria-hidden="true" />}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{product.name}</p><p className="mt-0.5 text-xs text-[#817c73]">{product.quantity} sold</p></div>
                  <p className="shrink-0 text-xs font-medium text-[#504d45]">{money.format(product.revenue)}</p>
                </div>
              ))}
            </div>
          ) : <ChartEmpty message="Product rankings will appear after verified orders." />}
        </article>

        <article className="min-w-0 border border-[#e6e2db] bg-white">
          <div className="border-b border-[#eeeae3] px-5 py-4 sm:px-6"><h2 className="font-semibold">Store health</h2><p className="mt-1 text-xs text-[#817c73]">Catalog and customer records</p></div>
          <div className="divide-y divide-[#f0ede7]">
            <div className="flex items-center gap-3 px-5 py-4 sm:px-6"><span className="grid size-9 place-items-center bg-sky-50 text-sky-800"><Users size={17} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium">Customers</p><p className="mt-0.5 text-xs text-[#817c73]">Registered accounts</p></div><p className="text-lg font-semibold">{loading ? "…" : customers.length}</p></div>
            <div className="flex items-center gap-3 px-5 py-4 sm:px-6"><span className={`grid size-9 place-items-center ${lowStock.length ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}><AlertTriangle size={17} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium">Stock attention</p><p className="mt-0.5 text-xs text-[#817c73]">Out of stock or 5 units and below</p></div><p className="text-lg font-semibold">{productsLoading ? "…" : lowStock.length}</p></div>
            {lowStock.slice(0, 4).map((product) => <div key={product.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6"><p className="min-w-0 truncate text-xs text-[#59564f]">{product.name}</p><span className={`shrink-0 text-[11px] font-medium ${product.inStock === false ? "text-rose-700" : "text-amber-800"}`}>{product.inStock === false ? "Out of stock" : `${Number(product.stock)} left`}</span></div>)}
            {!lowStock.length && !productsLoading && <p className="px-5 py-4 text-xs text-[#817c73] sm:px-6">No low-stock products detected.</p>}
          </div>
        </article>
      </section>
    </main>
  );
};

export default DashboardOverview;