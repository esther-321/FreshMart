import { useCallback, useEffect, useState } from 'react';
import API_URL, { apiFetch } from './api';

import {
  RefreshCw,
  TrendingUp,
  ShoppingCart,
  Wallet,
  Package,
  BarChart3
} from 'lucide-react';

import './SalesReports.css';

function SalesReports({ branchId }) {
  const [summary, setSummary] = useState({
    total_revenue: 0,
    total_sales: 0,
    average_sale: 0
  });

  const [sales, setSales] = useState([]);
  const [bestSelling, setBestSelling] = useState([]);
  const [dailySales, setDailySales] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const formatMoney = (amount) =>
    `RWF ${Number(amount || 0).toLocaleString('en-US', {
      maximumFractionDigits: 2
    })}`;

  const formatDate = (date) =>
    new Date(date).toLocaleString();

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [
        summaryResponse,
        historyResponse,
        productsResponse,
        dailyResponse
      ] = await Promise.all([
        apiFetch(`${API_URL}/sales/summary?branch_id=${branchId}`),
        apiFetch(`${API_URL}/sales/history?branch_id=${branchId}`),
        apiFetch(`${API_URL}/sales/best-selling?branch_id=${branchId}`),
        apiFetch(`${API_URL}/sales/daily?branch_id=${branchId}`)
      ]);

      const responses = [
        summaryResponse,
        historyResponse,
        productsResponse,
        dailyResponse
      ];

      if (responses.some(response => !response.ok)) {
        throw new Error('Unable to retrieve sales reports.');
      }

      const [
        summaryData,
        historyData,
        productsData,
        dailyData
      ] = await Promise.all(
        responses.map(response => response.json())
      );

      if (
        !summaryData.success ||
        !historyData.success ||
        !productsData.success ||
        !dailyData.success
      ) {
        throw new Error('The server could not load all sales reports.');
      }

      setSummary(summaryData.summary);
      setSales(historyData.sales);
      setBestSelling(productsData.products);
      setDailySales(dailyData.daily_sales);

    } catch (err) {
      console.error('Sales reports error:', err);
      setError(err.message || 'Unable to load sales reports.');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    let cancelled = false;

    const startLoading = async () => {
      await Promise.resolve();

      if (!cancelled) {
        await loadReports();
      }
    };

    startLoading();

    return () => {
      cancelled = true;
    };
  }, [loadReports]);

  return (
    <div className="sales-reports">

      <div className="reports-heading">
        <div>
          <h2>Sales Performance</h2>
          <p>Monitor revenue, transactions and product performance.</p>
        </div>

        <button
          className="reports-refresh"
          onClick={loadReports}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? 'Loading...' : 'Refresh Reports'}
        </button>
      </div>

      {error && (
        <div className="reports-error">
          {error}
          <button onClick={loadReports}>Try Again</button>
        </div>
      )}

      <div className="reports-summary">

        <div className="report-card">
          <div className="report-card-top">
            <span>Total Revenue</span>
            <div className="report-icon green">
              <Wallet size={21} />
            </div>
          </div>
          <h3>{formatMoney(summary.total_revenue)}</h3>
          <p>Revenue from completed sales</p>
        </div>

        <div className="report-card">
          <div className="report-card-top">
            <span>Total Sales</span>
            <div className="report-icon blue">
              <ShoppingCart size={21} />
            </div>
          </div>
          <h3>{summary.total_sales}</h3>
          <p>Completed transactions</p>
        </div>

        <div className="report-card">
          <div className="report-card-top">
            <span>Average Sale</span>
            <div className="report-icon purple">
              <TrendingUp size={21} />
            </div>
          </div>
          <h3>{formatMoney(summary.average_sale)}</h3>
          <p>Average value per transaction</p>
        </div>

        <div className="report-card">
          <div className="report-card-top">
            <span>Best-selling Products</span>
            <div className="report-icon orange">
              <Package size={21} />
            </div>
          </div>
          <h3>{bestSelling.length}</h3>
          <p>Products in the top 10 report</p>
        </div>

      </div>

      <section className="report-panel">
        <div className="report-panel-heading">
          <div>
            <h3><BarChart3 size={19} /> Best-selling Products</h3>
            <p>Products ranked by units sold</p>
          </div>
        </div>

        {loading ? (
          <p className="report-message">Loading products...</p>
        ) : bestSelling.length === 0 ? (
          <p className="report-message">No product sales recorded yet.</p>
        ) : (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Units Sold</th>
                  <th>Total Revenue</th>
                </tr>
              </thead>
              <tbody>
                {bestSelling.map(product => (
                  <tr key={product.product_id}>
                    <td>{product.product_name}</td>
                    <td>{Number(product.units_sold)}</td>
                    <td>{formatMoney(product.total_revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="report-panel">
        <div className="report-panel-heading">
          <div>
            <h3>Daily Sales</h3>
            <p>Revenue and transactions grouped by date</p>
          </div>
        </div>

        {loading ? (
          <p className="report-message">Loading daily sales...</p>
        ) : dailySales.length === 0 ? (
          <p className="report-message">No daily sales available.</p>
        ) : (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Number of Sales</th>
                  <th>Total Revenue</th>
                </tr>
              </thead>
              <tbody>
                {dailySales.map((day, index) => (
                  <tr key={`${day.sale_day}-${index}`}>
                    <td>
                      {new Date(day.sale_day).toLocaleDateString()}
                    </td>
                    <td>{Number(day.total_sales)}</td>
                    <td>{formatMoney(day.total_revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="report-panel">
        <div className="report-panel-heading">
          <div>
            <h3>Transaction History</h3>
            <p>Latest sales transactions for this branch</p>
          </div>
        </div>

        {loading ? (
          <p className="report-message">Loading transactions...</p>
        ) : sales.length === 0 ? (
          <p className="report-message">No transactions recorded yet.</p>
        ) : (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Sale ID</th>
                  <th>Customer ID</th>
                  <th>Payment Method</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sales.map(sale => (
                  <tr key={sale.id}>
                    <td>FM-{sale.id}</td>
                    <td>{sale.customer_id || 'Walk-in'}</td>
                    <td>{sale.payment_method}</td>
                    <td>{formatDate(sale.sale_date)}</td>
                    <td>{formatMoney(sale.total_amount)}</td>
                    <td>
                      <span className={`report-status ${sale.status.toLowerCase()}`}>
                        {sale.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}

export default SalesReports;
