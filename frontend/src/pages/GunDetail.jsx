import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Zap, Activity, Battery, Thermometer } from 'lucide-react';
import toast from 'react-hot-toast';

const GunDetail = () => {
  const { gunId } = useParams();
  const navigate = useNavigate();
  const [gun, setGun] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGunDetails();
    const interval = setInterval(fetchGunDetails, 2000);
    return () => clearInterval(interval);
  }, [gunId]);

  const fetchGunDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:8000/api/guns/${gunId}`);
      setGun(response.data);
      
      // Update chart data with latest values
      setChartData(prev => {
        const newData = [...prev, {
          time: new Date().toLocaleTimeString(),
          voltage: response.data.voltage_volts || 0,
          current: response.data.current_amps || 0,
          power: response.data.power_kw || 0,
          soc: response.data.soc_percent || 0
        }];
        
        // Keep last 20 data points
        return newData.slice(-20);
      });
      
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch gun details:', error);
      toast.error('Failed to load gun details');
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
      <div className="flex items-center">
        <button
          onClick={() => navigate('/dashboard')}
          className="mr-4 p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{gun.name}</h1>
          <p className="text-gray-600 mt-1">Real-time monitoring and control</p>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium">Voltage</span>
            <Zap className="text-blue-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{gun.voltage_volts?.toFixed(1) || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Volts</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-orange-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium">Current</span>
            <Activity className="text-orange-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{gun.current_amps?.toFixed(1) || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Amps</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium">Power</span>
            <Battery className="text-green-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{gun.power_kw?.toFixed(2) || 0}</p>
          <p className="text-sm text-gray-500 mt-1">kW</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium">State of Charge</span>
            <Battery className="text-purple-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{gun.soc_percent || 0}%</p>
          <p className="text-sm text-gray-500 mt-1">SOC</p>
        </div>
      </div>

      {/* Real-time Charts */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Real-time Data</h2>
        
        <div className="space-y-8">
          {/* Power Chart */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Power (kW)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="power" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Voltage & Current Chart */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Voltage (V) & Current (A)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="voltage" stroke="#3b82f6" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="current" stroke="#f97316" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* SOC Chart */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">State of Charge (%)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="soc" stroke="#8b5cf6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Gun Information */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Gun Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Connector Type</p>
            <p className="text-lg font-semibold text-gray-900">{gun.connector_type}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Power</p>
            <p className="text-lg font-semibold text-gray-900">{gun.max_power_kw} kW</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Status</p>
            <p className="text-lg font-semibold text-gray-900 capitalize">{gun.status}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Last Updated</p>
            <p className="text-lg font-semibold text-gray-900">
              {new Date(gun.last_updated).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GunDetail;
