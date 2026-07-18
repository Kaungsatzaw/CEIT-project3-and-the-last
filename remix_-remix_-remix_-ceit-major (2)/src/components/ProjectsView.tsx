import { useState, useEffect } from 'react';
import { Plus, Trash2, Key, Sparkles, HelpCircle } from 'lucide-react';
import { User } from '../types';

interface ProjectsViewProps {
  currentUser?: User | null;
}

export default function ProjectsView({ currentUser }: ProjectsViewProps) {
  const isGuest = currentUser?.username === 'guest';
  const [boldTexts, setBoldTexts] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const response = await fetch('/api/project-notes');
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data.notes)) {
            setBoldTexts(data.notes);
          }
        }
      } catch (err) {
        console.error('Failed to load project notes:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchNotes();
  }, []);

  const [newText, setNewText] = useState('');

  const handleAddText = async () => {
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot add keys.");
      setTimeout(() => setErrorMsg(null), 5000);
      return;
    }
    if (!newText.trim()) return;
    const addedText = newText.trim();
    
    // Optimistic state update
    const updated = [...boldTexts, addedText];
    setBoldTexts(updated);
    setNewText('');

    try {
      const response = await fetch('/api/project-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: addedText })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to save note to remote database.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error occurred. Guest mode has read-only access.');
      // Revert state
      const res = await fetch('/api/project-notes');
      if (res.ok) {
        const data = await res.json();
        setBoldTexts(data.notes || []);
      }
      setTimeout(() => setErrorMsg(null), 6000);
    }
  };

  const handleDeleteText = async (index: number) => {
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot delete keys.");
      setTimeout(() => setErrorMsg(null), 5000);
      return;
    }
    const textToDelete = boldTexts[index];
    const updated = boldTexts.filter((_, idx) => idx !== index);
    setBoldTexts(updated);

    try {
      const response = await fetch('/api/project-notes/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textToDelete })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to delete note.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error occurred. Guest mode has read-only access.');
      // Revert state
      const res = await fetch('/api/project-notes');
      if (res.ok) {
        const data = await res.json();
        setBoldTexts(data.notes || []);
      }
      setTimeout(() => setErrorMsg(null), 6000);
    }
  };

  const handleUpdateText = async (index: number, val: string) => {
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot modify keys.");
      setTimeout(() => setErrorMsg(null), 5000);
      return;
    }
    const oldVal = boldTexts[index];
    const updated = [...boldTexts];
    updated[index] = val;
    setBoldTexts(updated);

    try {
      if (oldVal !== val) {
        const delResponse = await fetch('/api/project-notes/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: oldVal })
        });
        if (!delResponse.ok) {
          const errData = await delResponse.json();
          throw new Error(errData.error || 'Failed to delete old version during update.');
        }

        const addResponse = await fetch('/api/project-notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: val })
        });
        if (!addResponse.ok) {
          const errData = await addResponse.json();
          throw new Error(errData.error || 'Failed to insert new version during update.');
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error occurred. Guest mode has read-only access.');
      // Revert state
      const res = await fetch('/api/project-notes');
      if (res.ok) {
        const data = await res.json();
        setBoldTexts(data.notes || []);
      }
      setTimeout(() => setErrorMsg(null), 6000);
    }
  };

  return (
    <div className="space-y-8 pb-16 animate-fadeIn max-w-4xl mx-auto">
      {/* Main Focus: Voting Project is Coming */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-900 to-slate-950 text-white rounded-3xl p-8 md:p-12 border border-indigo-950 shadow-xl text-center">
        {/* Decorative ambient blobs */}
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-0 bottom-0 -translate-x-12 translate-y-12 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative max-w-lg mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 rounded-full text-xs font-bold uppercase tracking-widest font-mono">
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            <span>Under Development</span>
          </div>
          
          <h2 className="text-3xl md:text-4xl font-display font-black tracking-tight leading-tight">
            Voting Project is Coming
          </h2>
        </div>
      </div>

      {/* Interactive Key / Bold Text Boxes Section */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium animate-shake text-left">
            ⚠ {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-4">
          <div className="space-y-1 text-left">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-600" />
              <span>Project Key Notes</span>
            </h3>
            <p className="text-slate-400 text-xs">
              Add key notes in highly legible, bold display typography.
            </p>
          </div>
          
          {/* Quick Add Form */}
          {!isGuest && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddText();
                }}
                placeholder="Enter a major key..."
                className="px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 w-48 sm:w-64"
              />
              <button
                onClick={handleAddText}
                className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Key</span>
              </button>
            </div>
          )}
        </div>

        {/* List of Bold Text Boxes */}
        {isLoading ? (
          <div className="py-12 text-center">
            <p className="text-slate-400 text-xs font-mono">Synchronizing portal records with the database...</p>
          </div>
        ) : boldTexts.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/30">
            <p className="text-slate-400 text-xs italic">No keys recorded yet. Add some major keys above.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {boldTexts.map((text, index) => (
              <div
                key={index}
                className="group relative bg-slate-50 hover:bg-slate-100/75 p-4 rounded-xl border border-slate-150 transition-all flex items-center justify-between gap-4"
              >
                <div className="flex-1">
                  <textarea
                    value={text}
                    readOnly={isGuest}
                    onChange={(e) => handleUpdateText(index, e.target.value)}
                    className={`w-full bg-transparent font-black text-slate-950 text-base md:text-lg p-1 rounded resize-none border-none leading-relaxed text-left ${isGuest ? 'focus:outline-none pointer-events-none' : 'focus:outline-none focus:ring-1 focus:ring-indigo-500/30'}`}
                    rows={Math.max(1, Math.ceil(text.length / 50))}
                    style={{ fontWeight: 800 }}
                  />
                  <div className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest mt-1">
                    Key Note #{index + 1}
                  </div>
                </div>

                {!isGuest && (
                  <button
                    onClick={() => handleDeleteText(index)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Remove Key"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
