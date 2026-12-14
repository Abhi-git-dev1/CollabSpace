import { useState } from 'react';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import { User, Bell, Lock, Save } from 'lucide-react';

const AVATAR_SWATCHES = [
  '#4F46E5',
  '#334155',
  '#0F766E',
  '#4338CA',
  '#1D4ED8',
  '#6D28D9',
  '#0369A1',
  '#374151',
];

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('profile');

  // Profile
  const [name, setName] = useState(user?.name || '');
  const [title, setTitle] = useState(user?.title || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#4F46E5');
  const [savingProfile, setSavingProfile] = useState(false);

  // Notifications
  const [prefs, setPrefs] = useState(
    user?.notificationPrefs || {
      taskAssigned: true,
      taskUpdated: true,
      commentAdded: true,
      deadlineApproaching: true,
    }
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', { name, title, bio, avatarColor });
      updateUserState(data.user);
      toast('Profile updated.', 'success');
    } catch (err) {
      toast(getApiError(err, 'Failed to save profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const { data } = await api.patch('/auth/profile', { notificationPrefs: prefs });
      updateUserState(data.user);
      toast('Notification preferences saved.', 'success');
    } catch (err) {
      toast(getApiError(err, 'Failed to save preferences.'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      toast('Password updated successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast(getApiError(err, 'Could not change password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-900">
          Profile & Settings
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Manage your personal details, notification triggers, and account security.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'security', label: 'Security', icon: Lock },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'border-accent-600 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="card space-y-5 p-6">
          <div className="flex flex-wrap items-center gap-5 border-b border-gray-100 pb-5">
            <Avatar user={{ name, avatarColor }} size="lg" />
            <div>
              <div className="text-xs font-medium text-gray-700">Avatar accent color</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVATAR_SWATCHES.map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => setAvatarColor(clr)}
                    style={{ backgroundColor: clr }}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      avatarColor === clr ? 'scale-110 ring-2 ring-gray-900 ring-offset-2' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Role / Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Product Lead"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Email address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="input-field bg-gray-50 text-gray-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A brief note about what you work on..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      )}

      {tab === 'notifications' && (
        <div className="card space-y-5 p-6">
          <div className="space-y-4">
            {[
              {
                key: 'taskAssigned',
                title: 'Task assignments',
                desc: 'Notify me when someone assigns a task to me.',
              },
              {
                key: 'taskUpdated',
                title: 'Status & priority updates',
                desc: 'Notify me when tasks I am assigned to move across columns.',
              },
              {
                key: 'commentAdded',
                title: 'Task comments',
                desc: 'Notify me when teammates comment on my tasks.',
              },
              {
                key: 'deadlineApproaching',
                title: 'Approaching deadlines',
                desc: 'Alert me 48 hours before a task deadline.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/50 p-4"
              >
                <div>
                  <div className="text-sm font-medium text-gray-900">{item.title}</div>
                  <div className="text-xs text-gray-500">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={handleSavePrefs}
              disabled={savingPrefs}
              className="btn-primary"
            >
              <Save className="h-4 w-4" />
              {savingPrefs ? 'Saving...' : 'Save preferences'}
            </button>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <form onSubmit={handleChangePassword} className="card space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              placeholder="Minimum 6 characters"
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button type="submit" disabled={savingPassword} className="btn-primary">
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
