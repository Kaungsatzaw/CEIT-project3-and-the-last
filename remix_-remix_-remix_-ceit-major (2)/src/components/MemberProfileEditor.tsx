import { useState, KeyboardEvent, useMemo, FormEvent } from 'react';
import { Member } from '../types';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Award, 
  Plus, 
  X, 
  Camera, 
  Save, 
  RotateCcw, 
  GraduationCap, 
  Bookmark, 
  Briefcase, 
  Code,
  FileText,
  ShieldAlert,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface MemberProfileEditorProps {
  member: Member;
  isAuthorized?: boolean;
  onBack: () => void;
  onUpdate: (updatedFields: Partial<Member>) => Promise<void> | void;
}

const AVATAR_COLORS = [
  { name: 'Indigo', value: 'bg-indigo-600 text-white' },
  { name: 'Emerald', value: 'bg-emerald-600 text-white' },
  { name: 'Purple', value: 'bg-purple-600 text-white' },
  { name: 'Pink', value: 'bg-pink-600 text-white' },
  { name: 'Blue', value: 'bg-blue-600 text-white' },
  { name: 'Orange', value: 'bg-orange-600 text-white' },
  { name: 'Rose', value: 'bg-rose-600 text-white' },
  { name: 'Sky', value: 'bg-sky-500 text-white' },
  { name: 'Amber', value: 'bg-amber-600 text-white' },
  { name: 'Teal', value: 'bg-teal-600 text-white' }
];

