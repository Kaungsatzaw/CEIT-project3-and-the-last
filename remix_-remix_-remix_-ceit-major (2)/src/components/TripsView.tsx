import { useState, useEffect, FormEvent } from 'react';
import { Trip, User } from '../types';
import { MapPin, Calendar, Compass, Plus, Edit2, Trash2, X, Save, Sparkles, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';

interface TripsViewProps {
  currentUser?: User | null;
}

export default function TripsView({ currentUser }: TripsViewProps) {
  const isGuest = currentUser?.username === 'guest';
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const response = await fetch('/api/trips');
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data.trips)) {
            setTrips(data.trips);
          }
        }
      } catch (err) {
        console.error('Failed to load trips:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTrips();
  }, []);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'study' | 'summit' | 'social' | 'field'>('study');
  const [imageUrl, setImageUrl] = useState('');

  const filteredTrips = trips.filter((t) => {
    if (selectedCategory === 'all') return true;
    return t.category === selectedCategory;
  });

  const categories = [
    { id: 'all', label: 'All Trips' },
    { id: 'summit', label: 'Tech Summits' },
    { id: 'study', label: 'Bootcamps & Study' },
    { id: 'social', label: 'Community Service' },
    { id: 'field', label: 'Industrial Tours' },
  ];

  const handleOpenAdd = () => {
    setEditingTrip(null);
    setTitle('');
    setLocation('');
    setDate('');
    setDescription('');
    setCategory('study');
    setImageUrl('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (trip: Trip) => {
    setEditingTrip(trip);
    setTitle(trip.title);
    setLocation(trip.location);
    setDate(trip.date);
    setDescription(trip.description);
    setCategory(trip.category);
    setImageUrl(trip.imageUrl);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot delete any trip logs.");
      return;
    }
    if (window.confirm('Are you sure you want to delete this trip log from the database?')) {
      setErrorMsg(null);
      const originalTrips = [...trips];
      const updated = trips.filter((t) => t.id !== id);
      setTrips(updated);

      try {
        const response = await fetch(`/api/trips/${id}`, {
          method: 'DELETE'
        });
        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Failed to delete trip log.');
        }
      } catch (err: any) {
        console.error(err);
        setTrips(originalTrips);
        setErrorMsg(err.message || 'Error occurred while deleting. Make sure you are not in view-only Guest mode.');
      }
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot save trip logs.");
      setIsModalOpen(false);
      return;
    }

    const tripData: Trip = {
      id: editingTrip ? editingTrip.id : crypto.randomUUID(),
      title: title.trim(),
      location: location.trim(),
      date: date.trim(),
      description: description.trim(),
      category,
      imageUrl: imageUrl.trim(),
    };

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tripData)
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save trip log.');
      }

      // Successful persistence -> update UI state
      const updated = editingTrip 
        ? trips.map((t) => (t.id === editingTrip.id ? tripData : t))
        : [...trips, tripData];
      
      setTrips(updated);
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error occurred while saving. Make sure you are not in view-only Guest mode.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 animate-fadeIn">
      {/* Inline Warning/Error Banner */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center justify-between shadow-2xs gap-3 animate-shake">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="text-xs font-semibold font-sans">{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-500 hover:text-rose-800 p-1 rounded hover:bg-rose-100 transition-all cursor-pointer font-extrabold text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Trips Header (Keeping the same Create Button field) */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider font-mono">
            Outings & Activities
          </span>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 tracking-tight">
            Major Field Trips &amp; Outings
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs font-mono font-bold text-slate-400 whitespace-nowrap hidden sm:block">
            Total Logs: {trips.length}
          </div>
          {!isGuest && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer whitespace-nowrap animate-none"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Trip</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {trips.length === 0 ? (
        <div className="py-20 text-center border-2 border-dashed border-slate-150 bg-white rounded-3xl max-w-xl mx-auto space-y-4 p-8">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
            <Compass className="w-6 h-6 text-slate-300" />
          </div>
          <div className="space-y-1">
            <h3 className="text-slate-800 text-sm font-bold">No Trip Logs Found</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              This log is empty by default. Get started by adding your major's first field trip log!
            </p>
          </div>
          {!isGuest && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Log</span>
            </button>
          )}
        </div>
      ) : (
        /* Excursions Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {trips.map((trip) => (
            <article
              key={trip.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between group hover:shadow-md transition-all duration-300"
            >
              {/* Header / Banner Image */}
              <div className="relative aspect-video bg-slate-100 overflow-hidden">
                <img
                  src={trip.imageUrl && trip.imageUrl.trim() ? trip.imageUrl.trim() : 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=400'}
                  alt={trip.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-102"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=400';
                  }}
                />
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-950/80 text-white backdrop-blur-sm shadow uppercase tracking-wider font-mono">
                    {trip.category === 'summit' && 'SUMMIT'}
                    {trip.category === 'study' && 'BOOTCAMP'}
                    {trip.category === 'social' && 'COMMUNITY'}
                    {trip.category === 'field' && 'FIELD TOUR'}
                  </span>
                </div>

                {/* Edit/Delete Floating Overlay (always available to manage fields) */}
                {!isGuest && (
                  <div className="absolute top-4 right-4 flex items-center space-x-2">
                    <button
                      onClick={() => handleOpenEdit(trip)}
                      className="p-2 rounded-lg bg-white/90 hover:bg-indigo-600 text-slate-700 hover:text-white transition-all shadow-sm cursor-pointer"
                      title="Edit Trip Log"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(trip.id)}
                      className="p-2 rounded-lg bg-white/90 hover:bg-rose-600 text-slate-700 hover:text-white transition-all shadow-sm cursor-pointer"
                      title="Delete Trip Log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Body Description */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-3 text-left">
                  <h3 className="text-base md:text-lg font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {trip.title}
                  </h3>
                  
                  {/* Meta Rows */}
                  <div className="flex flex-wrap gap-y-2 gap-x-4 text-xs text-slate-400">
                    <div className="flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      <span>{trip.location}</span>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      <span>{trip.date}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed font-sans pt-1">
                    {trip.description}
                  </p>
                </div>

                {/* Indicator */}
                <div className="pt-4 border-t border-slate-50 flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span className="flex items-center">
                    <Compass className="w-3.5 h-3.5 mr-1 text-indigo-500 animate-spin-slow" />
                    <span>Active Excursion Log</span>
                  </span>
                  <span>CEIT Student Board</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-6 relative max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-150 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded bg-indigo-50 text-indigo-700">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm md:text-base">
                    {editingTrip ? 'Edit Trip Excursion Log' : 'Add New Trip Excursion'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">
                    {editingTrip ? 'Update field data' : 'Create new dynamic record'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="space-y-4">
              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trip Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  placeholder="e.g. NOC & Core Telecom Facility Visit"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Location */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Location</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    placeholder="e.g. MPT Exchange Center"
                  />
                </div>

                {/* Date */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Date</label>
                  <input
                    type="text"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    placeholder="e.g. Sept 14, 2026"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Category */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                  >
                    <option value="study">Bootcamp & Study</option>
                    <option value="summit">Tech Summit</option>
                    <option value="social">Community Service</option>
                    <option value="field">Industrial Tour</option>
                  </select>
                </div>

                {/* Image URL */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Image URL</label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    placeholder="https://images.unsplash.com/photo-..."
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trip Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 leading-normal"
                  placeholder="Describe the details, lessons learned, or participants of the trip..."
                />
              </div>

              {/* Modal Actions */}
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3 rounded-lg flex items-center gap-2.5 text-xs font-semibold animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <div className="flex items-center justify-end space-x-3 border-t border-slate-150 pt-4">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-250 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{editingTrip ? 'Update Log' : 'Add Log'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
