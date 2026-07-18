import React, { useState, useEffect } from 'react';
import { ActiveTab, User } from '../types';
import { Users, Sparkles, Edit2, RotateCcw, X, Save, FlaskConical, Plus, Trash2, Map, Loader2, AlertCircle } from 'lucide-react';
import ceitLogo from '../assets/images/ceit_aesthetic_logo_1784195923735.jpg';

interface HomeViewProps {
  onNavigate: (tab: ActiveTab) => void;
  currentUser?: User | null;
}

export default function HomeView({ onNavigate, currentUser }: HomeViewProps) {
  const isGuest = currentUser?.username === 'guest';

  // Logo States
  const [logoUrl, setLogoUrl] = useState(ceitLogo);
  const [logoText, setLogoText] = useState("CEIT Major");
  const [isEditingLogo, setIsEditingLogo] = useState(false);
  const [tempLogoUrl, setTempLogoUrl] = useState('');
  const [tempLogoText, setTempLogoText] = useState('');

  // Gallery States
  const [gallery, setGallery] = useState<{ url: string; tag: string; title: string; note: string }[]>([]);

  // Modal State for Gallery Editor
  const [activeEditIndex, setActiveEditIndex] = useState<number | null>(null);
  const [tempUrl, setTempUrl] = useState('');
  const [tempTag, setTempTag] = useState('');
  const [tempTitle, setTempTitle] = useState('');
  const [tempNote, setTempNote] = useState('');

  // About Major States
  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [aboutHeading, setAboutHeading] = useState("");
  const [aboutParagraph1, setAboutParagraph1] = useState("");
  const [aboutParagraph2, setAboutParagraph2] = useState("");

  const [tempAboutHeading, setTempAboutHeading] = useState('');
  const [tempAboutP1, setTempAboutP1] = useState('');
  const [tempAboutP2, setTempAboutP2] = useState('');

  // Loading & Error feedback states
  const [logoError, setLogoError] = useState<string | null>(null);
  const [isSavingLogo, setIsSavingLogo] = useState(false);

  const [aboutError, setAboutError] = useState<string | null>(null);
  const [isSavingAbout, setIsSavingAbout] = useState(false);

  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [isSavingGallery, setIsSavingGallery] = useState(false);

  // Load from backend on mount
  useEffect(() => {
    const fetchHomeConfig = async () => {
      try {
        const res = await fetch('/api/home-config');
        if (res.ok) {
          const data = await res.json();
          if (data.config) {
            setLogoUrl(data.config.logo_url || ceitLogo);
            setLogoText(data.config.logo_text || "CEIT Major");
            setAboutHeading(data.config.about_heading !== undefined && data.config.about_heading !== null ? data.config.about_heading : "");
            setAboutParagraph1(data.config.about_p1 !== undefined && data.config.about_p1 !== null ? data.config.about_p1 : "");
            setAboutParagraph2(data.config.about_p2 !== undefined && data.config.about_p2 !== null ? data.config.about_p2 : "");
            if (data.config.gallery_images) {
              try {
                setGallery(JSON.parse(data.config.gallery_images));
              } catch (e) {
                setGallery([]);
              }
            } else {
              setGallery([]);
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch home configuration on mount:", err);
      }
    };
    fetchHomeConfig();

    const handleHomeConfigChange = (e: any) => {
      const config = e.detail;
      if (config) {
        if (config.logo_url !== undefined) setLogoUrl(config.logo_url || ceitLogo);
        if (config.logo_text !== undefined) setLogoText(config.logo_text || "CEIT Major");
        if (config.about_heading !== undefined) setAboutHeading(config.about_heading);
        if (config.about_p1 !== undefined) setAboutParagraph1(config.about_p1);
        if (config.about_p2 !== undefined) setAboutParagraph2(config.about_p2);
        if (config.gallery_images !== undefined) {
          try {
            setGallery(typeof config.gallery_images === 'string' ? JSON.parse(config.gallery_images) : config.gallery_images);
          } catch (e) {}
        }
      }
    };
    window.addEventListener('ceit-home-config-changed', handleHomeConfigChange);
    return () => window.removeEventListener('ceit-home-config-changed', handleHomeConfigChange);
  }, []);

  const handleStartEditingLogo = () => {
    if (isGuest) return;
    setTempLogoUrl(logoUrl);
    setTempLogoText(logoText);
    setLogoError(null);
    setIsEditingLogo(true);
  };

  const handleSaveLogo = async () => {
    setIsSavingLogo(true);
    setLogoError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: tempLogoUrl, logo_text: tempLogoText })
      });
      if (response.ok) {
        setLogoUrl(tempLogoUrl);
        setLogoText(tempLogoText);
        setIsEditingLogo(false);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { logo_url: tempLogoUrl, logo_text: tempLogoText }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while saving logo.`);
      }
    } catch (err: any) {
      console.error("Failed to save logo URL and text:", err);
      setLogoError(err.message || "Could not connect to database to save logo. Please try again.");
    } finally {
      setIsSavingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    const defaultUrl = '';
    const defaultText = "CEIT Major";
    setIsSavingLogo(true);
    setLogoError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: defaultUrl, logo_text: defaultText })
      });
      if (response.ok) {
        setLogoUrl(defaultUrl || ceitLogo);
        setLogoText(defaultText);
        setTempLogoUrl(defaultUrl || ceitLogo);
        setTempLogoText(defaultText);
        setIsEditingLogo(false);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { logo_url: defaultUrl || ceitLogo, logo_text: defaultText }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while resetting logo.`);
      }
    } catch (err: any) {
      console.error("Failed to reset logo URL and text:", err);
      setLogoError(err.message || "Failed to reset logo. Check database connection.");
    } finally {
      setIsSavingLogo(false);
    }
  };

  const handleStartEditingAbout = () => {
    if (isGuest) return;
    setTempAboutHeading(aboutHeading);
    setTempAboutP1(aboutParagraph1);
    setTempAboutP2(aboutParagraph2);
    setAboutError(null);
    setIsEditingAbout(true);
  };

  const handleSaveAbout = async () => {
    setIsSavingAbout(true);
    setAboutError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          about_heading: tempAboutHeading,
          about_p1: tempAboutP1,
          about_p2: tempAboutP2
        })
      });
      if (response.ok) {
        setAboutHeading(tempAboutHeading);
        setAboutParagraph1(tempAboutP1);
        setAboutParagraph2(tempAboutP2);
        setIsEditingAbout(false);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: {
            about_heading: tempAboutHeading,
            about_p1: tempAboutP1,
            about_p2: tempAboutP2
          }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while saving About description.`);
      }
    } catch (err: any) {
      console.error("Failed to save About text:", err);
      setAboutError(err.message || "Failed to save About settings. Check database connection.");
    } finally {
      setIsSavingAbout(false);
    }
  };

  const handleOpenEdit = (index: number) => {
    if (isGuest) return;
    const item = gallery[index];
    setActiveEditIndex(index);
    setTempUrl(item.url || '');
    setTempTag(item.tag || '');
    setTempTitle(item.title || '');
    setTempNote(item.note || '');
  };

  const handleSaveItem = async () => {
    if (activeEditIndex === null) return;
    const updated = [...gallery];
    updated[activeEditIndex] = {
      url: tempUrl.trim(),
      tag: tempTag.trim(),
      title: tempTitle.trim(),
      note: tempNote.trim(),
    };
    setIsSavingGallery(true);
    setGalleryError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gallery_images: JSON.stringify(updated) })
      });
      if (response.ok) {
        setGallery(updated);
        setActiveEditIndex(null);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { gallery_images: updated }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while saving slide.`);
      }
    } catch (err: any) {
      console.error("Failed to save gallery item:", err);
      setGalleryError(err.message || "Failed to save slide to database.");
    } finally {
      setIsSavingGallery(false);
    }
  };

  const handleResetGallery = async () => {
    setIsSavingGallery(true);
    setGalleryError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gallery_images: "[]" })
      });
      if (response.ok) {
        setGallery([]);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { gallery_images: [] }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while resetting gallery.`);
      }
    } catch (err: any) {
      console.error("Failed to reset gallery:", err);
      setGalleryError(err.message || "Failed to reset gallery. Check database connection.");
    } finally {
      setIsSavingGallery(false);
    }
  };

  const handleAddSlide = () => {
    if (isGuest) return;
    const newSlide = {
      url: '',
      tag: 'Collaboration',
      title: 'New Slide Title',
      note: 'Enter additional description notes...'
    };
    const updated = [...gallery, newSlide];
    setGallery(updated);
    setGalleryError(null);
    handleOpenEdit(updated.length - 1);
  };

  const handleDeleteSlide = async (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGuest) return;
    const updated = gallery.filter((_, idx) => idx !== index);
    setIsSavingGallery(true);
    setGalleryError(null);
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gallery_images: JSON.stringify(updated) })
      });
      if (response.ok) {
        setGallery(updated);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { gallery_images: updated }
        }));
      } else {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Server error (${response.status}) while deleting slide.`);
      }
    } catch (err: any) {
      console.error("Failed to delete slide:", err);
      setGalleryError(err.message || "Failed to persist slide deletion.");
    } finally {
      setIsSavingGallery(false);
    }
  };

  return (
    <div className="space-y-16 pb-16 animate-fadeIn">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 rounded-2xl md:rounded-3xl shadow-xl border border-slate-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.2),transparent_50%)]" />
        <div className="absolute -bottom-48 -left-48 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-4xl mx-auto px-6 py-20 md:py-28 text-center space-y-6">
          {isEditingLogo ? (
            <div className="max-w-md mx-auto p-5 bg-slate-900/95 border border-slate-800 rounded-2xl shadow-xl space-y-3.5 text-left animate-fadeIn">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                Edit CEIT Logo
              </h3>
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-mono block">
                  Aesthetic Logo URL
                </label>
                <input
                  type="text"
                  value={tempLogoUrl}
                  onChange={(e) => setTempLogoUrl(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-700 bg-slate-950 text-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                  placeholder="Enter logo image URL..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-mono block">
                  Aesthetic Logo Text
                </label>
                <textarea
                  value={tempLogoText}
                  onChange={(e) => setTempLogoText(e.target.value)}
                  rows={2}
                  className="block w-full px-3 py-2 border border-slate-700 bg-slate-950 text-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                  placeholder="Enter logo words..."
                />
              </div>
              {logoError && (
                <div className="bg-rose-950/40 border border-rose-850 text-rose-300 p-2.5 rounded-xl flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{logoError}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1.5">
                <button
                  type="button"
                  disabled={isSavingLogo}
                  onClick={handleResetLogo}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/20 rounded-lg text-xs font-semibold font-mono transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Reset to original default logo"
                >
                  {isSavingLogo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  Reset
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSavingLogo}
                    onClick={() => setIsEditingLogo(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingLogo}
                    onClick={handleSaveLogo}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSavingLogo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Logo</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div 
                onClick={!isGuest ? handleStartEditingLogo : undefined}
                className={`relative ${!isGuest ? 'cursor-pointer group' : ''}`}
                title={!isGuest ? "Click to edit logo" : undefined}
              >
                <img
                  src={logoUrl}
                  alt={logoText}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 md:w-28 md:h-28 rounded-2xl object-cover border border-slate-800 shadow-lg bg-slate-900 transition-transform duration-350 hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ceitLogo;
                  }}
                />
                {!isGuest && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartEditingLogo();
                    }}
                    className="absolute -bottom-1 -right-1 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-700 p-2 rounded-xl shadow-md transition-all cursor-pointer"
                    title="Edit Logo"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 uppercase tracking-widest font-mono">
                  University Major Community
                </span>
              </div>
            </div>
          )}
          <h1 className="text-4xl md:text-6xl font-display font-extrabold text-white tracking-tight leading-none">
            Computer Engineering &amp; Information Technology
          </h1>
          <p className="text-base md:text-lg text-slate-300 max-w-2xl mx-auto font-sans leading-relaxed">
            Welcome to a community where students learn, build, travel, and grow together through cutting-edge technology, teamwork, and engineering curiosity.
          </p>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="scroll-mt-24 space-y-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-1">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider font-mono block">
              About Our Major
            </span>
            <h2 className="text-2xl font-display font-extrabold text-slate-950 tracking-tight">
              Academic Background
            </h2>
          </div>
          {!isGuest && (!isEditingAbout ? (
            <button
              onClick={handleStartEditingAbout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 hover:border-indigo-100 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit About</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSavingAbout}
                onClick={() => setIsEditingAbout(false)}
                className="px-3 py-1.5 border border-slate-200 text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-50 text-xs font-bold rounded-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingAbout}
                onClick={handleSaveAbout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingAbout ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {isEditingAbout ? (
          <div className="space-y-4 animate-fadeIn">
            {aboutError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-3 shadow-xs">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 animate-bounce" />
                <span className="text-xs font-semibold font-sans">{aboutError}</span>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-slate-50/50 p-6 rounded-2xl border border-slate-200">
              <div className="lg:col-span-5 space-y-3">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider font-mono block">
                Edit Section Heading
              </label>
              <textarea
                value={tempAboutHeading}
                onChange={(e) => setTempAboutHeading(e.target.value)}
                rows={3}
                className="block w-full px-3 py-2.5 border border-slate-250 rounded-xl text-sm font-sans bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-bold leading-snug"
                placeholder="Learning technology with purpose, discipline..."
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider font-mono block">
                  Paragraph 1
                </label>
                <textarea
                  value={tempAboutP1}
                  onChange={(e) => setTempAboutP1(e.target.value)}
                  rows={4}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-600 leading-relaxed"
                  placeholder="First paragraph describing the major..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider font-mono block">
                  Paragraph 2
                </label>
                <textarea
                  value={tempAboutP2}
                  onChange={(e) => setTempAboutP2(e.target.value)}
                  rows={4}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-600 leading-relaxed"
                  placeholder="Second paragraph detailing lab work, collaboration, etc..."
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h3 className="text-2xl md:text-3xl font-display font-bold text-slate-950 tracking-tight leading-tight">
                {aboutHeading}
              </h3>
            </div>
            <div className="lg:col-span-7 bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-4 text-slate-600 leading-relaxed text-sm md:text-base animate-fadeIn">
              {aboutParagraph1 && <p>{aboutParagraph1}</p>}
              {aboutParagraph2 && <p>{aboutParagraph2}</p>}
            </div>
          </div>
        )}
      </section>

      {/* Gallery Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider font-mono">
              Image Gallery
            </span>
            <h2 className="text-2xl font-display font-bold text-slate-900">
              Moments from our academic life
            </h2>
          </div>
          {!isGuest && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleAddSlide}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                title="Add a custom photo to the gallery"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Slide</span>
              </button>
              <button
                onClick={handleResetGallery}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer shadow-sm"
                title="Reset gallery photos to default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Photos</span>
              </button>
            </div>
          )}
        </div>

        {gallery.length === 0 ? (
          <div className="col-span-full py-16 text-center border border-dashed border-slate-200 bg-white rounded-2xl shadow-sm space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
              <Sparkles className="w-6 h-6 text-slate-300" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-800 text-sm font-semibold">Empty Image Gallery</p>
              <p className="text-slate-400 text-xs max-w-sm mx-auto">
                No photos are currently in the gallery. {!isGuest && 'Use the button below or at the top right to register dynamic slides!'}
              </p>
            </div>
            {!isGuest && (
              <button
                onClick={handleAddSlide}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Your First Photo Slide</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {gallery.map((img, i) => (
              <div
                key={i}
                className="group relative overflow-hidden rounded-xl border border-slate-150 bg-slate-100 aspect-square shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <img
                  src={img.url && img.url.trim() ? img.url.trim() : 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400'}
                  alt={img.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400';
                  }}
                />
                
                {/* Overlay with details */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 text-left">
                  <span className="text-[9px] font-bold text-indigo-300 uppercase tracking-widest font-mono mb-1">
                    {img.tag || 'Gallery'}
                  </span>
                  <p className="text-xs font-bold text-white leading-tight">{img.title || 'Untitled Moment'}</p>
                  {img.note && (
                    <p className="text-[10px] text-slate-300 leading-snug mt-1 line-clamp-3">
                      {img.note}
                    </p>
                  )}
                </div>

                {/* Floating Action Buttons */}
                {!isGuest && (
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <button
                      onClick={() => handleOpenEdit(i)}
                      className="p-1.5 rounded-lg bg-slate-900/85 text-white hover:bg-indigo-600 border border-slate-700/50 shadow-lg cursor-pointer flex items-center justify-center"
                      title="Edit this gallery slide"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteSlide(i, e)}
                      className="p-1.5 rounded-lg bg-slate-900/85 text-white hover:bg-rose-600 border border-slate-700/50 shadow-lg cursor-pointer flex items-center justify-center"
                      title="Delete slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Editor Dialog */}
      {activeEditIndex !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-6 relative max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-150 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded bg-indigo-50 text-indigo-600">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm md:text-base">
                    Edit Gallery Slide
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">
                    Slot #{activeEditIndex + 1} of {gallery.length}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveEditIndex(null)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Inputs */}
            <div className="space-y-4">
              {/* Preview Thumbnail */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 block font-mono uppercase">Live Slide Preview</label>
                <div className="relative h-44 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                  {tempUrl && tempUrl.trim() ? (
                    <img
                      src={tempUrl.trim()}
                      alt="Gallery Preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400';
                      }}
                    />
                  ) : (
                    <div className="text-xs text-slate-400 italic">No image URL specified.</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-4 text-left">
                    <span className="text-[9px] font-bold text-indigo-300 uppercase tracking-widest font-mono">
                      {tempTag || 'Category Tag'}
                    </span>
                    <p className="text-xs font-bold text-white">{tempTitle || 'Your Slide Title'}</p>
                    {tempNote && (
                      <p className="text-[10px] text-slate-300 mt-0.5 line-clamp-2">
                        {tempNote}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Image URL Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Image URL</label>
                <input
                  type="text"
                  required
                  value={tempUrl}
                  onChange={(e) => setTempUrl(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  placeholder="Paste an external image link (e.g., Unsplash, Imgur, etc.)"
                />
              </div>

              {/* Photo Presets Suggestions */}
              <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono block mb-1.5">
                  Suggested Tech Presets
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { name: 'Workspace', url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=400' },
                    { name: 'Hardware', url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=400' },
                    { name: 'Software', url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=400' },
                    { name: 'Collaboration', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=400' }
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTempUrl(preset.url)}
                      className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-[10px] text-slate-600 font-bold transition-all truncate text-center cursor-pointer shadow-2xs"
                      title={preset.name}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid for Tag and Title */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Category Tag</label>
                  <input
                    type="text"
                    required
                    value={tempTag}
                    onChange={(e) => setTempTag(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    placeholder="e.g. Collaboration"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Slide Title</label>
                  <input
                    type="text"
                    required
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    placeholder="e.g. CEIT Code Lab"
                  />
                </div>
              </div>

              {/* Description/Note Area */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Additional Description Note</label>
                <textarea
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  rows={2}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-normal text-slate-800"
                  placeholder="e.g. Multi-disciplinary collaborative zone featuring custom cluster networks..."
                />
              </div>
            </div>

            {/* Modal Actions */}
            {galleryError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{galleryError}</span>
              </div>
            )}
            <div className="flex items-center justify-end space-x-3 border-t border-slate-150 pt-4">
              <button
                type="button"
                disabled={isSavingGallery}
                onClick={() => setActiveEditIndex(null)}
                className="px-4 py-2 border border-slate-250 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingGallery}
                onClick={handleSaveItem}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingGallery ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Navigation Section */}
      <section className="bg-slate-50 p-8 rounded-2xl border border-slate-100 space-y-6">
        <div className="space-y-1">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
            Quick Navigation
          </span>
          <h2 className="text-2xl font-display font-bold text-slate-900">
            Explore the Major Portal
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => onNavigate('members')}
            className="group flex flex-col text-left p-5 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-indigo-100 hover:shadow-md transition-all text-slate-800 focus:outline-none cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-slate-900 mt-4 group-hover:text-indigo-600 transition-colors">
              Member Directory
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              Meet class representatives, system administrators, and active club members.
            </p>
          </button>

          <button
            onClick={() => onNavigate('trips')}
            className="group flex flex-col text-left p-5 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-emerald-100 hover:shadow-md transition-all text-slate-800 focus:outline-none cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Map className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-slate-900 mt-4 group-hover:text-emerald-600 transition-colors">
              Field Trips
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              See the summary of past student bootcamps, telecom NOC tours, and research panels.
            </p>
          </button>

          <button
            onClick={() => onNavigate('lab')}
            className="group flex flex-col text-left p-5 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-pink-100 hover:shadow-md transition-all text-slate-800 focus:outline-none cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-pink-50 text-pink-600 flex items-center justify-center group-hover:bg-pink-600 group-hover:text-white transition-all">
              <FlaskConical className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-sm text-slate-900 mt-4 group-hover:text-pink-600 transition-colors">
              Lab
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              Manage custom laboratory configurations, research experiments, and equipment logs.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
}
