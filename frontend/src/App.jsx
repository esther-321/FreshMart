
import { useState, useEffect } from 'react';
import API_URL, { apiFetch, setCsrfToken } from './api';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Truck,
  Users,
  ChartColumn,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  Menu
} from 'lucide-react';

import './App.css';
import ProductsInventory from './ProductsInventory';
import POS from './POS';
import SuppliersOrders from './SuppliersOrders';
import Customers from './Customers';
import SalesReports from './SalesReports';
import Login from './Login';
import SettingsPage from './Settings';
const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Point of Sale', icon: ShoppingCart },
  { name: 'Products & Inventory', icon: Package },
  { name: 'Suppliers & Orders', icon: Truck },
  { name: 'Customers', icon: Users },
  { name: 'Sales Reports', icon: ChartColumn }
];



function App() {
  const [activePage, setActivePage] = useState('Dashboard');
const [user, setUser] = useState(null);
const [authLoading, setAuthLoading] = useState(true);
const handleLogout = async () => {
  try {
    const response = await apiFetch(`${API_URL}/auth/logout`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error('Logout failed.');
    }

    setCsrfToken(null);
    setUser(null);
  } catch (error) {
    console.error('Logout error:', error);
  }
};

  const [sidebarOpen, setSidebarOpen] = useState(false);
 const [branches, setBranches] = useState([]);
const [selectedBranch, setSelectedBranch] = useState(null);
const [branchesLoading, setBranchesLoading] = useState(true);
const [branchesError, setBranchesError] = useState('');
const [dashboardSummary, setDashboardSummary] = useState({
  total_revenue: 0,
  total_sales: 0,
  total_products: 0,
  low_stock_products: 0
});

const [dashboardLoading, setDashboardLoading] = useState(true);
const [lowStockProducts, setLowStockProducts] = useState([]);
const [recentTransactions, setRecentTransactions] = useState([]);
const [dailySales, setDailySales] = useState([]);
useEffect(() => {
  let cancelled = false;

  const checkSession = async () => {
    try {
      const csrfResponse = await fetch(`${API_URL}/auth/csrf-token`, {
        credentials: 'include'
      });

      const csrfData = await csrfResponse.json();

      if (!csrfResponse.ok) {
        throw new Error('Unable to initialize secure session.');
      }

      setCsrfToken(csrfData.csrfToken);

      const meResponse = await apiFetch(`${API_URL}/auth/me`);

      if (meResponse.ok) {
        const meData = await meResponse.json();

        if (!cancelled) {
          setUser(meData.user);
        }
      }
    } catch (error) {
      console.error('Session verification error:', error);
    } finally {
      if (!cancelled) {
        setAuthLoading(false);
      }
    }
  };

  checkSession();

  return () => {
    cancelled = true;
  };
}, []);
useEffect(() => {
  if (!user) return;

  let cancelled = false;

  const loadBranches = async () => {
    setBranchesLoading(true);
    setBranchesError('');

    try {
      const response = await apiFetch(`${API_URL}/branches`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load branches.');
      }

      if (!cancelled) {
        const activeBranches = data.branches.filter(
          (branch) => branch.is_active
        );

        setBranches(data.branches);

        if (activeBranches.length === 0) {
          setSelectedBranch(null);
          setBranchesError('No active branches are available.');
        } else {
          setSelectedBranch((current) => {
            if (
              current &&
              activeBranches.some((branch) => branch.id === current.id)
            ) {
              return activeBranches.find(
                (branch) => branch.id === current.id
              );
            }

            return activeBranches[0];
          });
        }
      }
    } catch (error) {
      if (!cancelled) {
        setBranchesError(error.message);
      }
    } finally {
      if (!cancelled) {
        setBranchesLoading(false);
      }
    }
  };

  loadBranches();

  return () => {
    cancelled = true;
  };
}, [user]);
const salesData = dailySales
  .slice(0, 7)
  .reverse()
  .map((item) => ({
    day: new Date(item.sale_day).toLocaleDateString('en-US', {
      weekday: 'short'
    }),
    revenue: Number(item.total_revenue)
  }));

const maxSalesRevenue = Math.max(
  ...salesData.map((item) => item.revenue),
  1
);

useEffect(() => {
 if (!user || !selectedBranch) return;
  const loadDashboard = async () => {
    setDashboardLoading(true);

    try {
      const [summaryResponse, stockResponse, transactionsResponse, dailySalesResponse] =
  await Promise.all([
    apiFetch(`${API_URL}/dashboard/summary?branch_id=${selectedBranch.id}`),
apiFetch(`${API_URL}/dashboard/low-stock?branch_id=${selectedBranch.id}`),
apiFetch(`${API_URL}/dashboard/recent-transactions?branch_id=${selectedBranch.id}`),
apiFetch(`${API_URL}/sales/daily?branch_id=${selectedBranch.id}`)
  ]);

if (
  !summaryResponse.ok ||
  !stockResponse.ok ||
  !transactionsResponse.ok ||
  !dailySalesResponse.ok
) {
        throw new Error('Unable to load dashboard data.');
      }

      const summaryData = await summaryResponse.json();
      const stockData = await stockResponse.json();
      const transactionsData = await transactionsResponse.json();
const dailySalesData = await dailySalesResponse.json();
      if (summaryData.success) {
        setDashboardSummary(summaryData.summary);
      }

      if (stockData.success) {
        setLowStockProducts(stockData.products);
      }

      if (transactionsData.success) {
        setRecentTransactions(transactionsData.transactions);
      }
      if (dailySalesData.success) {
  setDailySales(dailySalesData.daily_sales);
}
    } catch (error) {
      console.error('Dashboard loading error:', error);
    } finally {
      setDashboardLoading(false);
    }
  };

  loadDashboard();
}, [selectedBranch, user]);

const formatMoney = (amount) =>
  `RWF ${Number(amount || 0).toLocaleString('en-US')}`;
if (authLoading) {
  return (
    <div className="auth-loading">
      Checking administrator session...
    </div>
  );
}

if (!user) {
  return <Login onLogin={setUser} />;
}
  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">F</div>
          <div>
            <h2>FreshMart</h2>
            <span>SUPERMARKET MANAGEMENT</span>
          </div>
        </div>

{branchesLoading ? (
  <div className="branch-selector">
    Loading branches...
  </div>
) : branchesError ? (
  <div className="branch-selector">
    {branchesError}
  </div>
) : selectedBranch ? (
  <div className="branch-selector">
    <span className="branch-icon">B{selectedBranch.id}</span>

    <div>
      <small>Current branch</small>
      <strong>{selectedBranch.branch_name}</strong>
    </div>

    <select
      value={selectedBranch.id}
      onChange={(e) => {
        const branch = branches.find(
          (item) =>
            item.id === Number(e.target.value) && item.is_active
        );

        if (branch) {
          setSelectedBranch(branch);
        }
      }}
    >
      {branches
        .filter((branch) => branch.is_active)
        .map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.branch_name}
          </option>
        ))}
    </select>

    <ChevronDown size={16} />
  </div>
) : (
  <div className="branch-selector">
    No active branches available.
  </div>
)}

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? 'active' : ''}`}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${activePage === 'Settings' ? 'active' : ''}`}
            onClick={() => {
              setActivePage('Settings');
              setSidebarOpen(false);
            }}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="sidebar-user">
  <div className="avatar">
    {user.email.slice(0, 2).toUpperCase()}
  </div>
  <div className="user-details">
    <strong>{user.email}</strong>
    <span>{user.role}</span>
  </div>
  <MoreHorizontal size={20} />
