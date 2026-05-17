import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Battery, Zap, AlertTriangle, Activity, Play, Square } from 'lucide-react';

const GunCard = ({ gun, onStartSession, onStopSession }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'charging': return 'bg-green-100 text-green-800 border-green-300';
      case 'idle': return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'error': return 'bg-red-100 text-red-800 border-red-300';
      case 'offline': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border-2 border-gray-200 hover:shadow-lg transition">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{gun.name}</h3>
            <p className="text-sm text-gray-500">{gun.connector_type}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(gun.status)}`}>
            {gun.status.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="flex items-center text-blue-600 mb-1">
              <Zap size={16} className="mr-1" />
              <span className="text-xs font-medium">Voltage</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{gun.voltage_volts?.toFixed(1) || 0} V</p>
          </div>

          <div className="bg-orange-50 p-3 rounded-lg">
            <div className="flex items-center text-orange-600 mb-1">
              <Activity size={16} className="mr-1" />
              <span className="text-xs font-medium">Current</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{gun.current_amps?.toFixed(1) || 0} A</p>
          </div>

          <div className="bg-green-50 p-3 rounded-lg">
            <div className="flex items-center text-green-600 mb-1">
              <Battery size={16} className="mr-1" />
              <span className="text-xs font-medium">Power</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{gun.power_kw?.toFixed(2) || 0} kW</p>
          </div>

          <div className="bg-purple-50 p-3 rounded-lg">
            <div className="flex items-center text-purple-600 mb-1">
              <Battery size={16} className="mr-1" />
              <span className="text-xs font-medium">SOC</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{gun.soc_percent || 0}%</p>
          </div>
        </div>

        <div className="flex space-x-2">
          <Link 
            to={`/guns/${gun.id}`}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-center font-medium hover:bg-blue-700 transition"
          >
            View Details
          </Link>
          
          {gun.status === 'idle' ? (
            <button
              onClick={() => onStartSession(gun.id)}
              className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
            >
              <Play size={18} className="mr-1" />
              Start
            </button>
          ) : gun.status === 'charging' ? (
            <button
              onClick={() => onStopSession(gun.id)}
              className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition"
            >
              <Square size={18} className="mr-1" />
              Stop
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    fetchDashboard();
    
    // WebSocket connection for real-time updates
    const websocket = new WebSocket('ws://localhost:8000/ws');
    
    websocket.onopen = () => {
      console.log('WebSocket connected');
    };
    
    websocket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      if (message.type === 'gun_realtime' || message.type === 'gun_update') {
        fetchDashboard();
      }
    };
    
    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
    
    setWs(websocket);
    
    return () => {
      websocket.close();
    };
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/dashboard');
      setDashboardData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
      toast.error('Failed to load dashboard');
      setLoading(false);
    }
  };

  const handleStartSession = async (gunId) => {
    try {
      await axios.post('http://localhost:8000/api/sessions/start', { gun_id: gunId });
      toast.success('Charging session started');
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start session');
    }
  };

  const handleStopSession = async (gunId) => {
    try {
      // Find active session for this gun
      const sessionsResponse = await axios.get('http://localhost:8000/api/sessions?limit=100');
      const activeSession = sessionsResponse.data.find(
        s => s.gun_id === gunId && s.status === 'active'
      );
      
      if (activeSession) {
        await axios.post(`http://localhost:8000/api/sessions/${activeSession.id}/stop`);
        toast.success('Charging session stopped');
        fetchDashboard();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to stop session');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Real-time monitoring of charging stations</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Active Sessions</p>
              <p className="text-4xl font-bold mt-2">{dashboardData?.active_sessions || 0}</p>
            </div>
            <div className="bg-blue-400 bg-opacity-30 p-3 rounded-full">
              <Activity size={32} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium">Unacknowledged Alarms</p>
              <p className="text-4xl font-bold mt-2">{dashboardData?.unacknowledged_alarms || 0}</p>
            </div>
            <div className="bg-red-400 bg-opacity-30 p-3 rounded-full">
              <AlertTriangle size={32} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Energy Today</p>
              <p className="text-4xl font-bold mt-2">{dashboardData?.total_energy_today?.toFixed(1) || 0}</p>
              <p className="text-green-100 text-sm">kWh</p>
            </div>
            <div className="bg-green-400 bg-opacity-30 p-3 rounded-full">
              <Zap size={32} />
            </div>
          </div>
        </div>
      </div>

      {/* Gun Status Cards */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Charging Guns</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {dashboardData?.guns?.map((gun) => (
            <GunCard 
              key={gun.id} 
              gun={gun}
              onStartSession={handleStartSession}
              onStopSession={handleStopSession}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
