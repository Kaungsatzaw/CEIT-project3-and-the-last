import { useState, useEffect, useMemo, KeyboardEvent } from 'react';
import { INITIAL_MEMBERS } from '../data';
import { User, Member } from '../types';
import { Search, Mail, Code, ShieldAlert, Award, UserCheck, Heart, Plus, X, Edit2, RotateCcw, Link2, Unlink, Sparkles, CheckCircle, Star, Shuffle } from 'lucide-react';
import MemberProfileEditor from './MemberProfileEditor';

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface MembersViewProps {
  currentUser: User;
}

export default function MembersView({ currentUser }: MembersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'1st' | '2nd' | 'ssa'>('1st');
  const [registeredUsers, setRegisteredUsers] = useState<Array<{ username: string; student_id: string; batch: string }>>([]);
  const [profileConnections, setProfileConnections] = useState<Record<string, string>>({});
  const [shuffled1stYearIds, setShuffled1stYearIds] = useState<string[]>([]);

  // State for complete student profiles
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load registered users, members, and connections from remote API
  useEffect(() => {
    const fetchRegisteredUsers = async () => {
      try {
        const res = await fetch('/api/auth/registered-users');
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.users)) {
            setRegisteredUsers(data.users);
          }
        }
      } catch (e) {
        console.error('Failed to fetch registered users:', e);
      }
    };

    const fetchDatabasePortalData = async () => {
      try {
        // Fetch persistent members directory
        const mRes = await fetch('/api/members');
        if (mRes.ok) {
          const mData = await mRes.json();
          if (mData && Array.isArray(mData.members)) {
            setMembers(mData.members);
          }
        }

        // Fetch profile connections mapping table
        const cRes = await fetch('/api/profile-connections');
        if (cRes.ok) {
          const cData = await cRes.json();
          if (cData && cData.connections) {
            setProfileConnections(cData.connections);
          }
        }
      } catch (e) {
        console.error('Failed to fetch permanent database members/connections:', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRegisteredUsers();
    fetchDatabasePortalData();

    // Auto shuffle 1st year members on load
    const firstYearIds = INITIAL_MEMBERS.filter(m => m.year === '1st Year').map(m => m.id);
    setShuffled1stYearIds(shuffleArray(firstYearIds));
  }, []);

  const handleShuffle1stYear = () => {
    const firstYearIds = members.filter(m => m.year === '1st Year').map(m => m.id);
    setShuffled1stYearIds(shuffleArray(firstYearIds));
  };

  const handleUpdateMemberProfile = async (memberId: string, updatedFields: Partial<Member>) => {
    // Optimistically update frontend state
    const updated = members.map((m) => {
      if (m.id === memberId) {
        return { ...m, ...updatedFields };
      }
      return m;
    });
    setMembers(updated);
    
    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to persist member updates.');
      }
    } catch (err: any) {
      console.error('Remote member profile update failed:', err);
      // Revert frontend state on failure
      const revertedRes = await fetch('/api/members');
      if (revertedRes.ok) {
        const revertedData = await revertedRes.json();
        if (revertedData && Array.isArray(revertedData.members)) {
          setMembers(revertedData.members);
        }
      }
      throw err;
    }
  };

  const handleUpdateMemberData = (memberId: string, newSkills: string[], newLabel: string) => {
    handleUpdateMemberProfile(memberId, { skills: newSkills, label: newLabel });
  };

  const handleResetSkills = async () => {
    try {
      setMembers(INITIAL_MEMBERS);
      setSelectedMemberId(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Connect profile trigger
  const handleConnectMember = async (memberId: string, usernameToLink: string) => {
    const targetMember = members.find((m) => m.id === memberId);
    if (targetMember) {
      const normalizedMemberName = targetMember.name.toLowerCase().replace(/[\s_-]/g, '');
      const normalizedUsername = usernameToLink.toLowerCase().replace(/[\s_-]/g, '');
      const isAllowedMatch = normalizedMemberName === normalizedUsername ||
        (normalizedMemberName === 'nanhsuhlaing' && normalizedUsername === 'nansuhlaing') ||
        (normalizedMemberName === 'nansuhlaing' && normalizedUsername === 'nanhsuhlaing');
      if (!isAllowedMatch) {
        console.warn('Cannot connect: Names do not match');
        return;
      }
    }
    const updated = { ...profileConnections, [usernameToLink]: memberId };
    setProfileConnections(updated);

    try {
      const response = await fetch('/api/profile-connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameToLink, memberId })
      });
      if (!response.ok) {
        throw new Error('Failed to save connection.');
      }
    } catch (err) {
      console.error('Remote connection save failed:', err);
    }
  };

  const handleDisconnectMember = async (usernameToUnlink: string) => {
    const updated = { ...profileConnections };
    delete updated[usernameToUnlink];
    setProfileConnections(updated);

    try {
      const response = await fetch(`/api/profile-connections/${usernameToUnlink}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        throw new Error('Failed to remove connection.');
      }
    } catch (err) {
      console.error('Remote connection deletion failed:', err);
    }
  };

  // Filter members based on search query
  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const query = searchQuery.toLowerCase();
      return (
        member.name.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query) ||
        member.skills.some((skill) => skill.toLowerCase().includes(query)) ||
        member.bio.toLowerCase().includes(query) ||
        (member.label && member.label.toLowerCase().includes(query))
      );
    });
  }, [members, searchQuery]);

  // Unified selections replacing column arrays
  const activeMembersList = useMemo(() => {
    if (activeFilter === '1st') {
      const firstYear = filteredMembers.filter((m) => m.year === '1st Year');
      if (shuffled1stYearIds.length > 0) {
        return [...firstYear].sort((a, b) => {
          const idxA = shuffled1stYearIds.indexOf(a.id);
          const idxB = shuffled1stYearIds.indexOf(b.id);
          if (idxA === -1 && idxB === -1) return 0;
          if (idxA === -1) return 1;
          if (idxB === -1) return -1;
          return idxA - idxB;
        });
      }
      return firstYear;
    } else if (activeFilter === '2nd') {
      // Includes May Thiri Kyaw because her year is '2nd Year'
      return filteredMembers.filter((m) => m.year === '2nd Year');
    } else {
      // SSA includes May Thiri Kyaw (who has id 'y2-ec-1' and role/category as representative)
      return filteredMembers.filter((m) => m.category === 'representative' || m.id === 'y2-ec-1');
    }
  }, [filteredMembers, activeFilter, shuffled1stYearIds]);

  if (selectedMemberId) {
    const currentMember = members.find((m) => m.id === selectedMemberId);
    if (currentMember) {
      const isGuest = currentUser && currentUser.username === 'guest';
      
      // 1. Check if root user
      const isRoot = !isGuest && currentUser && (currentUser.username.toLowerCase() === 'cowboimiles' || (currentUser.role as string) === 'root');
      
      // 2. Check if owner
      const explicitUsername = Object.keys(profileConnections).find(
        (userKey) => profileConnections[userKey] === currentMember.id
      );
      const isExplicitOwner = !isGuest && explicitUsername && explicitUsername === currentUser.username;
      
      const normalizedMemberName = currentMember.name.toLowerCase().replace(/[\s_-]/g, '');
      const normalizedCurrentUser = currentUser ? currentUser.username.toLowerCase().replace(/[\s_-]/g, '') : '';
      const isAutoMatchedOwner = !isGuest && (
        normalizedMemberName === normalizedCurrentUser ||
        (normalizedMemberName === 'nanhsuhlaing' && normalizedCurrentUser === 'nansuhlaing') ||
        (normalizedMemberName === 'nansuhlaing' && normalizedCurrentUser === 'nanhsuhlaing')
      );

      const isAuthorized = !isGuest && (isRoot || isExplicitOwner || isAutoMatchedOwner);

      return (
        <MemberProfileEditor
          member={currentMember}
          isAuthorized={isAuthorized}
          onBack={() => setSelectedMemberId(null)}
          onUpdate={(updatedFields) => handleUpdateMemberProfile(selectedMemberId, updatedFields)}
        />
      );
    }
  }

  return (
    <div className="space-y-8 pb-16 animate-fadeIn" id="members-directory-view">
      {/* Real-time search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm" id="members-search-bar">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-indigo-500" />
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student council by name, skills, or role..."
            className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
          />
        </div>
        <div className="flex items-center gap-4">
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline cursor-pointer"
            >
              Clear Search
            </button>
          )}
          {currentUser && currentUser.username !== 'guest' && (
            <button
              onClick={handleResetSkills}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-250 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold transition-colors cursor-pointer"
              title="Reset all skills to empty"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Skills</span>
            </button>
          )}
        </div>
      </div>

      {/* Modern Switch Box Year & SSA Selector */}
      <div className="flex justify-center" id="members-filter-switch-container">
        <div className="bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-sm flex gap-1.5">
          <button
            onClick={() => setActiveFilter('1st')}
            className={`px-6 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeFilter === '1st'
                ? 'bg-white text-indigo-600 shadow-md scale-[1.02]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4 text-indigo-500" />
            <span>First Year (1st Year)</span>
          </button>

          <button
            onClick={() => setActiveFilter('2nd')}
            className={`px-6 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeFilter === '2nd'
                ? 'bg-white text-indigo-600 shadow-md scale-[1.02]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Star className="w-4 h-4 text-indigo-500" />
            <span>Second Year (2nd Year)</span>
          </button>

          <button
            onClick={() => setActiveFilter('ssa')}
            className={`px-6 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeFilter === 'ssa'
                ? 'bg-white text-indigo-600 shadow-md scale-[1.02]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-4 h-4 text-indigo-500" />
            <span>SSA Representatives</span>
          </button>
        </div>
      </div>

      {/* Grid of Members (Unified Layout replacing Columns) */}
      <section className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 font-display">
              {activeFilter === '1st' && 'First Year Student Roll'}
              {activeFilter === '2nd' && 'Second Year Leadership & EC'}
              {activeFilter === 'ssa' && 'SSA Representative Council'}
            </h2>
            <p className="text-xs text-slate-500">
              {activeFilter === '1st' && 'Showing all first-year committee officers and major students.'}
              {activeFilter === '2nd' && 'Showing May Thiri Kyaw and class leadership for second-year CEIT.'}
              {activeFilter === 'ssa' && 'Showing high-level class student association representatives.'}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {activeFilter === '1st' && (
              <button
                onClick={handleShuffle1stYear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 border border-indigo-150 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs hover:shadow-sm"
                title="Shuffle First Year Members"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle Members</span>
              </button>
            )}
            <span className="text-xs font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full font-mono">
              {activeMembersList.length} members
            </span>
          </div>
        </div>

        {activeMembersList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeMembersList.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                currentUser={currentUser}
                registeredUsers={registeredUsers}
                profileConnections={profileConnections}
                onConnectMember={handleConnectMember}
                onDisconnectMember={handleDisconnectMember}
                onUpdateMember={handleUpdateMemberData}
                onClickName={setSelectedMemberId}
              />
            ))}
          </div>
        ) : (
          <EmptyState message="No students found matching current search queries." />
        )}
      </section>
    </div>
  );
}

// Reusable elegant MemberCard Component
interface MemberCardProps {
  member: Member;
  currentUser: User;
  registeredUsers: Array<{ username: string; student_id: string; batch: string }>;
  profileConnections: Record<string, string>;
  onConnectMember: (memberId: string, username: string) => void;
  onDisconnectMember: (username: string) => void;
  onUpdateMember: (memberId: string, skills: string[], label: string) => void;
  onClickName: (memberId: string) => void;
  key?: string;
}

function MemberCard({
  member,
  currentUser,
  registeredUsers,
  profileConnections,
  onConnectMember,
  onDisconnectMember,
  onUpdateMember,
  onClickName
}: MemberCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [tempSkills, setTempSkills] = useState<string[]>(member.skills);
  const [tempLabel, setTempLabel] = useState<string>(member.label || '');

  // Sync state if member skills/label change (e.g. on global reset)
  useMemo(() => {
    setTempSkills(member.skills);
    setTempLabel(member.label || '');
  }, [member.skills, member.label]);

  const handleAddSkill = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !tempSkills.includes(trimmed)) {
      setTempSkills([...tempSkills, trimmed]);
    }
    setInputValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setTempSkills(tempSkills.filter((s) => s !== skillToRemove));
  };

  const handleSave = () => {
    onUpdateMember(member.id, tempSkills, tempLabel);
    setIsEditing(false);
  };

  // Determine Connection Status
  const connectionDetails = useMemo(() => {
    // 1. Explicit connection by localStorage connection mapping
    const explicitUsername = Object.keys(profileConnections).find(
      (userKey) => profileConnections[userKey] === member.id
    );

    if (explicitUsername) {
      const exists = registeredUsers.some((u) => u.username === explicitUsername);
      if (exists) {
        return { isConnected: true, username: explicitUsername };
      }
    }

    // 2. Automatic matching fallback by name (e.g. Kaung Sett Zaw matches KaungSettZaw)
    const normalizedMemberName = member.name.toLowerCase().replace(/[\s_-]/g, '');
    const matchedRegistered = registeredUsers.find((u) => {
      const normalizedUser = u.username.toLowerCase().replace(/[\s_-]/g, '');
      return normalizedUser === normalizedMemberName;
    });

    if (matchedRegistered) {
      return { isConnected: true, username: matchedRegistered.username };
    }

    return { isConnected: false, username: null };
  }, [member.id, member.name, registeredUsers, profileConnections]);

  const isCurrentUserThisMember = useMemo(() => {
    if (connectionDetails.isConnected && connectionDetails.username === currentUser.username) {
      return true;
    }
    // Also true if automatic matching would hold for current user
    const normalizedMemberName = member.name.toLowerCase().replace(/[\s_-]/g, '');
    const normalizedCurrentUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
    return normalizedMemberName === normalizedCurrentUser;
  }, [connectionDetails, currentUser.username, member.name]);

  const isAuthorizedToEdit = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.username === 'guest') return false;
    // Root user can edit ANY profile
    if (currentUser.username.toLowerCase() === 'cowboimiles' || (currentUser.role as string) === 'root') {
      return true;
    }
    return isCurrentUserThisMember;
  }, [currentUser, isCurrentUserThisMember]);

  // Is current logged in user already linked to ANY member card?
  const isCurrentUserAlreadyConnected = useMemo(() => {
    // If current user explicitly has a connection key
    if (profileConnections[currentUser.username]) {
      return true;
    }
    // Or if current user has an automatic name match to any other card
    const normalizedCurrentUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
    return INITIAL_MEMBERS.some((m) => {
      const normalizedM = m.name.toLowerCase().replace(/[\s_-]/g, '');
      return normalizedM === normalizedCurrentUser;
    });
  }, [currentUser.username, profileConnections]);

  const isSimilarName = useMemo(() => {
    const normalizedMemberName = member.name.toLowerCase().replace(/[\s_-]/g, '');
    const normalizedCurrentUser = currentUser.username.toLowerCase().replace(/[\s_-]/g, '');
    return normalizedMemberName === normalizedCurrentUser;
  }, [member.name, currentUser.username]);

  return (
    <article
      className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-300 p-5 flex flex-col justify-between space-y-4 group relative overflow-hidden text-left"
      id={`member-card-${member.id}`}
    >
      <div className="space-y-3">
        {/* Upper metadata row: Avatar & Core Information */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            {member.imageUrl && member.imageUrl.trim() ? (
              <img
                src={member.imageUrl.trim()}
                alt={member.name}
                className="w-10 h-10 rounded-xl object-cover cursor-pointer hover:opacity-90 transition-all shadow-sm"
                referrerPolicy="no-referrer"
                onClick={() => onClickName(member.id)}
              />
            ) : (
              <div 
                onClick={() => onClickName(member.id)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-xs shrink-0 cursor-pointer hover:opacity-90 transition-all ${member.avatarColor}`}
              >
                {member.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </div>
            )}
            <div>
              <h3 
                onClick={() => onClickName(member.id)}
                className="font-bold text-slate-900 group-hover:text-indigo-600 hover:text-indigo-600 hover:underline transition-colors text-xs md:text-sm cursor-pointer"
              >
                {member.name}
              </h3>
              <p className="text-[10px] font-medium text-slate-400">{member.year}</p>
            </div>
          </div>

          {/* Role badge */}
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold ${
            member.id === 'y2-ec-1'
              ? 'bg-gradient-to-r from-indigo-50 to-rose-50 text-indigo-700 border border-indigo-100'
              : member.category === 'representative'
              ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
              : member.category === 'EC'
              ? 'bg-rose-50 text-rose-700 border border-rose-100/50'
              : 'bg-slate-50 text-slate-600 border border-slate-100'
          }`}>
            {member.id === 'y2-ec-1' ? 'Rep & EC' : member.category === 'representative' ? 'Rep' : member.category === 'EC' ? 'EC' : 'Member'}
          </span>
        </div>

        {/* Custom special status label */}
        {member.label && (
          <div className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-indigo-500/10 text-indigo-700 border border-indigo-500/20 animate-pulse">
            ★ {member.label}
          </div>
        )}

        {/* Portal Connection Badge */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {connectionDetails.isConnected && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold border border-emerald-200">
              <CheckCircle className="w-2.5 h-2.5 text-emerald-600" />
              <span>Connected: @{connectionDetails.username}</span>
              {isCurrentUserThisMember && (
                <span className="ml-1 text-[8px] bg-emerald-600 text-white px-1 rounded uppercase">You</span>
              )}
            </span>
          )}

          {/* Connect Me Action Button on Directory member cards */}
          {currentUser && currentUser.username !== 'guest' && !connectionDetails.isConnected && !isCurrentUserAlreadyConnected && isSimilarName && (
            <button
              onClick={() => onConnectMember(member.id, currentUser.username)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[9px] font-bold border border-indigo-200 transition-all cursor-pointer"
            >
              <Link2 className="w-2.5 h-2.5" />
              <span>Connect to My Profile</span>
            </button>
          )}

          {/* Disconnect Option if linked */}
          {currentUser && currentUser.username !== 'guest' && connectionDetails.isConnected && connectionDetails.username === currentUser.username && (
            <button
              onClick={() => onDisconnectMember(currentUser.username)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[8px] font-semibold border border-rose-200 transition-all cursor-pointer"
              title="Disconnect Profile Link"
            >
              <Unlink className="w-2 h-2" />
              <span>Unlink</span>
            </button>
          )}
        </div>

        {/* Bio / Description */}
        <p className="text-[11px] text-slate-500 leading-normal font-sans line-clamp-3">
          {member.bio || 'This student representative has not configured their bio yet.'}
        </p>

        {/* Skills pill tags with interactive editor */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-[10px] text-slate-400 font-bold tracking-wider uppercase font-mono">
              <Code className="w-3 h-3 mr-1" />
              <span>Skills &amp; Note Editor</span>
            </div>
            {isAuthorizedToEdit && (
              <button
                onClick={() => {
                  if (!isEditing) {
                    setTempSkills(member.skills);
                    setTempLabel(member.label || '');
                  }
                  setIsEditing(!isEditing);
                }}
                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-700 underline cursor-pointer flex items-center gap-0.5"
              >
                <Edit2 className="w-2.5 h-2.5" />
                <span>{isEditing ? 'Cancel' : 'Edit'}</span>
              </button>
            )}
          </div>

          {!isEditing ? (
            member.skills.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {member.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-50 text-slate-600 border border-slate-100"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-slate-400 italic">No skills defined yet.</p>
            )
          ) : (
            <div className="space-y-3 bg-slate-50/50 p-2 rounded-lg border border-slate-100 animate-fadeIn">
              {/* Note / Label edit form */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase font-mono block">
                  Status Note / Custom Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lead, Core, Active, etc."
                  value={tempLabel}
                  onChange={(e) => setTempLabel(e.target.value)}
                  className="block w-full px-2 py-1 text-[10px] border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                />
              </div>

              {/* Skills editing */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase font-mono block">
                  Skills &amp; Expertise
                </label>
                {tempSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {tempSkills.map((skill, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-indigo-400 hover:text-indigo-600 focus:outline-none ml-0.5"
                        >
                          <X className="w-2 h-2" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[9px] text-slate-400 italic">Empty skill tags.</p>
                )}
              </div>

              <div className="flex gap-1">
                <input
                  type="text"
                  placeholder="Add skill (press Enter)"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="block w-full px-2 py-1 text-[10px] border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[9px] font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>

              <div className="flex justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setTempSkills(member.skills);
                    setTempLabel(member.label || '');
                    setInputValue('');
                  }}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[9px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[9px] font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Contact Action */}
      <div className="pt-3 border-t border-slate-50">
        <a
          href={`mailto:${member.email}`}
          className="flex items-center justify-center space-x-1.5 w-full py-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 rounded-lg text-[10px] font-bold text-slate-500 hover:text-indigo-700 transition-colors duration-200 cursor-pointer"
        >
          <Mail className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 shrink-0" />
          <span>Contact student</span>
        </a>
      </div>
    </article>
  );
}

// Simple fallback EmptyState Component
interface EmptyStateProps {
  message: string;
}

function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="bg-white/40 border border-dashed border-slate-200/60 rounded-xl p-6 text-center space-y-2">
      <ShieldAlert className="w-4 h-4 text-slate-400 mx-auto" />
      <p className="text-[11px] font-medium text-slate-500">{message}</p>
    </div>
  );
}
