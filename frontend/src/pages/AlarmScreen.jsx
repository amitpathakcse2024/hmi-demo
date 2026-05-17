import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, CheckCircle, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const AlarmScreen = () => {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('all'); // all, unacknowledged, acknowledged
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 3000);
    return () => clearInterval(interval);
  }, [filter]);

  const fetchEvents = async () => {
    try {
      let params = { limit: 100 };
      if (filter === 'unacknowledged') {
        params.acknowledged = false;
      } else if (filter === 'acknowledged') {
        params.acknowledged = true;
      }
      
      const response = await axios.get('http://localhost:8000/api/events', { params });
      setEvents(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      toast.error('Failed to load events');
      setLoading(false);
    }
  };

  const handleAcknowledge = async (eventId) => {
    try {
      await axios.post(`http://localhost:8000/api/events/${eventId}/acknowledge`);
      toast.success('Event acknowledged');
      fetchEvents();
    } catch (error) {
      toast.error('Failed to acknowledge event');
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'alarm':
      case 'error':
        return <AlertTriangle className="text-red-500" size={20} />;
      case 'warning':
        return <AlertTriangle className="text-yellow-500" size={20} />;
      default:
        return <AlertTriangle className="text-blue-500" size={20} />;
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
        <h1 className="text-3xl font-bold text-gray-900">Alarms & Events</h1>
        <p className="text-gray-600 mt-1">System notifications and alarm management</p>
      </div>

      {/* Filter Controls */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center space-x-4">
          <Filter size={20} className="text-gray-500" />
          <div className="flex space-x-2">
            {['all', 'unacknowledged', 'acknowledged'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="ml-auto text-sm text-gray-600">
            Total: {events.length} events
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <CheckCircle size={48} className="mx-auto text-green-500 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900">No Events</h3>
            <p className="text-gray-600 mt-2">All clear! No {filter} events to display.</p>
          </div>
        ) : (
          events.map((event) => (
            <div
              key={event.id}
              className={`bg-white rounded-xl shadow-md p-6 border-l-4 ${
                event.acknowledged ? 'border-gray-300 opacity-75' : 'border-red-500'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="mt-1">
                    {getTypeIcon(event.event_type)}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold border ${getSeverityColor(event.severity)}`}>
                        {event.severity.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(event.created_at).toLocaleString()}
                      </span>
                      {event.acknowledged && (
                        <span className="text-xs text-green-600 font-medium">
                          ✓ Acknowledged
                        </span>
                      )}
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {event.message}
                    </h3>
                    
                    <p className="text-sm text-gray-600">
                      Source: {event.source}
                      {event.gun_id && ` | Gun ID: ${event.gun_id}`}
                      {event.meter_id && ` | Meter ID: ${event.meter_id}`}
                    </p>
                    
                    {event.details && (
                      <div className="mt-2 p-3 bg-gray-50 rounded text-xs font-mono">
                        <pre>{JSON.stringify(event.details, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                </div>
                
                {!event.acknowledged && (
                  <button
                    onClick={() => handleAcknowledge(event.id)}
                    className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center space-x-2"
                  >
                    <CheckCircle size={16} />
                    <span>Acknowledge</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AlarmScreen;
