
import { useCallback, useEffect, useState } from 'react';
import API_URL, { apiFetch } from './api';
import {
    Users,
    UserPlus,
    Search,
    RefreshCw,
    Mail,
    Phone,
    Award,
    X,
    Save
} from 'lucide-react';

import './Customers.css';



function Customers({ branchId }) {
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: ''
    });

    const loadCustomers = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await apiFetch(
    `${API_URL}/customers?branch_id=${branchId}&search=${encodeURIComponent(search)}`
);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Unable to load customers.');
            }

            setCustomers(data.customers || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
   }, [search, branchId]);

    useEffect(() => {
    let cancelled = false;

    const startLoading = async () => {
        await Promise.resolve();

        if (!cancelled) {
            await loadCustomers();
        }
    };

    startLoading();

    return () => {
        cancelled = true;
    };
}, [loadCustomers]);

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleRegister = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setMessage('');

            const response = await apiFetch(`${API_URL}/customers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
    ...formData,
    registered_branch_id: branchId
})
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Unable to register customer.');
            }

            setMessage('Customer registered successfully!');

            setFormData({
                full_name: '',
                phone: '',
                email: ''
            });

            setShowModal(false);
            setSearch('');
            await loadCustomers();
        } catch (err) {
            setMessage(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="customers-page">

            <div className="customers-heading">
                <div>
                    <h2>Customer Management</h2>
                    <p>Register, search and manage your supermarket customers.</p>
                </div>

                <div className="customer-heading-actions">
                    <button
                        className="customer-refresh-button"
                        onClick={loadCustomers}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    <button
                        className="customer-add-button"
                        onClick={() => {
                            setMessage('');
                            setShowModal(true);
                        }}
                    >
                        <UserPlus size={18} />
                        Add Customer
                    </button>
                </div>
            </div>

            {message && (
                <div className="customer-message">
                    {message}
                </div>
            )}

            <div className="customer-summary">
                <div className="customer-summary-card">
                    <div className="customer-summary-icon">
                        <Users size={23} />
                    </div>

                    <div>
                        <span>Total Customers Loaded</span>
                        <h3>{customers.length}</h3>
                    </div>
                </div>

                <div className="customer-summary-card">
                    <div className="customer-summary-icon loyalty">
                        <Award size={23} />
                    </div>

                    <div>
                        <span>Total Loyalty Points</span>
                        <h3>
                            {customers.reduce(
                                (total, customer) =>
                                    total + Number(customer.loyalty_points || 0),
                                0
                            )}
                        </h3>
                    </div>
                </div>
            </div>

            <section className="customers-panel">

                <div className="customers-panel-heading">
                    <div>
                        <h3>Registered Customers</h3>
                        <p>Customer records stored in FreshMart.</p>
                    </div>
                </div>

                <div className="customers-search">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search by customer name or phone..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                {error && (
                    <div className="customer-error">
                        {error}
                    </div>
                )}

                <div className="customers-table-wrapper">
                    <table className="customers-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
<th>Phone</th>
<th>Email</th>
<th>Registered At</th>
<th>Loyalty Points</th> 
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="customer-empty">
                                        Loading customers...
                                    </td>
                                </tr>
                            ) : customers.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="customer-empty">
                                        No customers found.
                                    </td>
                                </tr>
                            ) : (
                                customers.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>
                                            <div className="customer-name-cell">
                                                <div className="customer-avatar">
                                                    {customer.full_name
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>{customer.full_name}</strong>
                                                    <span>Customer #{customer.id}</span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="customer-contact">
                                                <Phone size={15} />
                                                {customer.phone || 'Not provided'}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="customer-contact">
                                                <Mail size={15} />
                                                {customer.email || 'Not provided'}
                                            </span>
                                        </td>
<td>
    {customer.registered_branch_name || 'Not recorded'}
</td>

<td>
    <span className="loyalty-points">
        <Award size={15} />
        {customer.loyalty_points || 0}
    </span>
</td>
                                        
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="customers-footer">
                    Showing {customers.length} customer(s)
                    <span>Maximum 50 records per search.</span>
                </div>

            </section>

            {showModal && (
                <div
                    className="customer-modal-overlay"
                    onClick={() => setShowModal(false)}
                >
                    <div
                        className="customer-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="customer-modal-heading">
                            <div>
                                <h3>Register New Customer</h3>
                                <p>Enter the customer's information below.</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleRegister}>
                            <label>Full Name *</label>
                            <input
                                type="text"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleInputChange}
                                placeholder="Enter full name"
                                maxLength="150"
                                required
                            />

                            <label>Phone Number</label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                placeholder="Enter phone number"
                                maxLength="30"
                            />

                            <label>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="Enter email address"
                                maxLength="150"
                            />

                            <div className="customer-modal-actions">
                                <button
                                    type="button"
                                    className="customer-cancel-button"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="customer-save-button"
                                    disabled={saving}
                                >
                                    <Save size={17} />
                                    {saving ? 'Saving...' : 'Register Customer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Customers;
