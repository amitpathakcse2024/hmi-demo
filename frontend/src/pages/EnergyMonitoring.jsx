import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Zap, Activity, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const EnergyMonitoring = () => {
  const [meters, setMeters] = useState([]);
  const [energyData, setEnergyData] = useState([]);
  const [selectedMeter, setSelectedMeter] = useState(null);
  const [timeRange, setTimeRange] = useState(24);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMeters();
    fetchEnergyData();
    
    const interval = setInterval(fetchEnergyData, 5000);
    return () => clearInterval(interval);
  }, [selectedMeter, timeRange]);

  const fetchMeters = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/energy/meters');
      setMeters(response.data);
      if (response.data.length > 0 && !selectedMeter) {
        setSelectedMeter(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch meters:', error);
      toast.error('Failed to load meters');
    }
  };

  const fetchEnergyData = async () => {
    try {
      const params = { hours: timeRange };
      if (selectedMeter) {
        params.meter_id = selectedMeter;
      }
      
      const response = await axios.get('http://localhost:8000/api/energy/data', { params });
      
      // Process data for charts
      const processedData = response.data.reverse().map(item => ({
        time: new Date(item.timestamp).toLocaleTimeString(),
        power: item.power_kw || 0,
        voltage: item.voltage_v || 0,
        current: item.current_a || 0,
        energy: item.energy_kwh || 0
      }));
      
      setEnergyData(processedData);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch energy data:', error);
      setLoading(false);
    }
  };

  const currentMeter = meters.find(m => m.id === selectedMeter);
  const latestData = energyData[energyData.length - 1] || {};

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
        <h1 className="text-3xl font-bold text-gray-900">Energy Monitoring</h1>
        <p className="text-gray-600 mt-1">Real-time energy consumption and metrics</p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Meter</label>
            <select
              value={selectedMeter || ''}
              onChange={(e) => setSelectedMeter(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {meters.map(meter => (
                <option key={meter.id} value={meter.id}>
                  {meter.name} - {meter.location}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value={1}>Last Hour</option>
              <option value={6}>Last 6 Hours</option>
              <option value={24}>Last 24 Hours</option>
              <option value={168}>Last Week</option>
            </select>
          </div>
        </div>
      </div>

      {/* Current Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-blue-100 font-medium">Current Power</span>
            <Zap size={24} className="text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{latestData.power?.toFixed(2) || 0}</p>
          <p className="text-sm text-blue-100 mt-1">kW</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-purple-100 font-medium">Voltage</span>
            <Activity size={24} className="text-purple-200" />
          </div>
          <p className="text-3xl font-bold">{latestData.voltage?.toFixed(1) || 0}</p>
          <p className="text-sm text-purple-100 mt-1">V</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-orange-100 font-medium">Current</span>
            <Activity size={24} className="text-orange-200" />
          </div>
          <p className="text-3xl font-bold">{latestData.current?.toFixed(1) || 0}</p>
          <p className="text-sm text-orange-100 mt-1">A</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-green-100 font-medium">Total Energy</span>
            <TrendingUp size={24} className="text-green-200" />
          </div>
          <p className="text-3xl font-bold">{latestData.energy?.toFixed(2) || 0}</p>
          <p className="text-sm text-green-100 mt-1">kWh</p>
        </div>
      </div>

      {/* Charts */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Power Consumption</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={energyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="power" stroke="#3b82f6" strokeWidth={2} name="Power (kW)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Voltage & Current</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={energyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="voltage" stroke="#8b5cf6" strokeWidth={2} name="Voltage (V)" />
            <Line yAxisId="right" type="monotone" dataKey="current" stroke="#f97316" strokeWidth={2} name="Current (A)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Cumulative Energy</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={energyData.slice(-20)}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="energy" fill="#10b981" name="Energy (kWh)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default EnergyMonitoring;
