
import { useCallback, useEffect, useMemo, useState } from 'react';
import API_URL, { apiFetch } from './api';
import {
  Truck,
  Search,
  RefreshCw,
  Plus,
  X,
  Save,
    AlertTriangle,
  ShoppingCart,
  Package,
  ClipboardList,
  CheckCircle,
  Ban
} from 'lucide-react';

import './SuppliersOrders.css';



const initialSupplierForm = {
  supplier_name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: ''
};

const emptyOrderItem = {
  product_id: '',
  quantity: 1,
  unit_cost: ''
};

function SuppliersOrders({ branchId }) {
  
    const branchName = {
    1: 'Branch 1 · Gisozi',
    2: 'Branch 2 · Kimironko',
    3: 'Branch 3 · Downtown City'
  }[branchId] || `Branch ${branchId}`;
  // Supplier information
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierSearch, setSupplierSearch] = useState('');

  // Supplier registration form
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [supplierForm, setSupplierForm] = useState(initialSupplierForm);
  const [savingSupplier, setSavingSupplier] = useState(false);
  const [supplierFormError, setSupplierFormError] = useState('');

  // Products and purchase orders
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Purchase order form
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderSupplierId, setOrderSupplierId] = useState('');
  const [orderItems, setOrderItems] = useState([emptyOrderItem]);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderFormError, setOrderFormError] = useState('');

  // General messages
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Load suppliers
  const loadSuppliers = useCallback(async () => {
    try {
      setLoadingSuppliers(true);

      const response = await apiFetch(`${API_URL}/suppliers`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load suppliers.');
      }

      setSuppliers(data.suppliers || []);
    } catch (err) {
      setError(err.message || 'Unable to load suppliers.');
    } finally {
      setLoadingSuppliers(false);
    }
  }, []);
  // Load products for the selected branch
  const loadProducts = useCallback(async () => {
    try {
      const response = await apiFetch(
        `${API_URL}/products?branch_id=${branchId}`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load products.');
      }

      setProducts(
        (data.products || []).filter((product) => product.is_active)
      );
    } catch (err) {
      setError(err.message || 'Unable to load products.');
    }
  }, [branchId]);
  // Load purchase orders for the selected branch
  const loadOrders = useCallback(async () => {
    try {
      setLoadingOrders(true);

      const response = await apiFetch(
        `${API_URL}/orders?branch_id=${branchId}`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load purchase orders.');
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || 'Unable to load purchase orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, [branchId]);
  // Load all information when the page opens
  const refreshAll = useCallback(async () => {
    setError('');
    await Promise.all([
      loadSuppliers(),
      loadProducts(),
      loadOrders()
    ]);
  }, [loadSuppliers, loadProducts, loadOrders]);

    useEffect(() => {
    let cancelled = false;

    const startLoading = async () => {
      await Promise.resolve();

      if (!cancelled) {
        await refreshAll();
      }
    };

    startLoading();

    return () => {
      cancelled = true;
    };
  }, [refreshAll]);

  // Supplier form fields
  const handleSupplierChange = (event) => {
    const { name, value } = event.target;

    setSupplierForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Register a supplier
  const handleSubmitSupplier = async (event) => {
    event.preventDefault();
    setSupplierFormError('');

    try {
      setSavingSupplier(true);

      const response = await apiFetch(`${API_URL}/suppliers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supplierForm)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to register supplier.');
      }

      setShowSupplierForm(false);
      setSupplierForm(initialSupplierForm);
      setSuccessMessage('Supplier registered successfully.');
      await loadSuppliers();
    } catch (err) {
      setSupplierFormError(err.message);
    } finally {
      setSavingSupplier(false);
    }
  };

  // Open supplier form
  const openSupplierForm = () => {
    setSupplierForm(initialSupplierForm);
    setSupplierFormError('');
    setShowSupplierForm(true);
  };

  // Close supplier form
  const closeSupplierForm = () => {
    if (savingSupplier) return;
    setShowSupplierForm(false);
    setSupplierFormError('');
  };

  // Add another product to an order
  const addOrderItem = () => {
    setOrderItems((previous) => [
      ...previous,
      { ...emptyOrderItem }
    ]);
  };

  // Remove a product row
  const removeOrderItem = (index) => {
    setOrderItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  // Update a product row
  const updateOrderItem = (index, field, value) => {
    setOrderItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // Calculate the order total
  const orderTotal = useMemo(() => {
    return orderItems.reduce((total, item) => {
      return total +
        (Number(item.quantity) || 0) *
        (Number(item.unit_cost) || 0);
    }, 0);
  }, [orderItems]);

  // Open purchase order form
  const openOrderForm = () => {
    setOrderSupplierId('');
    setOrderItems([{ ...emptyOrderItem }]);
    setOrderFormError('');
    setShowOrderForm(true);
  };

  // Close purchase order form
  const closeOrderForm = () => {
    if (savingOrder) return;
    setShowOrderForm(false);
    setOrderFormError('');
  };

  // Save a purchase order
  const handleSubmitOrder = async (event) => {
    event.preventDefault();
    setOrderFormError('');

    if (!orderSupplierId) {
      setOrderFormError('Please select a supplier.');
      return;
    }

    if (orderItems.length === 0) {
      setOrderFormError('Add at least one product.');
      return;
    }

    const productIds = orderItems.map((item) => item.product_id);

    if (productIds.some((id) => !id)) {
      setOrderFormError('Please select a product for every row.');
      return;
    }

    if (new Set(productIds).size !== productIds.length) {
      setOrderFormError('A product can only appear once in an order.');
      return;
    }

    const validItems = orderItems.every((item) => {
      return (
        Number.isInteger(Number(item.quantity)) &&
        Number(item.quantity) > 0 &&
        item.unit_cost !== '' &&
        Number.isFinite(Number(item.unit_cost)) &&
        Number(item.unit_cost) >= 0
      );
    });

    if (!validItems) {
      setOrderFormError(
        'Enter a positive whole-number quantity and a valid unit cost.'
      );
      return;
    }

    try {
      setSavingOrder(true);

      const payload = {
        branch_id: branchId,
        supplier_id: Number(orderSupplierId),
        items: orderItems.map((item) => ({
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
          unit_cost: Number(item.unit_cost)
        }))
      };

      const response = await apiFetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to create purchase order.');
      }

      setShowOrderForm(false);
      setSuccessMessage('Purchase order created successfully.');
      await loadOrders();
    } catch (err) {
      setOrderFormError(err.message);
    } finally {
      setSavingOrder(false);
    }
  };

  // Change a purchase order status
  const updateOrderStatus = async (orderId, status) => {
    const confirmationMessages = {
      APPROVED: 'Approve this purchase order?',
      RECEIVED: 'Confirm that the goods have actually arrived? Receiving this order will increase inventory.',
      CANCELLED: 'Cancel this purchase order?'
    };

    if (!window.confirm(confirmationMessages[status])) {
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      setError('');
      setSuccessMessage('');

      const response = await apiFetch(
        `${API_URL}/orders/${orderId}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update order status.');
      }

      setSuccessMessage(`Order #${orderId} updated to ${status}.`);
      await Promise.all([loadOrders(), loadProducts()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Search suppliers
  const filteredSuppliers = suppliers.filter((supplier) => {
    const search = supplierSearch.toLowerCase();

    return (
      supplier.supplier_name?.toLowerCase().includes(search) ||
      supplier.contact_person?.toLowerCase().includes(search) ||
      supplier.phone?.toLowerCase().includes(search) ||
      supplier.email?.toLowerCase().includes(search)
    );
  });

  // Summary values
  const pendingOrders = orders.filter(
    (order) => order.status === 'PENDING'
  ).length;

  const receivedOrders = orders.filter(
    (order) => order.status === 'RECEIVED'
  ).length;

  const formatMoney = (amount) =>
    `RWF ${Number(amount || 0).toLocaleString()}`;

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="suppliers-page">

      <div className="suppliers-heading">
        <div>
          <p className="suppliers-eyebrow">SUPPLIER MANAGEMENT</p>
          <h2>Suppliers & Orders</h2>
          <p>Manage suppliers and monitor purchase orders.</p>
        </div>

        <div className="suppliers-heading-actions">
          <button
            className="suppliers-refresh"
            onClick={refreshAll}
            disabled={loadingSuppliers || loadingOrders}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="suppliers-add-button"
            onClick={openSupplierForm}
          >
            <Plus size={18} />
            Add Supplier
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="suppliers-success" role="status">
          {successMessage}
          <button
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="suppliers-error" role="alert">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button onClick={refreshAll}>Try again</button>
        </div>
      )}

      {/* Summary cards */}
      <div className="suppliers-summary">

        <div className="suppliers-summary-card">
          <div className="suppliers-summary-icon">
            <Truck size={21} />
          </div>
          <div>
            <span>Total suppliers</span>
            <strong>{suppliers.length}</strong>
          </div>
        </div>

        <div className="suppliers-summary-card">
          <div className="suppliers-summary-icon blue">
            <ClipboardList size={21} />
          </div>
          <div>
            <span>Total purchase orders</span>
            <strong>{orders.length}</strong>
          </div>
        </div>

        <div className="suppliers-summary-card">
          <div className="suppliers-summary-icon">
            <Package size={21} />
          </div>
          <div>
            <span>Pending orders</span>
            <strong>{pendingOrders}</strong>
          </div>
        </div>

        <div className="suppliers-summary-card">
          <div className="suppliers-summary-icon blue">
            <CheckCircle size={21} />
          </div>
          <div>
            <span>Received orders</span>
            <strong>{receivedOrders}</strong>
          </div>
        </div>

      </div>

      {/* Supplier list */}
      <section className="suppliers-table-panel">

        <div className="suppliers-table-heading">
          <div>
            <h3>Supplier list</h3>
            <p>Businesses that supply products to FreshMart.</p>
          </div>
        </div>

        <div className="suppliers-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search supplier, contact, phone or email..."
            value={supplierSearch}
            onChange={(event) => setSupplierSearch(event.target.value)}
          />
        </div>

        {loadingSuppliers ? (
          <div className="suppliers-message">
            <RefreshCw size={22} />
            <p>Loading suppliers...</p>
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="suppliers-message">
            <Truck size={30} />
            <h3>No suppliers found</h3>
            <p>
              {suppliers.length === 0
                ? 'Register your first supplier using Add Supplier.'
                : 'Try another search term.'}
            </p>
          </div>
        ) : (
          <div className="suppliers-table-wrapper">
            <table className="suppliers-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact person</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Address</th>
                </tr>
              </thead>

              <tbody>
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td>
                      <div className="supplier-name">
                        <div className="supplier-icon">
                          <Truck size={18} />
                        </div>
                        <strong>{supplier.supplier_name}</strong>
                      </div>
                    </td>
                    <td>{supplier.contact_person || '—'}</td>
                    <td>{supplier.phone || '—'}</td>
                    <td>{supplier.email || '—'}</td>
                    <td>{supplier.address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loadingSuppliers && suppliers.length > 0 && (
          <div className="suppliers-table-footer">
            Showing {filteredSuppliers.length} of {suppliers.length} suppliers
          </div>
        )}

      </section>

      {/* Purchase orders */}
      <section className="suppliers-table-panel">

        <div className="suppliers-table-heading">
          <div>
            <h3>Purchase orders</h3>
            <p>Track orders placed with your suppliers.</p>
          </div>

          <button
            className="suppliers-add-button"
            onClick={openOrderForm}
            disabled={suppliers.length === 0 || products.length === 0}
            title={
              suppliers.length === 0
                ? 'Register a supplier first'
                : products.length === 0
                  ? 'No active products available'
                  : 'Create purchase order'
            }
          >
            <Plus size={17} />
            New Purchase Order
          </button>
        </div>

        {loadingOrders ? (
          <div className="suppliers-message">
            <RefreshCw size={22} />
            <p>Loading purchase orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="suppliers-message">
            <ShoppingCart size={30} />
            <h3>No purchase orders yet</h3>
            <p>Create a purchase order when you need to buy stock.</p>
          </div>
        ) : (
          <div className="suppliers-table-wrapper">
            <table className="suppliers-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Supplier</th>
                  <th>Date</th>
                  <th>Products</th>
                  <th>Total amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.id}</strong></td>
                    <td>{order.supplier_name || '—'}</td>
                    <td>{formatDate(order.order_date)}</td>
                    <td>
                      <div className="order-products-list">
                        {(order.items || []).map((item, index) => (
                          <span key={`${order.id}-${item.product_id || index}`}>
                            {item.product_name} × {item.quantity}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <strong>{formatMoney(order.total_amount)}</strong>
                    </td>
                    <td>
                      <span className={`order-status status-${order.status?.toLowerCase()}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <div className="order-actions">
                        {order.status === 'PENDING' && (
                          <button
                            className="order-action-button approve"
                            disabled={updatingOrderId === order.id}
                            onClick={() => updateOrderStatus(order.id, 'APPROVED')}
                          >
                            Approve
                          </button>
                        )}

                        {order.status === 'APPROVED' && (
                          <button
                            className="order-action-button receive"
                            disabled={updatingOrderId === order.id}
                            onClick={() => updateOrderStatus(order.id, 'RECEIVED')}
                          >
                            Receive
                          </button>
                        )}

                        {(order.status === 'PENDING' ||
                          order.status === 'APPROVED') && (
                          <button
                            className="order-action-button cancel"
                            disabled={updatingOrderId === order.id}
                            onClick={() => updateOrderStatus(order.id, 'CANCELLED')}
                          >
                            Cancel
                          </button>
                        )}

                        {updatingOrderId === order.id && (
                          <span className="order-updating">Updating...</span>
                        )}

                        {order.status === 'RECEIVED' && (
                          <span className="order-complete">
                            <CheckCircle size={15} /> Completed
                          </span>
                        )}

                        {order.status === 'CANCELLED' && (
                          <span className="order-complete">
                            <Ban size={15} /> Cancelled
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {/* Supplier registration modal */}
      {showSupplierForm && (
        <div className="suppliers-modal-overlay">
          <section className="suppliers-modal" role="dialog" aria-modal="true">
            <div className="suppliers-modal-heading">
              <div>
                <p className="suppliers-eyebrow">SUPPLIER MANAGEMENT</p>
                <h2>Register New Supplier</h2>
                <p>Enter the supplier's business and contact information.</p>
              </div>

              <button
                className="suppliers-modal-close"
                onClick={closeSupplierForm}
                disabled={savingSupplier}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            {supplierFormError && (
              <div className="suppliers-form-error" role="alert">
                <AlertTriangle size={17} />
                {supplierFormError}
              </div>
            )}

            <form onSubmit={handleSubmitSupplier}>
              <div className="suppliers-form-grid">
                <label>
                  Supplier name *
                  <input
                    name="supplier_name"
                    value={supplierForm.supplier_name}
                    onChange={handleSupplierChange}
                    placeholder="e.g. Kigali Food Distributors"
                    required
                  />
                </label>

                <label>
                  Contact person
                  <input
                    name="contact_person"
                    value={supplierForm.contact_person}
                    onChange={handleSupplierChange}
                    placeholder="e.g. Jean"
                  />
                </label>

                <label>
                  Phone number
                  <input
                    type="tel"
                    name="phone"
                    value={supplierForm.phone}
                    onChange={handleSupplierChange}
                    placeholder="e.g. 0780000000"
                  />
                </label>

                <label>
                  Email address
                  <input
                    type="email"
                    name="email"
                    value={supplierForm.email}
                    onChange={handleSupplierChange}
                    placeholder="e.g. supplier@example.com"
                  />
                </label>

                <label className="suppliers-address-field">
                  Physical address
                  <textarea
                    name="address"
                    value={supplierForm.address}
                    onChange={handleSupplierChange}
                    placeholder="Enter supplier's address..."
                    rows="3"
                  />
                </label>
              </div>

              <div className="suppliers-form-actions">
                <button
                  type="button"
                  className="suppliers-cancel-button"
                  onClick={closeSupplierForm}
                  disabled={savingSupplier}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="suppliers-save-button"
                  disabled={savingSupplier}
                >
                  <Save size={17} />
                  {savingSupplier ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* New purchase order modal */}
      {showOrderForm && (
        <div className="suppliers-modal-overlay">
          <section
            className="suppliers-modal order-modal"
            role="dialog"
            aria-modal="true"
          >
            <div className="suppliers-modal-heading">
              <div>
                <p className="suppliers-eyebrow">PURCHASE MANAGEMENT</p>
                <h2>Create Purchase Order</h2>
                <p>Select a supplier and the products you want to order.</p>
              </div>

              <button
                className="suppliers-modal-close"
                onClick={closeOrderForm}
                disabled={savingOrder}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            {orderFormError && (
              <div className="suppliers-form-error" role="alert">
                <AlertTriangle size={17} />
                {orderFormError}
              </div>
            )}

            <form onSubmit={handleSubmitOrder}>
              <div className="order-form-content">

                <label className="order-field">
                  Supplier *
                  <select
                    value={orderSupplierId}
                    onChange={(event) => setOrderSupplierId(event.target.value)}
                    required
                  >
                    <option value="">Select a supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.supplier_name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="order-branch-information">
                 <strong>Delivery branch:</strong> FreshMart {branchName}
                </div>

                <div className="order-items-heading">
                  <div>
                    <h3>Products to order</h3>
                    <p>Add products, quantities and supplier unit costs.</p>
                  </div>

                  <button
                    type="button"
                    className="order-add-item-button"
                    onClick={addOrderItem}
                  >
                    <Plus size={16} /> Add product
                  </button>
                </div>

                {orderItems.map((item, index) => (
                  <div className="order-item-row" key={index}>
                    <label>
                      Product *
                      <select
                        value={item.product_id}
                        onChange={(event) =>
                          updateOrderItem(index, 'product_id', event.target.value)
                        }
                        required
                      >
                        <option value="">Select product</option>
                        {products
                          .filter((product) =>
                            !orderItems.some(
                              (other, otherIndex) =>
                                otherIndex !== index &&
                                String(other.product_id) === String(product.id)
                            )
                          )
                          .map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.product_name}
                            </option>
                          ))}
                      </select>
                    </label>

                    <label>
                      Quantity *
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(event) =>
                          updateOrderItem(index, 'quantity', event.target.value)
                        }
                        required
                      />
                    </label>

                    <label>
                      Unit cost (RWF) *
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_cost}
                        onChange={(event) =>
                          updateOrderItem(index, 'unit_cost', event.target.value)
                        }
                        placeholder="e.g. 2500"
                        required
                      />
                    </label>

                    <button
                      type="button"
                      className="order-remove-item-button"
                      onClick={() => removeOrderItem(index)}
                      disabled={orderItems.length === 1}
                      title="Remove product"
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}

                <div className="order-total">
                  <span>Estimated order total</span>
                  <strong>{formatMoney(orderTotal)}</strong>
                </div>

                <p className="order-note">
                  The order will be saved with PENDING status.
                  Inventory changes only when an approved order is received.
                </p>

              </div>

              <div className="suppliers-form-actions">
                <button
                  type="button"
                  className="suppliers-cancel-button"
                  onClick={closeOrderForm}
                  disabled={savingOrder}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="suppliers-save-button"
                  disabled={savingOrder}
                >
                  <Save size={17} />
                  {savingOrder ? 'Creating...' : 'Create Purchase Order'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

    </div>
  );
}

export default SuppliersOrders;
