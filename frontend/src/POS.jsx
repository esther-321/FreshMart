
import { useCallback, useEffect, useState } from 'react';
import API_URL, { apiFetch } from './api';
import {
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    Search,
    CreditCard,
    Banknote,
    Smartphone,
    CheckCircle,
    Package,
    User,
    UserPlus,
    X
} from 'lucide-react';

import './POS.css';



function POS({ branchId }) {
        const branchNames = {
        1: 'Branch 1 · Gisozi',
        2: 'Branch 2 · Kimironko',
        3: 'Branch 3 · Downtown City'
    };

    const currentBranchName = branchNames[branchId] || 'Unknown Branch';
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [search, setSearch] = useState('');

    // Customer states
    const [customerSearch, setCustomerSearch] = useState('');
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [showCustomerForm, setShowCustomerForm] = useState(false);
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerLoading, setCustomerLoading] = useState(false);

    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [lastSale, setLastSale] = useState(null);

    

       // Load products for the selected branch
    const loadProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await apiFetch(
                `${API_URL}/products?branch_id=${branchId}`
            );

            if (!response.ok) {
                throw new Error('Unable to load products.');
            }

            const data = await response.json();
            setProducts(data.products || []);
        } catch (err) {
            setError(err.message);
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
    // Search customers
    const searchCustomers = async (value) => {
        setCustomerSearch(value);
        setSelectedCustomer(null);

        if (!value.trim()) {
            setCustomers([]);
            return;
        }

        try {
            setCustomerLoading(true);

            const response = await apiFetch(
                `${API_URL}/customers?search=${encodeURIComponent(value)}`
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Unable to search customers.');
            }

            setCustomers(data.customers || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setCustomerLoading(false);
        }
    };

    // Select an existing customer
    const selectCustomer = (customer) => {
        setSelectedCustomer(customer);
        setCustomerSearch('');
        setCustomers([]);
        setError('');
        setSuccess('');
    };

    // Clear selected customer
    const clearCustomer = () => {
        setSelectedCustomer(null);
        setCustomerSearch('');
        setCustomers([]);
    };

    // Register a new customer
    const registerCustomer = async (e) => {
        e.preventDefault();

        if (!customerName.trim()) {
            setError('Customer full name is required.');
            return;
        }

        try {
            setCustomerLoading(true);
            setError('');

            const response = await apiFetch(`${API_URL}/customers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
    full_name: customerName,
    phone: customerPhone,
    email: customerEmail,
    registered_branch_id: branchId
})
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Customer registration failed.');
            }

            setSelectedCustomer(data.customer);
            setCustomerName('');
            setCustomerPhone('');
            setCustomerEmail('');
            setShowCustomerForm(false);
            setCustomerSearch('');
            setCustomers([]);
            setSuccess('Customer registered and selected successfully!');

        } catch (err) {
            setError(err.message);
        } finally {
            setCustomerLoading(false);
        }
    };

    // Filter products
    const filteredProducts = products.filter(product =>
        product.product_name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase())
    );

    // Calculate cart total
    const totalAmount = cart.reduce(
        (total, item) =>
            total + Number(item.selling_price) * item.quantity,
        0
    );

    const totalItems = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    // Add product to cart
    const addToCart = (product) => {
        setError('');
        setSuccess('');

        if (Number(product.quantity) <= 0) {
            setError('This product is out of stock.');
            return;
        }

        const existingItem = cart.find(
            item => item.id === product.id
        );

        if (existingItem) {
            if (existingItem.quantity >= Number(product.quantity)) {
                setError('You cannot add more than the available stock.');
                return;
            }

            setCart(cart.map(item =>
                item.id === product.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ));
        } else {
            setCart([...cart, { ...product, quantity: 1 }]);
        }
    };

    // Increase product quantity
    const increaseQuantity = (productId) => {
        const product = products.find(item => item.id === productId);
        const cartItem = cart.find(item => item.id === productId);

        if (!product || !cartItem) return;

        if (cartItem.quantity >= Number(product.quantity)) {
            setError('Available stock limit reached.');
            return;
        }

        setError('');
        setCart(cart.map(item =>
            item.id === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item
        ));
    };

    // Decrease product quantity
    const decreaseQuantity = (productId) => {
        setCart(cart.map(item =>
            item.id === productId
                ? { ...item, quantity: item.quantity - 1 }
                : item
        ).filter(item => item.quantity > 0));

        setError('');
    };

    // Remove product
    const removeFromCart = (productId) => {
        setCart(cart.filter(item => item.id !== productId));
        setError('');
    };

    // Complete sale
    const completeSale = async () => {
        if (cart.length === 0) {
            setError('Please add products to the cart.');
            return;
        }

        try {
            setProcessing(true);
            setError('');
            setSuccess('');
            setLastSale(null);

            const saleData = {
                branch_id: branchId,
                customer_id: selectedCustomer
                    ? selectedCustomer.id
                    : null,
                payment_method: paymentMethod,
                items: cart.map(item => ({
                    product_id: item.id,
                    quantity: item.quantity
                }))
            };

            const response = await apiFetch(`${API_URL}/sales`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(saleData)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Sale could not be completed.');
            }

          setLastSale({
    ...data.sale,
    customer: selectedCustomer,
    loyalty: data.loyalty || null
});

setSuccess(
    data.loyalty && selectedCustomer
        ? `Sale completed! You earned ${data.loyalty.points_earned} loyalty points.`
        : 'Sale completed successfully!'
);
            setCart([]);
            clearCustomer();

            await loadProducts();

        } catch (err) {
            setError(err.message);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="pos-container">

            <div className="pos-heading">
                <div>
                    <h2>Point of Sale</h2>
                    <p>Select customers, products and process transactions.</p>
                </div>

                <div className="pos-branch">
                    <span>Current branch</span>
                    <strong>{currentBranchName}</strong>
                </div>
            </div>

            {error && (
                <div className="pos-message error-message">
                    {error}
                </div>
            )}

            {success && (
                <div className="pos-message success-message">
                    <CheckCircle size={18} />
                    {success}
                </div>
            )}

            {/* Customer selection */}
            <section className="panel pos-customer">
                <div className="pos-section-heading">
                    <div>
                        <h3><User size={19} /> Customer Information</h3>
                        <p>Find an existing customer or register a new one.</p>
                    </div>

                    <button
                        className="pos-new-customer-button"
                        onClick={() => {
                            setShowCustomerForm(!showCustomerForm);
                            setError('');
                        }}
                    >
                        <UserPlus size={16} />
                        New Customer
                    </button>
                </div>

                {selectedCustomer ? (
                    <div className="pos-selected-customer">
                        <div>
                            <strong>{selectedCustomer.full_name}</strong>
                            <span>{selectedCustomer.phone || 'No phone number'}</span>
                            <span>{selectedCustomer.email || 'No email address'}</span>
                        </div>

                        <button onClick={clearCustomer} title="Remove customer">
                            <X size={18} />
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="pos-search">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search customer by name or phone..."
                                value={customerSearch}
                                onChange={e => searchCustomers(e.target.value)}
                            />
                        </div>

                        {customerLoading && (
                            <p className="pos-customer-hint">Searching...</p>
                        )}

                        {customers.length > 0 && (
                            <div className="pos-customer-results">
                                {customers.map(customer => (
                                    <button
                                        key={customer.id}
                                        onClick={() => selectCustomer(customer)}
                                    >
                                        <strong>{customer.full_name}</strong>
                                        <span>{customer.phone || 'No phone number'}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {!customerLoading &&
                            customerSearch.trim() &&
                            customers.length === 0 && (
                                <p className="pos-customer-hint">
                                    No matching customer found. You can register a new customer.
                                </p>
                            )}
                    </>
                )}

                {showCustomerForm && (
                    <form
                        className="pos-customer-form"
                        onSubmit={registerCustomer}
                    >
                        <h4>Register New Customer</h4>

                        <input
                            type="text"
                            placeholder="Customer full name *"
                            value={customerName}
                            onChange={e => setCustomerName(e.target.value)}
                            required
                        />

                        <input
                            type="tel"
                            placeholder="Phone number"
                            value={customerPhone}
                            onChange={e => setCustomerPhone(e.target.value)}
                        />

                        <input
                            type="email"
                            placeholder="Email address"
                            value={customerEmail}
                            onChange={e => setCustomerEmail(e.target.value)}
                        />

                        <div className="pos-customer-form-actions">
                            <button type="submit" disabled={customerLoading}>
                                {customerLoading ? 'Registering...' : 'Register Customer'}
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowCustomerForm(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                <p className="pos-customer-hint">
                    Customer selection is optional for walk-in purchases.
                </p>
            </section>

            <div className="pos-layout">

                {/* Product selection */}
                <section className="pos-products panel">
                    <div className="pos-section-heading">
                        <div>
                            <h3>Available Products</h3>
                            <p>Select products to add to the cart.</p>
                        </div>
                        <span>{products.length} products</span>
                    </div>

                    <div className="pos-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search product name or SKU..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    {loading ? (
                        <p className="pos-empty">Loading products...</p>
                    ) : filteredProducts.length === 0 ? (
                        <p className="pos-empty">No products found.</p>
                    ) : (
                        <div className="pos-product-grid">
                            {filteredProducts.map(product => (
                                <div className="pos-product-card" key={product.id}>
                                    <div className="pos-product-icon">
                                        <Package size={27} />
                                    </div>

                                    <h4>{product.product_name}</h4>
                                    <span className="pos-sku">{product.sku}</span>

                                    <strong className="pos-price">
                                        RWF {Number(product.selling_price).toLocaleString()}
                                    </strong>

                                    <span className="pos-stock">
                                        Stock: {product.quantity}
                                    </span>

                                    <button
                                        className="pos-add-button"
                                        onClick={() => addToCart(product)}
                                        disabled={Number(product.quantity) <= 0}
                                    >
                                        <Plus size={16} />
                                        Add to cart
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Shopping cart */}
                <section className="pos-cart panel">
                    <div className="pos-section-heading">
                        <div>
                            <h3>
                                <ShoppingCart size={19} />
                                Current Sale
                            </h3>
                            <p>{totalItems} items in cart</p>
                        </div>
                    </div>

                    <div className="pos-cart-items">
                        {cart.length === 0 ? (
                            <div className="pos-empty-cart">
                                <ShoppingCart size={35} />
                                <p>Your shopping cart is empty.</p>
                                <span>Add products to start a sale.</span>
                            </div>
                        ) : (
                            cart.map(item => (
                                <div className="pos-cart-item" key={item.id}>
                                    <div className="pos-cart-product">
                                        <strong>{item.product_name}</strong>
                                        <span>
                                            RWF {Number(item.selling_price).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="pos-quantity-controls">
                                        <button onClick={() => decreaseQuantity(item.id)}>
                                            <Minus size={14} />
                                        </button>

                                        <strong>{item.quantity}</strong>

                                        <button onClick={() => increaseQuantity(item.id)}>
                                            <Plus size={14} />
                                        </button>
                                    </div>

                                    <strong className="pos-line-total">
                                        RWF {(Number(item.selling_price) * item.quantity).toLocaleString()}
                                    </strong>

                                    <button
                                        className="pos-remove-button"
                                        onClick={() => removeFromCart(item.id)}
                                        title="Remove product"
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="pos-payment">
                        <h4>Payment Method</h4>

                        <div className="pos-payment-options">
                            <button
                                className={paymentMethod === 'CASH' ? 'selected' : ''}
                                onClick={() => setPaymentMethod('CASH')}
                            >
                                <Banknote size={19} />
                                Cash
                            </button>

                            <button
                                className={paymentMethod === 'CARD' ? 'selected' : ''}
                                onClick={() => setPaymentMethod('CARD')}
                            >
                                <CreditCard size={19} />
                                Card
                            </button>

                            <button
                                className={paymentMethod === 'MOBILE_MONEY' ? 'selected' : ''}
                                onClick={() => setPaymentMethod('MOBILE_MONEY')}
                            >
                                <Smartphone size={19} />
                                Mobile Money
                            </button>
                        </div>
                    </div>

                    <div className="pos-total">
                        <span>Total Amount</span>
                        <strong>RWF {totalAmount.toLocaleString()}</strong>
                    </div>

                    <button
                        className="pos-checkout-button"
                        onClick={completeSale}
                        disabled={processing || cart.length === 0}
                    >
                        {processing ? 'Processing Sale...' : 'Complete Sale'}
                    </button>
                </section>
            </div>

            {/* Sale receipt */}
            {lastSale && (
                <section className="panel pos-receipt">
                    <h3><CheckCircle size={20} /> Sale Receipt</h3>

                    <p>Receipt / Sale ID: FM-{lastSale.id}</p>
                    <p>Branch: {currentBranchName}</p>

                    <p>
                        Customer: {lastSale.customer
                            ? lastSale.customer.full_name
                            : 'Walk-in Customer'}
                    </p>

                    {lastSale.customer?.phone && (
                        <p>Phone: {lastSale.customer.phone}</p>
                    )}

                    <p>Payment: {lastSale.payment_method}</p>

                    <p>
                        Total: <strong>
                            RWF {Number(lastSale.total_amount).toLocaleString()}
                        </strong>
                    </p>

                    <p>Status: Completed</p>
                    {lastSale.customer && lastSale.loyalty && (
    <div className="loyalty-receipt">
        <p>
            Loyalty Points Earned: 
            <strong>{lastSale.loyalty.points_earned}</strong>
        </p>

        <p>
            Total Loyalty Points:
            <strong>{lastSale.loyalty.total_points}</strong>
        </p>
    </div>
)}

                    <button
                        className="pos-add-button"
                        onClick={() => window.print()}
                    >
                        Print Receipt
                    </button>
                </section>
            )}
        </div>
    );
}

export default POS;