</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="breadcrumb">Pages / {activePage}</span>
              <h1>{activePage}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={18} />
              <input type="text" placeholder="Search anything..." />
              <span>⌘ K</span>
            </div>

            <button className="notification-button">
              <Bell size={20} />
              <i></i>
            </button>

            <div className="profile">
  <div className="avatar">
    {user.email.slice(0, 2).toUpperCase()}
  </div>
  <div className="profile-text">
    <strong>{user.email}</strong>
    <span>{user.role}</span>
  </div>
  <ChevronDown size={16} />
</div>

<button
  className="logout-button"
  onClick={handleLogout}
>
  Log out
</button>
          </div>
        </header>

        <section className="dashboard-content">

          {activePage === 'Dashboard' ? (
            <>
              <div className="welcome-row">
                <div>
                  <h2>
                    {new Date().getHours() < 12
                      ? 'Good morning'
                      : new Date().getHours() < 17
                        ? 'Good afternoon'
                        : 'Good evening'}, Admin 👋
                  </h2>
                  <p>Here is what's happening with your supermarket today.</p>
                </div>

                <button className="date-button">
                  <span>12 December 2026</span>
                  <ChevronDown size={16} />
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Revenue</span>
                    <div className="stat-icon green">
                      <ChartColumn size={20} />
                    </div>
                  </div>
                 <h3>
  {dashboardLoading ? 'Loading...' : formatMoney(dashboardSummary.total_revenue)}
</h3>
                  <div className="stat-footer positive">
                    <ArrowUpRight size={16} />
                    <strong>12.8%</strong>
                    <span>vs last week</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Sales</span>
                    <div className="stat-icon blue">
                      <ShoppingCart size={20} />
                    </div>
                  </div>
                  <h3>
  {dashboardLoading ? 'Loading...' : dashboardSummary.total_sales.toLocaleString()}
</h3>
                  <div className="stat-footer positive">
                    <ArrowUpRight size={16} />
                    <strong>8.2%</strong>
                    <span>vs last week</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                   <span>Active Products</span>
                    <div className="stat-icon orange">
                      <Package size={20} />
                    </div>
                  </div>
                 <h3>
  {dashboardLoading ? 'Loading...' : dashboardSummary.total_products.toLocaleString()}
</h3>
                  <div className="stat-footer negative">
                    <ArrowDownRight size={16} />
                    <strong>3.1%</strong>
                    <span>vs last week</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Active Customers</span>
                    <div className="stat-icon purple">
                      <Users size={20} />
                    </div>
                  </div>
                  <h3>
  {dashboardLoading ? 'Loading...' : dashboardSummary.active_customers.toLocaleString()}
</h3>
                  <div className="stat-footer positive">
                    <ArrowUpRight size={16} />
                    <strong>6.4%</strong>
                    <span>vs last week</span>
                  </div>
                </div>
              </div>

              <div className="dashboard-grid">
                <section className="panel sales-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Sales Overview</h3>
                      <p>Monitor your revenue throughout the week</p>
                    </div>
                    <button className="period-button">
                      This week <ChevronDown size={15} />
                    </button>
                  </div>

                  <div className="chart-summary">
                    <strong>
  RWF {salesData.reduce((total, item) => total + item.revenue, 0).toLocaleString('en-US')}
</strong>
                    <span className="positive">
                      <ArrowUpRight size={15} /> 12.8%
                    </span>
                  </div>

                  <div className="sales-chart">
                    <div className="chart-labels">
                      <span>2.5M</span>
                      <span>2.0M</span>
                      <span>1.5M</span>
                      <span>1.0M</span>
                      <span>0</span>
                    </div>

                    <div className="chart-area">
                      <div className="chart-grid-lines">
                        <i></i><i></i><i></i><i></i><i></i>
                      </div>

                      <div className="bars">
                        {salesData.map((item) => (
                          <div className="bar-column" key={item.day}>
                            <div className="bar-track">
                              <div
                                className="bar"
                                style={{
  height: `${(item.revenue / maxSalesRevenue) * 100}%`
}}
                              ></div>
                            </div>
                            <span>{item.day}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="panel stock-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Low Stock Alerts</h3>
                      <p>Products that need restocking</p>
                    </div>
                    <span className="alert-count">
  {dashboardLoading ? 'Loading...' : `${dashboardSummary.low_stock_products} items`}
</span>
                  </div>
<div className="stock-list">
  {dashboardLoading ? (
    <p>Loading stock information...</p>
  ) : lowStockProducts.length === 0 ? (
    <p>No low-stock products. Inventory levels are healthy.</p>
  ) : (
    lowStockProducts.map((item) => (
      <div className="stock-item" key={item.id}>
        <div className="product-placeholder">
          <Package size={20} />
        </div>

        <div className="stock-info">
          <strong>{item.product_name}</strong>
          <span>{item.category || 'Uncategorized'}</span>
        </div>

        <div className="stock-quantity">
          <strong>{item.quantity} left</strong>
          <span className={Number(item.quantity) === 0 ? 'critical' : 'low'}>
            {Number(item.quantity) === 0 ? 'Critical' : 'Low stock'}
          </span>
        </div>
      </div>
    ))
  )}
</div>

                  <button
                    className="view-all-button"
                    onClick={() => setActivePage('Products & Inventory')}
                  >
                    View all inventory <ArrowUpRight size={16} />
                  </button>
                </section>
              </div>

              <section className="panel transactions-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Transactions</h3>
                    <p>Latest sales recorded in your branch</p>
                  </div>

                  <button
                    className="view-all-button"
                    onClick={() => setActivePage('Point of Sale')}
                  >
                    View all transactions <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Transaction ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
  {dashboardLoading ? (
    <tr>
      <td colSpan="6">Loading transactions...</td>
    </tr>
  ) : recentTransactions.length === 0 ? (
    <tr>
      <td colSpan="6">No recent transactions found.</td>
    </tr>
  ) : (
    recentTransactions.map((item) => (
      <tr key={item.id}>
        <td className="transaction-id">#{item.id}</td>

        <td>
          {item.customer_id ? `Customer #${item.customer_id}` : 'Walk-in'}
        </td>

        <td>{new Date(item.sale_date).toLocaleString()}</td>

        <td className="amount">{formatMoney(item.total_amount)}</td>

        <td>
          <span className={`status ${item.status.toLowerCase()}`}>
            {item.status}
          </span>
        </td>

        <td>
          <button className="more-button">
            <MoreHorizontal size={19} />
          </button>
        </td>
      </tr>
    ))
  )}
</tbody>
                  </table>
                </div>
              </section>
            </>
          ) : activePage === 'Products & Inventory' ? (
 <ProductsInventory branchId={selectedBranch.id} />
) : activePage === 'Point of Sale' ? (
  <POS branchId={selectedBranch.id} />
) : activePage === 'Suppliers & Orders' ? (
  <SuppliersOrders branchId={selectedBranch.id} />
) : activePage === 'Customers' ? (
  <Customers branchId={selectedBranch.id} />
) : activePage === 'Sales Reports' ? (
  <SalesReports branchId={selectedBranch.id} />
) : activePage === 'Settings' ? (
 <SettingsPage user={user} />
) : (
  <section className="panel coming-soon">
              <div className="coming-icon">
                <Package size={30} />
              </div>
              <h3>{activePage}</h3>
              <p>This module will be implemented in the next development stage.</p>
              <button
                className="primary-button"
                onClick={() => setActivePage('Dashboard')}
              >
                <LayoutDashboard size={17} /> Back to Dashboard
              </button>
            </section>
          )}

        </section>
      </main>
    </div>
  );
}

export default App;
