import { useEffect, useMemo, useState } from "react";
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { Link } from "react-router-dom";
import api, { getApiError } from "../api";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const formatCurrency = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value) || 0);
const dateOnly = (value) => String(value || "").slice(0, 10);
const isClosed = (status) => ["completed", "delivered", "cancelled"].includes(String(status || "").toLowerCase());
const displayDate = (value, options = { month: "short", day: "numeric" }) => value ? new Date(`${dateOnly(value)}T00:00:00`).toLocaleDateString("en-IN", options) : "-";

function Dashboard({ username = "Admin" }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [orderResponse, customerResponse] = await Promise.all([api.get("/orders"), api.get("/customers")]);
        if (!active) return;
        setOrders(Array.isArray(orderResponse.data) ? orderResponse.data : []);
        setCustomers(Array.isArray(customerResponse.data) ? customerResponse.data : []);
        setError("");
      } catch (err) {
        if (active) setError(getApiError(err, "Could not load dashboard data"));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    window.addEventListener("kt:data-changed", load);
    return () => { active = false; window.removeEventListener("kt:data-changed", load); };
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const metrics = useMemo(() => {
    const revenueOrders = orders.filter((order) => String(order.status || "").toLowerCase() !== "cancelled");
    const completed = orders.filter((order) => ["completed", "delivered"].includes(String(order.status || "").toLowerCase())).length;
    const pending = orders.filter((order) => !isClosed(order.status)).length;
    const revenue = revenueOrders.reduce((sum, order) => sum + (Number(order.price) || 0), 0);
    const received = orders.reduce((sum, order) => sum + (Number(order.paid_amount) || 0), 0);
    const balance = orders.reduce((sum, order) => sum + Math.max(Number(order.price || 0) - Number(order.paid_amount || 0), 0), 0);
    const upcoming = orders.filter((order) => dateOnly(order.delivery_date) >= today && !isClosed(order.status)).length;
    return { completed, pending, revenue, received, balance, upcoming };
  }, [orders, today]);

  const recentOrders = useMemo(() => [...orders].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 4), [orders]);
  const recentCustomers = useMemo(() => [...customers].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 4), [customers]);
  const upcomingOrders = useMemo(() => [...orders].filter((order) => dateOnly(order.delivery_date) >= today && !isClosed(order.status)).sort((a, b) => dateOnly(a.delivery_date).localeCompare(dateOnly(b.delivery_date))).slice(0, 4), [orders, today]);

  const monthlyData = useMemo(() => {
    const year = new Date().getFullYear();
    const labels = Array.from({ length: 12 }, (_, index) => new Date(year, index, 1).toLocaleDateString("en", { month: "short" }));
    const monthlyTotals = Array(12).fill(0);
    orders.forEach((order) => {
      const created = dateOnly(order.created_at || order.delivery_date);
      const orderYear = Number(created.slice(0, 4));
      const month = Number(created.slice(5, 7)) - 1;
      if (orderYear === year && month >= 0 && month < 12 && String(order.status || "").toLowerCase() !== "cancelled") monthlyTotals[month] += Number(order.price) || 0;
    });
    return { labels, datasets: [{ label: `${year} revenue`, data: monthlyTotals, backgroundColor: "rgba(179,141,69,.78)", hoverBackgroundColor: "#b38d45", borderRadius: 5, borderSkipped: false, maxBarThickness: 34 }] };
  }, [orders]);

  const statusCounts = useMemo(() => {
    const groups = ["Pending", "In Progress", "Ready for Delivery", "Completed", "Cancelled"];
    const values = groups.map(() => 0);
    orders.forEach((order) => {
      const status = String(order.status || "Pending").toLowerCase();
      const index = status === "cancelled" ? 4 : ["completed", "delivered"].includes(status) ? 3 : status.startsWith("ready") ? 2 : ["in progress", "trial scheduled", "ready for trial"].includes(status) ? 1 : 0;
      values[index] += 1;
    });
    return { groups, values };
  }, [orders]);
  const statusColors = ["#b38d45", "#70152d", "#625b69", "#a95054", "#d6c7ab"];
  const statusData = { labels: statusCounts.groups, datasets: [{ data: statusCounts.values, backgroundColor: statusColors, borderWidth: 0, hoverOffset: 5 }] };

  const stats = [
    { label: "Total Customers", value: customers.length, icon: "people-fill", color: "wine", trend: "Customer book" },
    { label: "Total Orders", value: orders.length, icon: "bag-fill", color: "gold", trend: "All recorded orders" },
    { label: "Pending Orders", value: metrics.pending, icon: "clock-fill", color: "wine", trend: "In the workroom" },
    { label: "Completed Orders", value: metrics.completed, icon: "check-circle-fill", color: "green", trend: "Delivered to clients" },
    { label: "Total Revenue", value: formatCurrency(metrics.revenue), icon: "cash-coin", color: "wine", trend: "Order value this year" },
    { label: "Payments Received", value: formatCurrency(metrics.received), icon: "credit-card-fill", color: "green", trend: "Recorded payments" },
    { label: "Outstanding Balance", value: formatCurrency(metrics.balance), icon: "wallet-fill", color: "orange", trend: "Remaining balances" },
    { label: "Upcoming Deliveries", value: metrics.upcoming, icon: "calendar2-week-fill", color: "teal", trend: "Open orders due ahead" }
  ];

  return <div className="dashboard-page">
    <section className="dashboard-hero"><div className="dashboard-hero-copy"><div className="hero-house"><i className="bi bi-house-door-fill"/></div><div><h1>Dashboard</h1><p>Welcome back, {username}. Here's your business overview.</p></div></div><div className="dashboard-hero-brand"><span>Karanjkar Tailors</span><small>Stitching Your Style...</small></div></section>
    {error && <div className="alert alert-danger py-2">{error}</div>}

    <section className="row g-2 g-xl-3 dashboard-stat-grid" aria-label="Business statistics">
      {stats.map((stat) => <div className="col-6 col-xl-3" key={stat.label}><article className={`dashboard-stat stat-${stat.color}`}><div className="stat-icon"><i className={`bi bi-${stat.icon}`}/></div><div className="stat-content"><span>{stat.label}</span><strong>{loading ? <span className="stat-loading"/> : stat.value}</strong><small>{stat.trend}</small></div></article></div>)}
    </section>

    <section className="dashboard-middle">
      <article className="dashboard-panel revenue-panel"><header><h2><i className="bi bi-bar-chart-fill"/> Monthly Revenue</h2><span className="year-chip">This year</span></header><div className="dashboard-chart"><Bar data={monthlyData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => formatCurrency(context.raw) } } }, scales: { x: { grid: { display: false }, ticks: { color: "#665c5f" } }, y: { beginAtZero: true, grid: { color: "rgba(87,59,48,.08)" }, ticks: { color: "#665c5f", callback: (value) => Number(value) >= 1000 ? `${Math.round(Number(value) / 1000)}k` : value } } } }} /></div></article>

      <article className="dashboard-panel status-panel"><header><h2><i className="bi bi-cart-check-fill"/> Order Status</h2></header><div className="status-content"><div className="status-chart"><Doughnut data={statusData} options={{ cutout: "68%", plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => `${context.label}: ${context.raw}` } } } }} /><div className="status-total"><strong>{orders.length}</strong><span>Orders</span></div></div><div className="status-legend">{statusCounts.groups.map((label, index) => <div key={label}><span className="legend-dot" style={{ background: statusColors[index] }}/><span>{label}</span><strong>{statusCounts.values[index]}</strong></div>)}</div></div></article>

      <article className="dashboard-panel quick-panel"><header><h2><i className="bi bi-lightning-charge-fill"/> Quick Actions</h2></header><div className="quick-action-grid"><Link to="/customers" className="quick-action wine-action"><i className="bi bi-person-plus-fill"/><span>Add Customer</span></Link><Link to="/orders" className="quick-action gold-action"><i className="bi bi-bag-plus-fill"/><span>New Order</span></Link><Link to="/measurements" className="quick-action wine-action"><i className="bi bi-rulers"/><span>Add Measurement</span></Link><Link to="/billing" className="quick-action gold-action"><i className="bi bi-receipt-cutoff"/><span>Generate Invoice</span></Link></div></article>

    </section>

    <section className="dashboard-bottom">
      <article className="dashboard-panel activity-panel"><header><h2><i className="bi bi-people-fill"/> Recent Customers</h2><Link to="/customers">View All <i className="bi bi-arrow-right"/></Link></header>{recentCustomers.map((customer) => <div className="activity-row" key={customer.id}><span className="activity-avatar">{String(customer.name || "?").slice(0,1).toUpperCase()}</span><strong>{customer.name}</strong><span className="activity-secondary">{customer.phone}</span></div>)}{!loading && !recentCustomers.length && <p className="empty-note">No customer records yet.</p>}</article>
      <article className="dashboard-panel activity-panel"><header><h2><i className="bi bi-bag-fill"/> Recent Orders</h2><Link to="/orders">View All <i className="bi bi-arrow-right"/></Link></header>{recentOrders.map((order) => <div className="activity-row order-activity" key={order.id}><strong className="order-ref">#ORD-{String(order.id).padStart(4,"0")}</strong><span className="order-customer">{order.customer_name || `Customer #${order.customer_id}`}</span><span className="order-type">{order.dress_type}</span><span className={`status-pill ${String(order.status||"pending").toLowerCase().replaceAll(" ","-")}`}>{order.status || "Pending"}</span></div>)}{!loading && !recentOrders.length && <p className="empty-note">No orders yet.</p>}</article>
      <article className="dashboard-panel activity-panel"><header><h2><i className="bi bi-calendar2-event-fill"/> Upcoming Deliveries</h2><Link to="/orders">View All <i className="bi bi-arrow-right"/></Link></header>{upcomingOrders.map((order) => <div className="activity-row delivery-activity" key={order.id}><i className="bi bi-calendar-event delivery-icon"/><strong>{displayDate(order.delivery_date,{month:"short",day:"numeric",year:"numeric"})}</strong><span className="delivery-customer">{order.customer_name || `Customer #${order.customer_id}`}</span><small>{order.status || "Pending"}</small></div>)}{!loading && !upcomingOrders.length && <p className="empty-note">No upcoming deliveries.</p>}</article>
    </section>
  </div>;
}

export default Dashboard;