export default function MemberProfileEditor({ member, isAuthorized = true, onBack, onUpdate }: MemberProfileEditorProps) {
  // Input states
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role);
  const [year, setYear] = useState(member.year);
  const [email, setEmail] = useState(member.email);
  const [bio, setBio] = useState(member.bio || '');
  const [imageUrl, setImageUrl] = useState(member.imageUrl || '');
  const [category, setCategory] = useState<Member['category']>(member.category || 'member');
  const [label, setLabel] = useState(member.label || '');
  const [avatarColor, setAvatarColor] = useState(member.avatarColor || 'bg-indigo-600 text-white');

  // Skills tagger state
  const [skills, setSkills] = useState<string[]>(member.skills || []);
  const [skillInput, setSkillInput] = useState('');

  // Status flags
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Add a skill tag
  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
    }
    setSkillInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  // Submit profile edits
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthorized) return;
    setIsSaving(true);
    setSaveError(null);
    setIsSaved(false);

    try {
      await onUpdate({
        name: name.trim(),
        role: role.trim(),
        year,
        email: email.trim(),
        bio: bio.trim(),
        imageUrl: imageUrl.trim(),
        category,
        label: label.trim(),
        skills,
        avatarColor
      });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (err: any) {
      console.error("Failed saving member details:", err);
      setSaveError(err.message || "Failed to save profile changes. Please verify database connection.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 animate-fadeIn" id={`member-profile-editor-${member.id}`}>
      {/* Navigation Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Directory</span>
        </button>
        <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider uppercase bg-slate-150/50 px-2 py-0.5 rounded">
          Member Profile Configurator
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT COLUMN: LIVE CARD PREVIEW ================= */}
        <div className="lg:col-span-4 space-y-4">
          <div className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono pl-1">
            Live Card Preview
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5 relative overflow-hidden transition-all duration-300">
            {/* Upper Badge Row */}
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                {imageUrl && imageUrl.trim() ? (
                  <img
                    src={imageUrl.trim()}
                    alt={name || 'User Profile'}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shadow-sm"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      // Fallback if image fails to load
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-display font-black text-sm shrink-0 shadow-sm ${avatarColor}`}>
                    {(name || 'U')
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm md:text-base leading-tight">
                    {name || 'Full Name'}
                  </h3>
                  <p className="text-[10px] font-semibold text-slate-400 font-mono mt-0.5">{year}</p>
                </div>
              </div>

              {/* Tag/Category Badge */}
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold border uppercase tracking-wider ${
                category === 'representative'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                  : category === 'EC'
                  ? 'bg-rose-50 text-rose-700 border-rose-100'
                  : 'bg-slate-50 text-slate-600 border-slate-100'
              }`}>
                {category === 'representative' ? 'Rep' : category === 'EC' ? 'EC' : 'Member'}
              </span>
            </div>

            {/* Custom Special Status Label */}
            {label ? (
              <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-indigo-500/10 text-indigo-700 border border-indigo-500/20 animate-pulse">
                ★ {label}
              </div>
            ) : null}

            {/* Role Title block */}
            <div className="space-y-1">
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Role / Designation</div>
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                <span>{role || 'Student major'}</span>
              </p>
            </div>

            {/* Email block */}
            {email ? (
              <div className="space-y-1">
                <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Email Address</div>
                <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate font-mono">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{email}</span>
                </p>
              </div>
            ) : null}

            {/* Bio / Description / Notes Section */}
            <div className="space-y-1 pt-1 border-t border-slate-100/80">
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono">Biographical Notes</div>
              {bio ? (
                <p className="text-[11px] text-slate-600 leading-normal font-sans italic">
                  "{bio}"
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 italic">No notes or bio provided.</p>
              )}
            </div>

            {/* Skills Panel */}
            <div className="space-y-2 pt-1 border-t border-slate-100/80">
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
                <Code className="w-3 h-3 text-slate-400" />
                <span>Skills &amp; Expertise</span>
              </div>
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-50 text-slate-600 border border-slate-150"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-slate-400 italic">No skills defined yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: EDIT FORM ================= */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
          <form onSubmit={handleSave} className="space-y-6">
            {!isAuthorized && (
              <div className="bg-amber-50 border border-amber-200 text-amber-850 p-4 rounded-xl flex items-center gap-3 mb-4 animate-fadeIn">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold">Read-Only Mode:</span> You are not authorized to edit this student's profile. Only the profile owner or the root user can make updates.
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <User className="w-5 h-5 text-indigo-600" />
                <span>{isAuthorized ? "Edit Student Profile Details" : "View Student Profile Details"}</span>
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isAuthorized 
                  ? "Changes will take place instantly in your browser session. Use the directory to browse all student class assets."
                  : "Browsing student profile assets in read-only mode."
                }
              </p>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Full Student Name</label>
                <input
                  type="text"
                  required
                  disabled={!isAuthorized}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-75 disabled:bg-slate-100"
                  placeholder="e.g. Kaung Zaw Zaw"
                />
              </div>

              {/* Role Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Role / Designation Title</label>
                <input
                  type="text"
                  required
                  disabled={!isAuthorized}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-75 disabled:bg-slate-100"
                  placeholder="e.g. Lead Developer, Major Member"
                />
              </div>

              {/* Academic Year */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Academic Year Batch</label>
                <select
                  value={year}
                  disabled={!isAuthorized}
                  onChange={(e) => setYear(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-75 disabled:bg-slate-100"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>

              {/* Role Group Tag */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Leadership Group Category</label>
                <select
                  value={category}
                  disabled={!isAuthorized}
                  onChange={(e) => setCategory(e.target.value as Member['category'])}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-75 disabled:bg-slate-100"
                >
                  <option value="member">General Class Member</option>
                  <option value="EC">Executive Committee (EC)</option>
                  <option value="representative">SSA Class Representative</option>
                </select>
              </div>

              {/* Custom Status Note Label */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Custom Status Label / Badge Note</label>
                <input
                  type="text"
                  disabled={!isAuthorized}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-75 disabled:bg-slate-100"
                  placeholder="e.g. Star Performer, Top Student (Optional)"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Email Address</label>
                <input
                  type="email"
                  disabled={!isAuthorized}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-75 disabled:bg-slate-100"
                  placeholder="e.g. student@univ.edu"
                />
              </div>
            </div>

            {/* Profile Image URL */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block">Profile Image URL</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Camera className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  disabled={!isAuthorized}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="block w-full pl-10 pr-4 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-75 disabled:bg-slate-100"
                  placeholder="Paste an unsplash or external image link (leave blank for letter avatar)"
                />
              </div>
            </div>

            {/* Avatar Color selector if no image URL */}
            {!imageUrl && (
              <div className="space-y-2 bg-slate-50/80 p-3 rounded-lg border border-slate-100">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                  Select Letter Avatar Color Style
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_COLORS.map((col) => (
                    <button
                      key={col.value}
                      type="button"
                      disabled={!isAuthorized}
                      onClick={() => setAvatarColor(col.value)}
                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all border disabled:opacity-75 ${
                        avatarColor === col.value 
                          ? 'border-indigo-500 ring-2 ring-indigo-500/25 scale-105' 
                          : 'border-slate-200 hover:border-slate-300'
                      } ${col.value}`}
                    >
                      {col.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Biography Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block flex justify-between">
                <span>Biographical Notes &amp; Personal Info</span>
                <span className="text-[10px] text-slate-400 italic">This field can be blank</span>
              </label>
              <div className="relative">
                <textarea
                  value={bio}
                  disabled={!isAuthorized}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="block w-full px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed disabled:opacity-75 disabled:bg-slate-100 animate-none"
                  placeholder="Tell us about yourself... This field is blank by default."
                />
              </div>
            </div>

            {/* Skills Tags Configurator */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">Skills &amp; Expertise Tags</label>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Provide descriptive tags (like React, Tailwind, SQL, hardware) for search ranking and index display.
                </p>
              </div>

              {/* Skills Display list with delete X buttons */}
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border border-slate-100 rounded-lg max-h-28 overflow-y-auto">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-150 animate-fadeIn"
                    >
                      {skill}
                      <button
                        type="button"
                        disabled={!isAuthorized}
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-indigo-400 hover:text-indigo-600 focus:outline-none transition-colors disabled:opacity-50"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-slate-400 italic">No skills defined yet. Add some below.</p>
              )}

              {/* Skills input line */}
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!isAuthorized}
                  placeholder="Enter skill name (e.g. Flutter) and press Add or Enter"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 px-3 py-2 border border-slate-250 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-75 disabled:bg-slate-100"
                />
                <button
                  type="button"
                  disabled={!isAuthorized}
                  onClick={handleAddSkill}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:bg-indigo-400"
                >
                  Add Tag
                </button>
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="flex flex-col space-y-4 border-t border-slate-100 pt-5 mt-6">
              {saveError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg flex items-center gap-2.5 text-xs font-semibold animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onBack}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  {isAuthorized ? "Cancel Edits" : "Go Back"}
                </button>
                
                <div className="flex items-center gap-3">
                  {isSaved && (
                    <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-150 animate-fadeIn">
                      ✓ Changes Saved Successfully!
                    </span>
                  )}
                  {isAuthorized ? (
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Profile Details</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 font-medium">
                      Read-Only Mode
                    </span>
                  )}
                </div>
              </div>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
