import { useState, useEffect, FormEvent } from 'react';
import { User } from '../types';
import { BATCHES } from './LoginView';
import { 
  Users, Search, Filter, Plus, Edit, Trash2, KeyRound, ShieldAlert,
  Loader2, Check, AlertTriangle, X, Save, UserPlus, Shield, AlertCircle
} from 'lucide-react';

interface AdminViewProps {
  currentUser: User;
}

interface StudentRecord {
  id: string;
  username: string;
  student_id: string;
  batch: string;
  role: 'student' | 'admin';
  created_at: string;
}

export default function AdminView({ currentUser }: AdminViewProps) {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');

  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('All');

  // Modal / Form States
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [targetStudentId, setTargetStudentId] = useState<string>('');

  // Form Fields
  const [formUsername, setFormUsername] = useState<string>('');
  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formBatch, setFormBatch] = useState<string>('Batch-14');
  const [formRole, setFormRole] = useState<'student' | 'admin'>('student');
  const [formPassword, setFormPassword] = useState<string>('');
  const [formIsSubmitting, setFormIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  // Password reset specific state
  const [isResetOpen, setIsResetOpen] = useState<boolean>(false);
  const [resetTargetUser, setResetTargetUser] = useState<StudentRecord | null>(null);
  const [resetPassword, setResetPassword] = useState<string>('');
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [resetError, setResetError] = useState<string>('');

  // Fetch student lists
  const fetchStudents = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const url = `/api/admin/users?search=${encodeURIComponent(searchQuery)}&batch=${encodeURIComponent(selectedBatchFilter)}`;
      const response = await fetch(url);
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
        throw new Error(result.error || 'Failed to fetch student directory.');
      }

      setStudents(result.users || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error connecting to student database.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedBatchFilter]); // Refetch on batch change

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchStudents();
  };

  // Open Form for Adding New Student
  const handleOpenCreate = () => {
    setFormMode('create');
    setTargetStudentId('');
    setFormUsername('');
    setFormStudentId('');
    setFormBatch('Batch-14');
    setFormRole('student');
    setFormPassword('');
    setFormError('');
    setIsFormOpen(true);
  };

  // Open Form for Editing Student
  const handleOpenEdit = (student: StudentRecord) => {
    setFormMode('edit');
    setTargetStudentId(student.id);
    setFormUsername(student.username);
    setFormStudentId(student.student_id);
    setFormBatch(student.batch);
    setFormRole(student.role);
    setFormPassword(''); // Password remains empty unless resetting
    setFormError('');
    setIsFormOpen(true);
  };

  // Handle Form Submission (Add or Edit)
  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormIsSubmitting(true);

    const trimmedUser = formUsername.trim();
    const trimmedId = formStudentId.trim();

    if (!trimmedUser || !formBatch) {
      setFormError('Username and Batch are required.');
      setFormIsSubmitting(false);
      return;
    }

    if (formMode === 'create' && (!formPassword || formPassword.length < 6)) {
      setFormError('A password of at least 6 characters is required for new students.');
      setFormIsSubmitting(false);
      return;
    }

    try {
      let response;
      if (formMode === 'create') {
        response = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: trimmedUser,
            student_id: trimmedId,
            batch: formBatch,
            role: formRole,
            password: formPassword
          })
        });
      } else {
        response = await fetch(`/api/admin/users/${targetStudentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: trimmedUser,
            student_id: trimmedId,
            batch: formBatch,
            role: formRole,
            reset_password: formPassword || undefined // Only reset if typed
          })
        });
      }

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
        throw new Error(result.error || 'Operation failed.');
      }

      setInfoMsg(formMode === 'create' ? 'Student registered successfully!' : 'Student updated successfully!');
      setIsFormOpen(false);
      fetchStudents();
      setTimeout(() => setInfoMsg(''), 3000);
    } catch (err: any) {
      setFormError(err.message || 'An error occurred.');
    } finally {
      setFormIsSubmitting(false);
    }
  };

  // Delete Student
  const handleDeleteStudent = async (id: string, name: string) => {
    if (!window.confirm(`Are you absolutely sure you want to delete ${name}? This action is irreversible.`)) {
      return;
    }

    setErrorMsg('');
    setInfoMsg('');
    try {
      const response = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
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
        throw new Error(result.error || 'Deletion failed.');
      }

      setInfoMsg(`Successfully deleted ${name}.`);
      fetchStudents();
      setTimeout(() => setInfoMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred while deleting.');
    }
  };

  // Open password reset modal
  const handleOpenReset = (student: StudentRecord) => {
    setResetTargetUser(student);
    setResetPassword('');
    setIsResetting(false);
    setResetError('');
    setIsResetOpen(true);
  };

  // Submit Password Reset
  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    if (resetPassword.length < 6) {
      setResetError('Password must be at least 6 characters long.');
      return;
    }

    setIsResetting(true);
    setResetError('');
    try {
      const response = await fetch(`/api/admin/users/${resetTargetUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: resetTargetUser.username,
          student_id: resetTargetUser.student_id,
          batch: resetTargetUser.batch,
          role: resetTargetUser.role,
          reset_password: resetPassword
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
        throw new Error(result.error || 'Password reset failed.');
      }

      setInfoMsg(`Password for ${resetTargetUser.username} has been reset successfully!`);
      setIsResetOpen(false);
      setTimeout(() => setInfoMsg(''), 4000);
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-4 px-2 space-y-6 animate-fadeIn">
      
      {/* Admin Title Block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-600" />
            <span>CEIT Student Administration</span>
          </h1>
          <p className="text-slate-500 text-xs md:text-sm">
            Secure administrative control center to register new students, edit metadata, reset credentials, or purge portal records.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Register Student</span>
        </button>
      </div>

      {/* Admin Alerts or Success notifications */}
      {infoMsg && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 animate-fadeIn shadow-sm">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 animate-shake shadow-sm">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search and Filters Layout */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center">
        
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-grow flex gap-2">
          <div className="relative flex-grow">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username or student ID..."
              className="block w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Filter Batch dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-500">Filter Batch:</span>
          <select
            value={selectedBatchFilter}
            onChange={(e) => setSelectedBatchFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer pr-8 font-semibold text-slate-700"
          >
            <option value="All">All Batches</option>
            {BATCHES.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

      </div>

      {/* Main Student Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-xs text-slate-400 font-medium font-mono uppercase tracking-widest">
              Connecting database...
            </p>
          </div>
        ) : students.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <Users className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No Student Records Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              No registered user match your query. Try resetting your search parameters, selecting another batch, or creating a new student account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-3">Username</th>
                  <th className="px-6 py-3">Student ID</th>
                  <th className="px-6 py-3">Batch</th>
                  <th className="px-6 py-3">Account Role</th>
                  <th className="px-6 py-3">Date Joined</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {students.map((student) => {
                  const isSelf = student.id === currentUser.id;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-display font-extrabold text-[10px]">
                          {student.username.substring(0, 2).toUpperCase()}
                        </div>
                        <span>{student.username}</span>
                        {isSelf && (
                          <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-1.5 py-0.5 rounded ml-1 border border-indigo-200">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-600">
                        {student.student_id}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 text-[10px] font-bold">
                          {student.batch}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide border ${
                          student.role === 'admin' 
                            ? 'bg-amber-50 text-amber-800 border-amber-200/50' 
                            : 'bg-indigo-50 text-indigo-800 border-indigo-100'
                        }`}>
                          {student.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        {new Date(student.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          
                          {/* Reset Password */}
                          <button
                            onClick={() => handleOpenReset(student)}
                            title="Reset student password"
                            className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Edit Details */}
                          <button
                            onClick={() => handleOpenEdit(student)}
                            title="Edit student information"
                            className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete Student */}
                          <button
                            onClick={() => handleDeleteStudent(student.id, student.username)}
                            disabled={isSelf}
                            title={isSelf ? "You cannot delete your own admin account" : "Purge student directory record"}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* Form Dialog/Modal for CREATE & EDIT */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-100 shadow-2xl p-6 md:p-8 space-y-6 animate-scaleIn">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {formMode === 'create' ? 'Register New Student' : 'Edit Student Metadata'}
                </h2>
              </div>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {formError && (
                <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Username field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 block">Username</label>
                <input
                  type="text"
                  required
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  className="block w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Student ID field */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-500 block">Student ID</label>
                  <span className="text-[10px] text-slate-400 italic">Optional</span>
                </div>
                <input
                  type="text"
                  value={formStudentId}
                  onChange={(e) => setFormStudentId(e.target.value)}
                  className="block w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Academic Batch dropdown */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 block">Academic Batch</label>
                  <select
                    value={formBatch}
                    onChange={(e) => setFormBatch(e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {BATCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                {/* Account Role */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 block">Role Privileges</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as 'student' | 'admin')}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none"
                  >
                    <option value="student">student</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </div>

              {/* Password or Reset Password field */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-500 block">
                    {formMode === 'create' ? 'Initial Password' : 'Reset Password (Optional)'}
                  </label>
                  {formMode === 'edit' && (
                    <span className="text-[10px] text-slate-400">Leave blank to keep current</span>
                  )}
                </div>
                <input
                  type="password"
                  required={formMode === 'create'}
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={formMode === 'create' ? "••••••••" : "Type to overwrite password"}
                  className="block w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formIsSubmitting}
                  className="inline-flex items-center justify-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow transition-all cursor-pointer disabled:opacity-70"
                >
                  {formIsSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Student...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{formMode === 'create' ? 'Register Account' : 'Save Details'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}


      {/* Password Reset Modal */}
      {isResetOpen && resetTargetUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-100 shadow-2xl p-6 space-y-5 animate-scaleIn">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Password Reset: {resetTargetUser.username}
                </h2>
              </div>
              <button onClick={() => setIsResetOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordReset} className="space-y-4">
              {resetError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg flex items-center gap-2 text-xs font-semibold animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}
              <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg text-xs leading-relaxed font-medium">
                You are about to force-reset the portal credential for Student ID <strong className="font-mono">{resetTargetUser.student_id}</strong>. The user will be required to authenticate with this password immediately.
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 block">New Secure Password</label>
                <input
                  type="password"
                  required
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="block w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsResetOpen(false)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold shadow transition-all cursor-pointer disabled:opacity-75"
                >
                  {isResetting ? 'Resetting Password...' : 'Reset Student Password'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
