import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Users, Plus, Loader, Leaf, Bike, Car, Bus, X, Trophy, Sprout, Paintbrush, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

// Carbon Calculator (Existing)
const CarbonCalculator = ({ isOpen, onClose, eventLocation }) => {
  const [distance, setDistance] = useState(15);
  const factors = { car: 192, bus: 82, bike: 0 };
  if (!isOpen) return null;
  const calculateEmissions = (mode) => (distance * factors[mode] / 1000).toFixed(2);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-green-100 rounded-full text-green-600"><Leaf size={24} /></div>
          <h3 className="text-xl font-bold text-gray-900">Trip Planner</h3>
        </div>
        <p className="text-gray-600 mb-6">Estimated distance: <span className="font-bold text-gray-900">{distance} km</span>.</p>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-red-50 border border-red-100">
            <div className="flex items-center gap-3"><Car className="text-red-500" /><div><p className="font-bold text-gray-900">Car</p><p className="text-xs text-red-600">High Impact</p></div></div>
            <div className="text-right"><p className="font-bold text-red-700">{calculateEmissions('car')} kg CO₂</p></div>
          </div>
          <div className="flex items-center justify-between p-4 rounded-xl bg-green-50 border border-green-100 ring-2 ring-green-500">
            <div className="flex items-center gap-3"><Bike className="text-green-600" /><div><p className="font-bold text-gray-900">Bike / Walk</p><p className="text-xs text-green-700">Best Choice!</p></div></div>
            <div className="text-right"><p className="font-bold text-green-700">0 kg CO₂</p><p className="text-[10px] text-green-600 font-bold">Save {calculateEmissions('car')} kg</p></div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Create Event Modal
const CreateEventModal = ({ isOpen, onClose, onCreated }) => {
  const [formData, setFormData] = useState({ title: '', type: 'cleanup', date: '', description: '', location: '' });
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    // Mock submission
    setTimeout(() => {
      onCreated({ ...formData, _id: Date.now(), startDate: formData.date, location: { address: formData.location || 'TBD' } });
      setSubmitting(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
        <h2 className="text-2xl font-bold mb-6">Organize Impact Event</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Title</label>
            <input required className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none"
              value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. City Beach Cleanup" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none"
                value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                <option value="cleanup">Cleanup Drive</option>
                <option value="plantation">Plantation Drive</option>
                <option value="competition">Competition (Drawing/Essay)</option>
                <option value="workshop">Workshop</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input required type="date" className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none"
                value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
            <input required className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none"
              value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} placeholder="City, Area or Online" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea required className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none" rows={3}
              value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Describe the event goal..." />
          </div>
          <button disabled={submitting} type="submit" className="w-full bg-purple-600 text-white font-bold py-3 rounded-xl hover:bg-purple-700 shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50">
            {submitting ? 'Publishing...' : 'Create Event'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const EventsPage = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEventLoc, setSelectedEventLoc] = useState(null);
  const [filter, setFilter] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await axios.get('/api/events');
      if (res.data.status === 'success') {
        const enhancedEvents = res.data.data.events.map(e => ({
          ...e,
          xp: e.type === 'cleanup' ? 500 : (e.type === 'plantation' ? 800 : 300),
          icon: e.type === 'plantation' ? Sprout : (e.type === 'competition' ? Paintbrush : Calendar)
        }));
        setEvents(enhancedEvents);
      }
    } catch (err) {
      console.error('Failed to fetch events', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = filter === 'all' ? events : events.filter(e => e.type === filter);

  const getBadgeColor = (type) => {
    switch (type) {
      case 'plantation': return 'bg-green-100 text-green-700';
      case 'competition': return 'bg-yellow-100 text-yellow-700';
      case 'cleanup': return 'bg-blue-100 text-blue-700';
      default: return 'bg-purple-100 text-purple-700';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 lg:p-8">
      <CarbonCalculator isOpen={!!selectedEventLoc} onClose={() => setSelectedEventLoc(null)} eventLocation={selectedEventLoc} />
      <CreateEventModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreated={(newEv) => setEvents([newEv, ...events])} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
              <Trophy className="text-purple-600" />
              Impact Events
            </h1>
            <p className="text-gray-600 mt-1">Join competitions, drives, and earn Impact XP!</p>
          </div>
          <button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 shadow-lg shadow-purple-500/20 transition-all font-bold">
            <Plus size={20} /> Organizer Mode
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
          {['all', 'plantation', 'cleanup', 'competition', 'workshop'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-semibold capitalize whitespace-nowrap transition-all ${filter === f ? 'bg-purple-600 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'}`}
            >
              {f === 'all' ? 'All Events' : f + 's'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader className="animate-spin text-purple-600 w-8 h-8" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event) => {
                  const Icon = event.icon || Calendar;
                  return (
                    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} key={event._id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-xl transition-all group flex flex-col relative overflow-hidden">
                      <div className={`absolute top-0 right-0 p-12 bg-gradient-to-br ${event.type === 'plantation' ? 'from-green-100' : 'from-purple-100'} to-transparent rounded-bl-full opacity-50 transition-opacity group-hover:opacity-100`}></div>
                      <div className="flex justify-between items-start mb-4 relative">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 ${getBadgeColor(event.type)}`}>
                          {event.type}
                        </span>
                        <div className="flex flex-col items-end">
                          <span className="text-xs font-bold text-yellow-600 flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded-lg border border-yellow-100">
                            <Trophy size={12} /> +{event.xp || 500} XP
                          </span>
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-purple-600 transition-colors relative">{event.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-4 relative">{event.description}</p>

                      <div className="space-y-2 mb-6 relative">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Calendar size={16} className="text-purple-400" />
                          <span>{new Date(event.startDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <MapPin size={16} className="text-purple-400" />
                          <span className="truncate">{event.location?.address}</span>
                        </div>
                      </div>

                      <div className="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center relative">
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map(i => <div key={i} className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs font-bold text-gray-500">U{i}</div>)}
                          <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs font-bold text-gray-500">+12</div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => setSelectedEventLoc(event.location)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition" title="Eco-Trip Planner">
                            <Leaf size={18} />
                          </button>
                          <button className="px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-bold hover:bg-gray-800 transition">
                            RSVP
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )
                })
              ) : (
                <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-gray-300">
                  <Filter className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-900">No events found</h3>
                  <p className="text-gray-500">Try adjusting your filters or create a new one!</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default EventsPage;
