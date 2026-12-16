
import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Pencil,
  RefreshCw,
  MapPin,
  CheckCircle,
  XCircle,
  Save,
  X
} from 'lucide-react';

import API_URL, { apiFetch } from './api';
import './Settings.css';

function Settings({ user }) {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);

  const [formData, setFormData] = useState({
    branch_name: '',
    branch_code: '',
    address: ''
  });

  const isAdmin = user?.role === 'admin';

  const loadBranches = useCallback(async () => {
    try {
      const response = await apiFetch(`${API_URL}/branches`);
      const data = await response.json();

      setError('');

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load branches.');
      }

      setBranches(data.branches);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBranches();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadBranches]);

  const openAddForm = () => {
    setEditingBranch(null);
    setFormData({
      branch_name: '',
      branch_code: '',
      address: ''
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const openEditForm = (branch) => {
    setEditingBranch(branch);
    setFormData({
      branch_name: branch.branch_name,
      branch_code: branch.branch_code,
      address: branch.address || ''
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const url = editingBranch
        ? `${API_URL}/branches/${editingBranch.id}`
        : `${API_URL}/branches`;

      const response = await apiFetch(url, {
        method: editingBranch ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save branch.');
      }

      setSuccess(data.message);
      setShowForm(false);
      await loadBranches();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (branch) => {
    const action = branch.is_active ? 'deactivate' : 'activate';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${branch.branch_name}?`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      const response = await apiFetch(
        `${API_URL}/branches/${branch.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            is_active: !branch.is_active
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update branch status.');
      }

      setSuccess(data.message);
      await loadBranches();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-intro">
        <div>
          <h2>System Settings</h2>
          <p>
            Manage your supermarket branches and administrative settings.
          </p>
        </div>
      </div>

      <div className="settings-section-heading">
        <div className="settings-section-icon">
          <Building2 size={23} />
        </div>

        <div>
          <h3>Branch Management</h3>
          <p>Manage your supermarket locations and branch information.</p>
        </div>

        <button
          className="settings-refresh-button"
          onClick={loadBranches}
          disabled={loading}
          title="Refresh branches"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {error && (
        <div className="settings-alert error-alert">
          <XCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="settings-alert success-alert">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      <div className="settings-summary">
        <div className="settings-summary-card">
          <span>Total branches</span>
          <strong>{branches.length}</strong>
        </div>

        <div className="settings-summary-card">
          <span>Active branches</span>
          <strong>
            {branches.filter((branch) => branch.is_active).length}
          </strong>
        </div>

        <div className="settings-summary-card">
          <span>Inactive branches</span>
          <strong>
            {branches.filter((branch) => !branch.is_active).length}
          </strong>
        </div>
      </div>

      <div className="settings-branch-panel">
        <div className="settings-panel-heading">
          <div>
            <h3>All Branches</h3>
            <p>Branch records retrieved from the FreshMart database.</p>
          </div>

          {isAdmin && (
            <button
              className="settings-primary-button"
              onClick={openAddForm}
            >
              <Plus size={18} />
              Add Branch
            </button>
          )}
        </div>

        {loading ? (
          <div className="settings-empty-state">
            Loading branch information...
          </div>
        ) : branches.length === 0 ? (
          <div className="settings-empty-state">
            No branches found.
          </div>
        ) : (
          <div className="settings-branch-grid">
            {branches.map((branch) => (
              <div className="settings-branch-card" key={branch.id}>
                <div className="settings-branch-card-top">
                  <div className="settings-branch-icon">
                    <Building2 size={22} />
                  </div>

                  <span
                    className={`settings-status ${
                      branch.is_active ? 'active' : 'inactive'
                    }`}
                  >
                    {branch.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <h4>{branch.branch_name}</h4>

                <span className="settings-branch-code">
                  {branch.branch_code}
                </span>

                <p className="settings-branch-address">
                  <MapPin size={15} />
                  {branch.address || 'Address not provided'}
                </p>

                {isAdmin && (
                  <div className="settings-branch-actions">
                    <button
                      className="settings-edit-button"
                      onClick={() => openEditForm(branch)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      className={
                        branch.is_active
                          ? 'settings-deactivate-button'
                          : 'settings-activate-button'
                      }
                      onClick={() => handleStatusChange(branch)}
                    >
                      {branch.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {!isAdmin && (
        <p className="settings-permission-note">
          You can view branch information, but only administrators can make
          changes.
        </p>
      )}

      {showForm && isAdmin && (
        <div className="settings-modal-overlay">
          <div className="settings-modal">
            <div className="settings-modal-heading">
              <div>
                <h3>
                  {editingBranch ? 'Edit Branch' : 'Add New Branch'}
                </h3>
                <p>Enter the branch information below.</p>
              </div>

              <button
                className="settings-close-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="branch_name">Branch Name</label>
              <input
                id="branch_name"
                type="text"
                value={formData.branch_name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    branch_name: e.target.value
                  })
                }
                placeholder="e.g. Branch 4 · Remera"
                required
              />

              <label htmlFor="branch_code">Branch Code</label>
              <input
                id="branch_code"
                type="text"
                value={formData.branch_code}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    branch_code: e.target.value
                  })
                }
                placeholder="e.g. FM004"
                required
              />

              <label htmlFor="branch_address">Branch Address</label>
              <input
                id="branch_address"
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    address: e.target.value
                  })
                }
                placeholder="Enter branch location"
              />

              <div className="settings-modal-actions">
                <button
                  type="button"
                  className="settings-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="settings-primary-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? 'Saving...' : 'Save Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Settings;
