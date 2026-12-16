
import { useCallback, useEffect, useMemo, useState } from 'react';
import API_URL, { apiFetch } from './api';
import {
  Package,
  Search,
  RefreshCw,
  AlertTriangle,
  Boxes,
  Tags,
  Plus,
  X,
    Save,
  Pencil,
  Trash2
} from 'lucide-react';

import './ProductsInventory.css';

const PRODUCTS_API_URL = `${API_URL}/products`;

const initialForm = {
  product_name: '',
  sku: '',
  category: '',
  description: '',
  selling_price: '',
  cost_price: '',
  quantity: '',
  reorder_level: '10'
};

function formatCurrency(value) {
  return `RWF ${Number(value || 0).toLocaleString('en-US')}`;
}

function ProductsInventory({ branchId }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

    const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await apiFetch(
        `${PRODUCTS_API_URL}?branch_id=${branchId}`
      );

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.products)) {
        throw new Error('The server returned an unexpected response.');
      }

      setProducts(data.products);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the FreshMart API. Check that the backend is running on port 3001.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    let cancelled = false;

    const startLoading = async () => {
      await Promise.resolve();

      if (!cancelled) {
        await loadProducts();
      }
    };

    startLoading();

    return () => {
      cancelled = true;
    };
  }, [loadProducts]);
 

  const categories = useMemo(() => {
    const uniqueCategories = products
      .map((product) => product.category)
      .filter(Boolean);

    return ['All', ...new Set(uniqueCategories)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' ||
        product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const totalUnits = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0
  );

  const lowStockCount = products.filter(
    (product) => Number(product.quantity) <= Number(product.reorder_level)
  ).length;

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Open an empty form to add a new product
  const openAddForm = () => {
    setEditingProduct(null);
    setFormData(initialForm);
    setFormError('');
    setSuccessMessage('');
    setShowForm(true);
  };

  // Open the form with existing product information
  const openEditForm = (product) => {
    setEditingProduct(product);

    setFormData({
      product_name: product.product_name || '',
      sku: product.sku || '',
      category: product.category || '',
      description: product.description || '',
      selling_price: product.selling_price ?? '',
      cost_price: product.cost_price ?? '',
      quantity: product.quantity ?? 0,
      reorder_level: product.reorder_level ?? 10
    });

    setFormError('');
    setSuccessMessage('');
    setShowForm(true);
  };

  // Add a new product OR update an existing product
  const handleSubmitForm = async (event) => {
    event.preventDefault();

    setFormError('');
    setSuccessMessage('');

    try {
      setSaving(true);

      const isEditing = Boolean(editingProduct);

      const url = editingProduct
  ? `${PRODUCTS_API_URL}/${editingProduct.id}`
  : PRODUCTS_API_URL;

      const response = await apiFetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          selling_price: Number(formData.selling_price),
          cost_price: Number(formData.cost_price),
          quantity: Number(formData.quantity),
          reorder_level: Number(formData.reorder_level || 10),
         branch_id: branchId
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          (isEditing ? 'Unable to update product.' : 'Unable to add product.')
        );
      }

      setShowForm(false);
      setEditingProduct(null);
      setFormData(initialForm);

      setSuccessMessage(
        isEditing
          ? 'Product and stock updated successfully.'
          : 'Product added successfully.'
      );

      await loadProducts();

    } catch (err) {
      setFormError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the FreshMart API. Check that the backend is running.'
          : err.message
      );
    } finally {
      setSaving(false);
    }
  };
    // Deactivate a product after confirmation
  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.product_name}"?`
    );

    if (!confirmed) return;

    setError('');
    setSuccessMessage('');

    try {
      const response = await apiFetch(
  `${PRODUCTS_API_URL}/${product.id}?branch_id=${branchId}`,
  {
    method: 'DELETE'
  }
);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete product.');
      }

      setSuccessMessage('Product deleted successfully.');

      await loadProducts();
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the FreshMart API.'
          : err.message
      );
    }
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setFormData(initialForm);
    setFormError('');
  };

  return (
    <div className="inventory-page">

      <div className="inventory-heading">
        <div>
          <p className="inventory-eyebrow">STOCK CONTROL</p>
          <h2>Products & Inventory</h2>
          <p>Manage your products, prices and branch stock levels.</p>
        </div>

        <div className="inventory-heading-actions">
          <button
            className="inventory-refresh"
            onClick={loadProducts}
            disabled={loading}
          >
            <RefreshCw size={17} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>

          <button
            className="inventory-add-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="inventory-success" role="status">
          {successMessage}

          <button
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="inventory-summary">

        <div className="inventory-summary-card">
          <div className="inventory-summary-icon">
            <Package size={21} />
          </div>
          <div>
            <span>Active products</span>
            <strong>{products.length}</strong>
          </div>
        </div>

        <div className="inventory-summary-card">
          <div className="inventory-summary-icon blue">
            <Boxes size={21} />
          </div>
          <div>
            <span>Total units in stock</span>
            <strong>{totalUnits.toLocaleString('en-US')}</strong>
          </div>
        </div>

        <div className="inventory-summary-card">
          <div className="inventory-summary-icon orange">
            <AlertTriangle size={21} />
          </div>
          <div>
            <span>Low stock products</span>
            <strong>{lowStockCount}</strong>
          </div>
        </div>

        <div className="inventory-summary-card">
          <div className="inventory-summary-icon purple">
            <Tags size={21} />
          </div>
          <div>
            <span>Categories</span>
            <strong>{categories.length - 1}</strong>
          </div>
        </div>

      </div>

      <section className="inventory-table-panel">

        <div className="inventory-table-heading">
          <div>
            <h3>Product list</h3>
            <p>Products registered at FreshMart Branch 1.</p>
          </div>
        </div>

        <div className="inventory-filters">

          <div className="inventory-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search by product name or SKU..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            aria-label="Filter products by category"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'All' ? 'All categories' : category}
              </option>
            ))}
          </select>

        </div>

        {error && (
          <div className="inventory-error" role="alert">
            <AlertTriangle size={18} />
            <span>{error}</span>
            <button onClick={loadProducts}>Try again</button>
          </div>
        )}

        {loading ? (
          <div className="inventory-message">
            <RefreshCw size={22} className="inventory-spinner" />
            <p>Loading products from the database...</p>
          </div>

        ) : !error && filteredProducts.length === 0 ? (

          <div className="inventory-message">
            <Package size={30} />

            <h3>
              {products.length === 0
                ? 'No active products yet'
                : 'No matching products'}
            </h3>

            <p>
              {products.length === 0
                ? 'Your database has no active products for this branch. Use Add Product to register your first product.'
                : 'Try another search term or select a different category.'}
            </p>
          </div>

        ) : !error ? (

          <div className="inventory-table-wrapper">
            <table className="inventory-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Selling price</th>
                  <th>Quantity</th>
                  <th>Stock status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const isLowStock =
                    Number(product.quantity) <= Number(product.reorder_level);

                  return (
                    <tr key={product.id}>

                      <td>
                        <div className="inventory-product-name">
                          <div className="inventory-product-icon">
                            <Package size={18} />
                          </div>
                          <strong>{product.product_name}</strong>
                        </div>
                      </td>

                      <td>{product.sku}</td>

                      <td>{product.category || 'Uncategorized'}</td>

                      <td className="inventory-price">
                        {formatCurrency(product.selling_price)}
                      </td>

                      <td>{product.quantity}</td>

                      <td>
                        <span
                          className={`inventory-stock-status ${
                            isLowStock ? 'low-stock' : 'in-stock'
                          }`}
                        >
                          {isLowStock ? 'Low stock' : 'In stock'}
                        </span>
                      </td>

                      <td>
  <div className="inventory-action-buttons">
    <button
      type="button"
      className="inventory-edit-button"
      onClick={() => openEditForm(product)}
    >
      <Pencil size={15} />
      Edit
    </button>

    <button
      type="button"
      className="inventory-delete-button"
      onClick={() => handleDeleteProduct(product)}
    >
      <Trash2 size={15} />
      Delete
    </button>
  </div>
</td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>

        ) : null}

        {!loading && !error && products.length > 0 && (
          <div className="inventory-table-footer">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        )}

      </section>

      {showForm && (

        <div className="inventory-modal-overlay">

          <section
            className="inventory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
          >

            <div className="inventory-modal-heading">

              <div>
                <p className="inventory-eyebrow">PRODUCT MANAGEMENT</p>

                <h2 id="product-form-title">
                  {editingProduct ? 'Edit Product & Update Stock' : 'Add New Product'}
                </h2>

                <p>
                  {editingProduct
                    ? 'Update product details and stock information.'
                    : 'Enter the product details and initial stock quantity.'}
                </p>
              </div>

              <button
                className="inventory-modal-close"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={21} />
              </button>

            </div>

            {formError && (
              <div className="inventory-form-error" role="alert">
                <AlertTriangle size={17} />
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm}>

              <div className="inventory-form-grid">

                <label>
                  Product name *
                  <input
                    name="product_name"
                    value={formData.product_name}
                    onChange={handleFormChange}
                    placeholder="e.g. Fresh Milk 1L"
                    required
                  />
                </label>

                <label>
                  Product SKU *
                  <input
                    name="sku"
                    value={formData.sku}
                    onChange={handleFormChange}
                    placeholder="e.g. FM-MILK-001"
                    required
                  />
                </label>

                <label>
                  Category
                  <input
                    name="category"
                    value={formData.category}
                    onChange={handleFormChange}
                    placeholder="e.g. Dairy"
                  />
                </label>

                <label>
                  Selling price (RWF) *
                  <input
                    type="number"
                    name="selling_price"
                    value={formData.selling_price}
                    onChange={handleFormChange}
                    placeholder="e.g. 1500"
                    min="0"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  Cost price (RWF) *
                  <input
                    type="number"
                    name="cost_price"
                    value={formData.cost_price}
                    onChange={handleFormChange}
                    placeholder="e.g. 1100"
                    min="0"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  {editingProduct ? 'Current stock quantity *' : 'Initial quantity *'}
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleFormChange}
                    placeholder="e.g. 50"
                    min="0"
                    step="1"
                    required
                  />
                </label>

                <label>
                  Reorder level
                  <input
                    type="number"
                    name="reorder_level"
                    value={formData.reorder_level}
                    onChange={handleFormChange}
                    min="0"
                    step="1"
                  />
                </label>

                <label className="inventory-description-field">
                  Description
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleFormChange}
                    placeholder="Enter product description..."
                    rows="3"
                  />
                </label>

              </div>

              <div className="inventory-form-actions">

                <button
                  type="button"
                  className="inventory-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inventory-save-button"
                  disabled={saving}
                >
                  <Save size={17} />

                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Save Product'}
                </button>

              </div>

            </form>

          </section>

        </div>

      )}

    </div>
  );
}

export default ProductsInventory;
