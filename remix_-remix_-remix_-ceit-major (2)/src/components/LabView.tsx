import { useState, useEffect, FormEvent } from 'react';
import { LabItem, User } from '../types';
import { Save, CheckCircle2, FlaskConical, Eye, Cpu, BookOpen, Trash2, Sparkles, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface LabViewProps {
  currentUser: User | null;
}

export default function LabView({ currentUser }: LabViewProps) {
  const [labs, setLabs] = useState<LabItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchLabs = async () => {
      try {
        const response = await fetch('/api/labs');
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data.labs)) {
            setLabs(data.labs);
          }
        }
      } catch (err) {
        console.error('Failed to fetch persistent physical labs:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchLabs();
  }, []);

  // Current Mode: 'view' (Giving eyes on labs) or 'create' (Be the creator)
  const [mode, setMode] = useState<'view' | 'create'>('view');

  // Creator Mode State
  const [selectedCategory, setSelectedCategory] = useState<'major' | 'minor' | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [creatorName, setCreatorName] = useState(() => currentUser?.username || '');
  const [successMsg, setSuccessMsg] = useState('');
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [labToDelete, setLabToDelete] = useState<LabItem | null>(null);

  useEffect(() => {
    if (currentUser?.username && !creatorName) {
      setCreatorName(currentUser.username);
    }
  }, [currentUser]);

  const handleCategorySelect = (cat: 'major' | 'minor') => {
    setSelectedCategory(cat);
    setSelectedSubject(null); // Reset subject when changing category
  };

  const handleSubjectSelect = (sub: string) => {
    setSelectedSubject(sub);
    setName(`${sub} Session Cluster`);
    // Pre-fill default premium images based on selected subject for high visual polish
    const defaultImages: Record<string, string> = {
      'ICS': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=600',
      'C programming': 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&q=80&w=600',
      'workshop': 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=600',
      'physics': 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=600',
      'chemistry': 'https://images.unsplash.com/photo-1532187863486-abf9d39d66e8?auto=format&fit=crop&q=80&w=600'
    };
    setImageUrl(defaultImages[sub] || '');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || !selectedSubject) return;

    const labCategoryName = selectedCategory === 'major' ? 'Major Subjects' : 'Minor Subjects';

    const labData: LabItem = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      subject: selectedSubject,
      category: labCategoryName,
      creatorName: creatorName.trim() || currentUser?.username || 'Unknown',
    };

    try {
      const response = await fetch('/api/labs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(labData)
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to save lab box configuration.');
      }
      
      const result = await response.json();
      const updated = [...labs, result.lab || labData];
      setLabs(updated);

      // Clear fields & state
      setName('');
      setDescription('');
      setImageUrl('');
      setCreatorName(currentUser?.username || '');
      setSelectedCategory(null);
      setSelectedSubject(null);

      // Show success message & auto switch to view mode
      setSuccessMsg(`"${labData.name}" successfully registered under ${selectedSubject}!`);
      setMode('view');
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err: any) {
      console.error(err);
      setPermissionError(err.message || 'An error occurred while saving the lab box. Guest mode has read-only access.');
      setTimeout(() => setPermissionError(null), 6000);
    }
  };

  const handleDelete = (lab: LabItem) => {
    const isGuest = currentUser?.username === 'guest';
    if (isGuest) {
      setPermissionError("Permission Denied: Guest mode has read-only access and cannot delete any lab.");
      setTimeout(() => setPermissionError(null), 6000);
      return;
    }

    const isRoot = currentUser?.role === 'root' || currentUser?.username?.toLowerCase() === 'cowboimiles';
    const isCreator = lab.creatorName && currentUser?.username && lab.creatorName.trim().toLowerCase() === currentUser.username.trim().toLowerCase();

    if (!isRoot && !isCreator) {
      setPermissionError(`Permission Denied: Only the creator of this lab ("${lab.creatorName || 'Unknown'}") or the root user can delete it.`);
      setTimeout(() => setPermissionError(null), 6000);
      return;
    }

    setLabToDelete(lab);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 animate-fadeIn">
      {/* Dynamic Success Notification */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-3 shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-xs font-bold font-sans">{successMsg}</span>
        </div>
      )}

      {/* Dynamic Permission Error Notification */}
      {permissionError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-3 shadow-sm animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="text-xs font-bold font-sans">{permissionError}</span>
        </div>
      )}

      {/* Mode Selection Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider font-mono">
            Lab Space Controller
          </span>
          <h1 className="text-2xl font-display font-black text-slate-900">
            Physical Lab &amp; Subjects Manager
          </h1>
        </div>

        {/* Selection Boxes for Mode */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-2xs gap-1">
          <button
            onClick={() => setMode('view')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'view'
                ? 'bg-white text-indigo-600 shadow-xs border border-indigo-100/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Giving eyes on labs</span>
          </button>
          {currentUser?.username !== 'guest' && (
            <button
              onClick={() => {
                setMode('create');
                setSelectedCategory(null);
                setSelectedSubject(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === 'create'
                  ? 'bg-white text-indigo-600 shadow-xs border border-indigo-100/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>Be the creator</span>
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: Giving eyes on labs */}
      {mode === 'view' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-400 font-mono uppercase tracking-wider">
              Active Laboratory Workspace Logs
            </h2>
            <span className="text-xs text-slate-400 bg-slate-50 border border-slate-200 px-2 py-1 rounded-md font-mono">
              Total: {labs.length}
            </span>
          </div>

          {labs.length === 0 ? (
            /* Elegant minimalist None container */
            <div className="py-20 text-center border-2 border-dashed border-slate-200 bg-white rounded-3xl max-w-lg mx-auto space-y-4">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                <FlaskConical className="w-6 h-6" />
              </div>
              <h3 className="text-4xl font-display font-black text-slate-300 uppercase tracking-widest">
                None
              </h3>
              <p className="text-slate-500 text-xs font-mono max-w-xs mx-auto">
                No custom laboratories created yet. Go to "Be the creator" to configure your first lab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {labs.map((lab) => (
                <div
                  key={lab.id}
                  className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  {/* Lab Image Header */}
                  {lab.imageUrl && (
                    <div className="relative h-44 w-full bg-slate-100 border-b border-slate-100 overflow-hidden">
                      <img
                        src={lab.imageUrl}
                        alt={lab.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-all duration-550 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3 text-left">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider font-mono">
                            {lab.subject || 'N/A'}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {lab.name}
                          </h3>
                        </div>
                        <button
                          onClick={() => handleDelete(lab)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-all cursor-pointer shrink-0 animate-none"
                          title="Delete Lab configuration"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed font-sans pt-1 border-t border-slate-50">
                        {lab.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 font-mono font-bold uppercase tracking-wider">
                        {lab.category || 'General'}
                      </span>
                      {lab.creatorName && (
                        <span className="text-slate-400 font-sans font-medium text-[10px]">
                          Creator: <strong className="text-slate-600 font-bold">{lab.creatorName}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Be the creator */}
      {mode === 'create' && (
        <div className="space-y-8">
          {/* Main Selection Columns for Categories */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-400 font-mono uppercase tracking-wider text-center sm:text-left">
              Step 1: Choose Subjects Stream
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Major Subjects Column Box */}
              <button
                onClick={() => handleCategorySelect('major')}
                className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                  selectedCategory === 'major'
                    ? 'border-indigo-600 bg-indigo-50/20 text-indigo-900 shadow-md ring-2 ring-indigo-500/10'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-slate-900">Major Subjects</h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-normal max-w-xs">
                  Register specialized engineering modules, including hardware diagnostics &amp; source code loops.
                </p>
              </button>

              {/* Minor Subjects Column Box */}
              <button
                onClick={() => handleCategorySelect('minor')}
                className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                  selectedCategory === 'minor'
                    ? 'border-indigo-600 bg-indigo-50/20 text-indigo-900 shadow-md ring-2 ring-indigo-500/10'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-sm text-slate-900">Minor Subjects</h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-normal max-w-xs">
                  Configure secondary labs, including physics testing, chemistry apparatuses, and mechanical workshops.
                </p>
              </button>
            </div>
          </div>

          {/* Dropped Small Boxes on Selection */}
          {selectedCategory && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4 animate-slideDown">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h2 className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">
                  Step 2: Select Specific Subject Drop-box
                </h2>
              </div>

              {selectedCategory === 'major' ? (
                <div className="grid grid-cols-2 gap-3">
                  {['ICS', 'C programming'].map((subj) => (
                    <button
                      key={subj}
                      onClick={() => handleSubjectSelect(subj)}
                      className={`p-4 rounded-xl border text-center font-bold text-xs transition-all cursor-pointer ${
                        selectedSubject === subj
                          ? 'border-indigo-600 bg-white text-indigo-600 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50/30 hover:border-indigo-300'
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {['workshop', 'physics', 'chemistry'].map((subj) => (
                    <button
                      key={subj}
                      onClick={() => handleSubjectSelect(subj)}
                      className={`p-4 rounded-xl border text-center font-bold text-xs transition-all cursor-pointer ${
                        selectedSubject === subj
                          ? 'border-indigo-600 bg-white text-indigo-600 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50/30 hover:border-indigo-300'
                      }`}
                    >
                      <span className="capitalize">{subj}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Add Box (Registration Form) */}
          {selectedSubject && (
            <div className="bg-white rounded-2xl border border-slate-250 shadow-sm p-6 md:p-8 space-y-6 animate-slideDown">
              <div className="space-y-1 border-b border-slate-100 pb-4 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
                    <span>Create Lab Box</span>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md uppercase font-mono">
                      {selectedSubject}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Register laboratory instance under the specified subject module.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-5">
                {/* Lab Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Lab Name / Module Cluster</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                    placeholder="e.g. Embedded ICS Systems Laboratory"
                  />
                </div>

                {/* Creator Name Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Creator Name</label>
                  <input
                    type="text"
                    required
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                    placeholder="Enter creator's name"
                  />
                </div>

                {/* Attached Image URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Attached Image URL</span>
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                    placeholder="Paste an image URL, or leave the preset"
                  />
                  {imageUrl && (
                    <div className="mt-2.5 relative h-36 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden max-w-sm">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400';
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Lab Description &amp; Equipment Notes</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 leading-normal"
                    placeholder="Enter the purpose of this sandbox, computer clusters, or chemical solutions deployed..."
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end border-t border-slate-100 pt-4 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject(null);
                    }}
                    className="px-4 py-2 border border-slate-250 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    Reset Subject
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Lab Box</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Custom Deletion Confirmation Modal */}
      {labToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 animate-scaleUp">
            <div className="flex items-start gap-3 text-left">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Confirm Lab Deletion</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Are you sure you want to permanently delete the lab box <strong className="text-slate-800">"{labToDelete.name}"</strong>? This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setLabToDelete(null)}
                className="px-4 py-2 border border-slate-250 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await fetch(`/api/labs/${labToDelete.id}`, {
                      method: 'DELETE'
                    });
                    if (!response.ok) {
                      const errData = await response.json();
                      throw new Error(errData.error || 'Failed to delete lab box.');
                    }
                    const updated = labs.filter((l) => l.id !== labToDelete.id);
                    setLabs(updated);
                    setLabToDelete(null);
                    setSuccessMsg(`"${labToDelete.name}" was successfully deleted.`);
                    setTimeout(() => setSuccessMsg(''), 4000);
                  } catch (err: any) {
                    console.error(err);
                    setLabToDelete(null);
                    setPermissionError(err.message || 'An error occurred while deleting. Make sure you are not in view-only Guest mode.');
                    setTimeout(() => setPermissionError(null), 6000);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                Yes, Delete Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
