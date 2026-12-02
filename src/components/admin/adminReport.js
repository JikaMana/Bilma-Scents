export const getOrderDate = (order) => {
  const value = order?.createdAt;
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === "function") {
    const date = value.toDate();
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value.seconds === "number") {
    const date = new Date(value.seconds * 1000 + (value.nanoseconds || 0) / 1e6);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const isPaidOrder = (order) => {
  const status = String(order?.paymentStatus || order?.status || "").toLowerCase();
  return ["verified", "paid", "success", "succeeded", "completed"].includes(status);
};

const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[\s]*[=+@\-\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

export const createOrdersCsv = (orders) => {
  const columns = [
    "Order number",
    "Order date",
    "Payment status",
    "Customer name",
    "Customer email",
    "Customer phone",
    "Products",
    "Item count",
    "Subtotal (NGN)",
    "Shipping (NGN)",
    "Total (NGN)",
    "Payment reference",
  ];
  const rows = orders.map((order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const quantity = items.reduce(
      (sum, item) => sum + Math.max(1, Number(item.quantity) || 1),
      0,
    );
    const total = Number(order.total) || 0;
    const shipping = Number(order.shippingFee) || 0;
    const date = getOrderDate(order);
    const products = items
      .map((item) => `${item.name || "Product"} × ${Math.max(1, Number(item.quantity) || 1)}`)
      .join("; ");

    return [
      order.orderNumber || "",
      date ? date.toISOString() : "",
      order.paymentStatus || order.status || "review required",
      order.contactInfo?.name || "",
      order.contactInfo?.email || "",
      order.contactInfo?.number || "",
      products,
      quantity,
      Number(order.subtotal) || Math.max(0, total - shipping),
      shipping,
      total,
      order.paymentReference || "",
    ].map(csvCell).join(",");
  });

  return `\uFEFF${[columns.map(csvCell).join(","), ...rows].join("\r\n")}`;
};

export const downloadCsv = (contents, filename) => {
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};