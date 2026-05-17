import React, { useState } from 'react';
import axios from 'axios';
import { UserPlus, Shield } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminPanel = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'operator'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('http://localhost:8000/api/auth/register', formData);
      toast.success('User created successfully');
      setFormData({
        username: '',
        email: '',
        password: '',
        role: 'operator'
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-gray-600 mt-1">System administration and user management</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create User Form */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-6">
            <UserPlus className="text-blue-600 mr-3" size={24} />
            <h2 className="text-xl font-bold text-gray-900">Create New User</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="admin">Admin</option>
                <option value="operator">Operator</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </form>
        </div>

        {/* Role Permissions Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center mb-6">
            <Shield className="text-purple-600 mr-3" size={24} />
            <h2 className="text-xl font-bold text-gray-900">Role Permissions</h2>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <h3 className="font-bold text-red-900 mb-2">Admin</h3>
              <ul className="text-sm text-red-800 space-y-1">
                <li>• Full system access</li>
                <li>• User management</li>
                <li>• Start/stop charging sessions</li>
                <li>• View all data</li>
                <li>• Acknowledge alarms</li>
                <li>• System configuration</li>
              </ul>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-bold text-blue-900 mb-2">Operator</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Start/stop charging sessions</li>
                <li>• View all monitoring data</li>
                <li>• Acknowledge alarms</li>
                <li>• View session history</li>
                <li>• Monitor energy consumption</li>
              </ul>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-2">Viewer</h3>
              <ul className="text-sm text-gray-800 space-y-1">
                <li>• View dashboard</li>
                <li>• View gun status</li>
                <li>• View energy data</li>
                <li>• View alarms (read-only)</li>
                <li>• View session history</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* System Information */}
      {/* <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">System Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Database</p>
            <p className="text-lg font-semibold text-gray-900">PostgreSQL</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Backend</p>
            <p className="text-lg font-semibold text-gray-900">FastAPI + Python</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Frontend</p>
            <p className="text-lg font-semibold text-gray-900">React + Vite</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Communication</p>
            <p className="text-lg font-semibold text-gray-900">MQTT + Modbus</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Real-time</p>
            <p className="text-lg font-semibold text-gray-900">WebSocket</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Authentication</p>
            <p className="text-lg font-semibold text-gray-900">JWT</p>
          </div>
        </div>
      </div> */}
    </div>
  );
};

export default AdminPanel;
