import { useState, FormEvent, useMemo, useEffect } from 'react';
import { User, Member } from '../types';
import { BATCHES } from './LoginView';
import { INITIAL_MEMBERS } from '../data';
import { UserCheck, Hash, GraduationCap, Lock, Shield, Eye, EyeOff, Loader2, Save, KeyRound, Award, Star, Heart, CheckCircle2, HelpCircle, Radio, Sparkles } from 'lucide-react';

interface ProfileViewProps {
  currentUser: User;
  onProfileUpdate: (updatedUser: User) => void;
}

export default function ProfileView({ currentUser, onProfileUpdate }: ProfileViewProps) {
  const isGuest = currentUser?.username === 'guest';
  const [membersList, setMembersList] = useState<Member[]>(INITIAL_MEMBERS);
  const [connectedMemberId, setConnectedMemberId] = useState<string | null>(null);

  // Sync profile data and active connections mapping on load
  useEffect(() => {
    const loadPortalDatabaseData = async () => {
      try {
        const mRes = await fetch('/api/members');
        if (mRes.ok) {
          const mData = await mRes.json();
          if (mData && Array.isArray(mData.members)) {
            setMembersList(mData.members);
          }
        }

        const cRes = await fetch('/api/profile-connections');
        if (cRes.ok) {
          const cData = await cRes.json();
          if (cData && cData.connections) {
            const activeLink = cData.connections[currentUser.username] || null;
            setConnectedMemberId(activeLink);
          }
        }
      } catch (err) {
        console.error('Failed to synchronize profile portal database:', err);
      }
    };
    loadPortalDatabaseData();
  }, [currentUser.username]);

  // Handle auto-matching of member card on load if not currently connected
  useEffect(() => {
    if (connectedMemberId || membersList.length === 0 || currentUser.username === 'guest') return;

    const normalizedUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
    const matchedCard = membersList.find((m) => {
      const normalizedName = m.name.toLowerCase().replace(/[\s_-]/g, '');
      return normalizedName === normalizedUser;
    });

    if (matchedCard) {
      const autoEstablishLink = async () => {
        try {
          const response = await fetch('/api/profile-connections', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: currentUser.username, memberId: matchedCard.id })
          });
          if (response.ok) {
            setConnectedMemberId(matchedCard.id);
          }
        } catch (e) {
          console.error('Failed to auto-establish profile directory link:', e);
        }
      };
      autoEstablishLink();
    }
  }, [connectedMemberId, membersList, currentUser.username]);

  // Filter members list to only those that match the current user's name
  const matchingMembers = useMemo(() => {
    const normalizedUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
    return membersList.filter((m) => {
      const normalizedName = m.name.toLowerCase().replace(/[\s_-]/g, '');
      return normalizedName === normalizedUser;
    });
  }, [membersList, currentUser.username]);

  const [selectedConnectId, setSelectedConnectId] = useState<string>('');

  useEffect(() => {
    if (matchingMembers.length > 0 && !selectedConnectId) {
      setSelectedConnectId(matchingMembers[0].id);
    }
  }, [matchingMembers, selectedConnectId]);

  const handleConnectProfile = async (memberId: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot connect profile cards.");
      return;
    }
    const member = membersList.find((m) => m.id === memberId);
    if (member) {
      const normalizedName = member.name.toLowerCase().replace(/[\s_-]/g, '');
      const normalizedUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
      if (normalizedName !== normalizedUser) {
        setErrorMsg('Cannot connect: Your registered username must match the member profile name.');
        return;
      }
    }

    try {
      const response = await fetch('/api/profile-connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUser.username, memberId })
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to establish profile directory link.');
      }
      setConnectedMemberId(memberId);
      setSuccessMsg('Successfully linked your user account to your member directory profile card.');
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred. Make sure you are not in view-only Guest mode.');
    }
  };

  const handleDisconnectProfile = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (isGuest) {
      setErrorMsg("Permission Denied: Guest mode has read-only access and cannot disconnect profile cards.");
      return;
    }
    try {
      const response = await fetch(`/api/profile-connections/${currentUser.username}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to disconnect profile directory link.');
      }
      setConnectedMemberId(null);
      setSuccessMsg('Successfully unlinked your user account from your member profile card.');
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred. Make sure you are not in view-only Guest mode.');
    }
  };

  const connectedMember = useMemo(() => {
    return membersList.find((m) => m.id === connectedMemberId) || null;
  }, [connectedMemberId, membersList]);

  // Profile state
  const [username, setUsername] = useState<string>(currentUser.username);
  const [studentId, setStudentId] = useState<string>(currentUser.student_id);
  const [batch, setBatch] = useState<string>(currentUser.batch);
  const [currentPassword, setCurrentPassword] = useState<string>('');
  
  // Password change state
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showCurrentPassword, setShowCurrentPassword] = useState<boolean>(false);
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);

  // Status message state
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    if (isGuest) {
      setErrorMsg('Permission Denied: Guest mode has read-only access and cannot change profile credentials.');
      setIsLoading(false);
      return;
    }

    const trimmedUser = username.trim();
    const trimmedStudentId = studentId.trim();

    if (!trimmedUser) {
      setErrorMsg('Username cannot be empty.');
      setIsLoading(false);
      return;
    }
    if (!currentPassword) {
      setErrorMsg('Please enter your Current Password to verify identity and authorize these changes.');
      setIsLoading(false);
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        setErrorMsg('New password must be at least 6 characters long.');
        setIsLoading(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('New Password and Confirmation Password do not match.');
        setIsLoading(false);
        return;
      }
    }

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          student_id: trimmedStudentId,
          batch,
          current_password: currentPassword,
          new_password: newPassword || undefined
        })
      });

      const text = await response.text();
      let result: any = {};
      try {
        result = text ? JSON.parse(text) : {};
      } catch (e) {
        if (!response.ok) {
          throw new Error(`Server returned error (${response.status}): ${text.substring(0, 100) || response.statusText}`);
        } else {
          throw new Error('Server returned an invalid response.');
        }
      }

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update profile.');
      }

      if (result.user) {
        onProfileUpdate(result.user);
        setSuccessMsg('Profile updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 px-2 space-y-8 animate-fadeIn">
      {/* Title block */}
      <div className="space-y-2">
        <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Shield className="w-6 h-6 text-indigo-600" />
          <span>My Profile Settings</span>
        </h1>
        <p className="text-slate-500 text-xs md:text-sm">
          Review, manage, and update your personal student login identity connected securely to Supabase.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Quick view and badges */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-4 -mt-4" />
            <div className="space-y-4 relative">
              <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center font-display font-extrabold text-white text-xl">
                {username ? username.substring(0, 2).toUpperCase() : 'U'}
              </div>
              <div>
                <h3 className="text-lg font-bold truncate">{username}</h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/30 text-indigo-200 uppercase tracking-widest font-mono mt-1 border border-indigo-400/20">
                  {currentUser.role} Account
                </span>
              </div>
              
              <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-indigo-100">
                <div className="flex justify-between">
                  <span className="text-white/60">Student ID:</span>
                  <span className="font-mono font-semibold">{currentUser.student_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Class Batch:</span>
                  <span className="font-semibold">{currentUser.batch}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Registered:</span>
                  <span>{currentUser.joinedAt ? new Date(currentUser.joinedAt).toLocaleDateString() : 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Student Directory Connection Card */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-100 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 tracking-wider uppercase font-mono">
              <Radio className="w-4 h-4 text-indigo-500 animate-pulse" />
              <span>Directory Connection</span>
            </div>
            
            {connectedMember ? (
              <div className="space-y-3">
                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/60 space-y-1.5 text-left font-sans">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-indigo-600 font-mono tracking-wider">Connected Member ✓</span>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-600 text-white font-mono uppercase">Linked</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{connectedMember.name}</h4>
                  <p className="text-[10px] text-slate-500 font-mono">{connectedMember.year} • {connectedMember.role}</p>
                </div>
                
                <p className="text-[11px] text-slate-500 leading-normal">
                  Your student portal account is connected to your official class directory member card. Your profile indicator will show up in the Directory.
                </p>
                
                <button
                  type="button"
                  onClick={handleDisconnectProfile}
                  className="w-full py-1.5 bg-slate-50 hover:bg-rose-50 border border-slate-150 text-slate-600 hover:text-rose-600 text-[10px] font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Disconnect Profile Card
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-100/60 space-y-1 text-left font-sans">
                  <span className="text-[9px] uppercase font-bold text-amber-700 font-mono tracking-wider">Unlinked Account ⚠</span>
                  <p className="text-[11px] text-amber-900 leading-snug">
                    Your login is not connected to a student card in the member list. Connect below to link them!
                  </p>
                </div>
                
                {matchingMembers.length > 0 ? (
                  <>
                    <div className="space-y-1 text-left">
                      <label htmlFor="connect-select" className="text-[10px] font-bold text-slate-500 font-mono uppercase">
                        Select Member Card:
                      </label>
                      <select
                        id="connect-select"
                        value={selectedConnectId}
                        onChange={(e) => setSelectedConnectId(e.target.value)}
                        className="block w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {matchingMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.year})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => handleConnectProfile(selectedConnectId)}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer transition-colors"
                    >
                      Connect Profile
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 italic text-center py-2 bg-slate-50 rounded-lg border border-slate-100">
                    No matching student directory card found for your username "{currentUser.username}". Only matching/similar names can be connected.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="bg-white/70 backdrop-blur-md rounded-2xl border border-slate-100 p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 tracking-wider uppercase font-mono">
              <Shield className="w-4 h-4 text-indigo-500" />
              <span>Identity Verification</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              We never store your passwords in plain-text. Every credential update is hashed securely with bcrypt on our backend and stored in your private Supabase database.
            </p>
          </div>
        </div>

        {/* Right column: Form */}
        <div className="lg:col-span-2 bg-white/75 backdrop-blur-md rounded-2xl border border-slate-100 shadow-lg p-6 md:p-8">
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            {isGuest && (
              <div className="bg-amber-50 border border-amber-200 text-amber-850 p-4 rounded-xl flex items-center gap-3 animate-fadeIn">
                <Shield className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="text-xs leading-relaxed text-left">
                  <span className="font-bold text-amber-900">Guest Mode (View-Only):</span> You are browsing the student portal under a temporary guest session. Modifying account credentials or unlinking official directory cards is disabled.
                </div>
              </div>
            )}
            
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">
                Personal Student Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Username */}
                <div className="space-y-1.5">
                  <label htmlFor="p-username" className="text-xs font-bold text-slate-500 block">
                    Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserCheck className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="p-username"
                      type="text"
                      required
                      disabled={isLoading || isGuest}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                    />
                  </div>
                </div>

                {/* Student ID */}
                <div className="space-y-1.5">
                  <label htmlFor="p-studentId" className="text-xs font-bold text-slate-500 flex justify-between items-center">
                    <span>Student ID</span>
                    <span className="text-[10px] font-normal text-slate-400 italic">Optional</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Hash className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="p-studentId"
                      type="text"
                      disabled={isLoading || isGuest}
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Batch Select */}
              <div className="space-y-1.5">
                <label htmlFor="p-batch" className="text-xs font-bold text-slate-500 block">
                  Academic Batch
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                  </div>
                  <select
                    id="p-batch"
                    required
                    disabled={isLoading || isGuest}
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all appearance-none cursor-pointer"
                  >
                    {BATCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Password Change block */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-1.5 pb-2 border-b border-slate-50">
                <KeyRound className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-800">
                  Change Password (Optional)
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* New Password */}
                <div className="space-y-1.5">
                  <label htmlFor="p-newPassword" className="text-xs font-bold text-slate-500 block">
                    New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="p-newPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      disabled={isLoading || isGuest}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Leave blank to keep current"
                      className="block w-full pl-10 pr-10 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="space-y-1.5">
                  <label htmlFor="p-confirmPassword" className="text-xs font-bold text-slate-500 block">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="p-confirmPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      disabled={isLoading || isGuest}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="block w-full pl-10 pr-10 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Current Password Verification block */}
            <div className="space-y-4 pt-4 border-t border-slate-100 bg-slate-50/50 -mx-6 md:-mx-8 px-6 md:px-8 py-4 rounded-b-2xl">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label htmlFor="p-currentPassword" className="text-xs font-bold text-slate-700 block">
                    Current Password <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium italic">
                    Required to authorize all modifications
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-indigo-500" />
                  </div>
                  <input
                    id="p-currentPassword"
                    type={showCurrentPassword ? 'text' : 'password'}
                    required={!isGuest}
                    disabled={isLoading || isGuest}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={isGuest ? "Guest identity read-only" : "Verify your identity"}
                    className="block w-full pl-10 pr-10 py-2 border border-slate-300 rounded-lg text-xs md:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Form Messages */}
              {errorMsg && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg font-medium leading-normal animate-shake">
                  ⚠ {errorMsg}
                </p>
              )}

              {successMsg && (
                <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 p-2.5 rounded-lg font-medium leading-normal animate-fadeIn">
                  ✓ {successMsg}
                </p>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || isGuest}
                className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-lg transition-all hover:-translate-y-px duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying and Saving...</span>
                  </>
                ) : isGuest ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Save Disabled (Guest Mode)</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
