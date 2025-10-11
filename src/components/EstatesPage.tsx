import React, { useMemo, useState } from 'react';
import { useEstates } from '../hooks/useEstates';
import { Estate } from '../types';
import { ESTATES } from '../config/estates';

interface EstatesPageProps {
  onSelectEstate: (estateId: string) => void;
  isAdmin?: boolean;
  onAdminLogin?: (email: string, phone: string) => boolean;
  onAdminLogout?: () => void;
}

export const EstatesPage: React.FC<EstatesPageProps> = ({ onSelectEstate, isAdmin = false, onAdminLogin, onAdminLogout }) => {
  const { estates, loading, error, addEstate, editEstate, removeEstate, uploadEstateHeaderImage, uploadEstateProfileImage } = useEstates();
  // If Firestore read fails (e.g., permissions), fall back to static estates for selection
  const visibleEstates: Array<Pick<Estate, 'id' | 'name' | 'headerImage' | 'profileImage'>> = useMemo(() => {
    if (estates && estates.length > 0) return estates as any;
    // Map static config to expected shape
    return ESTATES.map(e => ({ id: e.id, name: e.name, headerImage: e.image, profileImage: undefined }));
  }, [estates]);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProfileFile, setNewProfileFile] = useState<File | null>(null);
  const [newHeaderFile, setNewHeaderFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [deleteEstateId, setDeleteEstateId] = useState<string>('');

  const startEdit = (estate: Estate) => {
    setEditingId(estate.id);
    setEditName(estate.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const id = await addEstate({ name: newName.trim() });
      if (id) {
        if (newProfileFile) {
          const res = await uploadEstateProfileImage(newProfileFile, id);
          await editEstate(id, { profileImage: res.url });
        }
        if (newHeaderFile) {
          const res = await uploadEstateHeaderImage(newHeaderFile, id);
          await editEstate(id, { headerImage: res.url });
        }
      }
      setShowAdd(false);
      setNewName('');
      setNewProfileFile(null);
      setNewHeaderFile(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await editEstate(id, { name: editName.trim() });
      setEditingId(null);
      setEditName('');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileUpload = async (file: File, id: string) => {
    setSaving(true);
    try {
      const res = await uploadEstateProfileImage(file, id);
      await editEstate(id, { profileImage: res.url });
    } finally {
      setSaving(false);
    }
  };

  const handleHeaderUpload = async (file: File, id: string) => {
    setSaving(true);
    try {
      const res = await uploadEstateHeaderImage(file, id);
      await editEstate(id, { headerImage: res.url });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-4xl mx-auto px-4 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Select Your Estate</h1>
            <p className="text-gray-400 mt-1">Choose your living estate to view relevant posts</p>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin ? (
              <>
                <button
                  onClick={() => setShowAdd(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add Estate
                </button>
                <button
                  onClick={() => setShowDelete(true)}
                  className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Delete Estate
                </button>
                <button
                  onClick={() => onAdminLogout && onAdminLogout()}
                  className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAdminLogin(true)}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Admin Login
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {loading && <div className="text-gray-300">Loading estates...</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleEstates.map((estate) => (
            <div key={estate.id} className="group bg-white rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-all border border-gray-200">
              <button
                onClick={() => onSelectEstate(estate.name)}
                className="w-full text-left"
              >
                <div className="h-40 bg-gray-100 overflow-hidden">
                  {estate.headerImage ? (
                    <img src={estate.headerImage} alt={estate.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">No header image</div>
                  )}
                </div>
              </button>
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
                    {estate.profileImage ? (
                      <img src={estate.profileImage} alt={estate.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-400">No avatar</span>
                    )}
                  </div>
                  {editingId === estate.id ? (
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  ) : (
                    <div className="text-lg font-semibold text-gray-900">{estate.name}</div>
                  )}
                </div>

                {isAdmin && estates.length > 0 && (
                  <div className="mt-4 flex items-center gap-2 flex-wrap">
                    {editingId === estate.id ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(estate.id)}
                          disabled={saving}
                          className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="px-3 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(estate)}
                          className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          Edit Name
                        </button>
                        <label className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer">
                          Change Profile
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleProfileUpload(file, estate.id);
                            }}
                          />
                        </label>
                        <label className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer">
                          Change Header
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleHeaderUpload(file, estate.id);
                            }}
                          />
                        </label>
                        <button
                          onClick={async () => {
                            if (confirm('Delete this estate?')) {
                              await removeEstate(estate.id);
                            }
                          }}
                          className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {isAdmin && showAdd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Add Estate</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Estate Name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Profile Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setNewProfileFile(e.target.files?.[0] || null)}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Header Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setNewHeaderFile(e.target.files?.[0] || null)}
                    className="w-full"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={saving || !newName.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {isAdmin && showDelete && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Delete Estate</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Estate</label>
                  <select
                    value={deleteEstateId}
                    onChange={(e) => setDeleteEstateId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Choose an estate</option>
                    {estates.map(e => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-2">Only Firestore estates can be deleted (not static fallbacks).</p>
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => { setShowDelete(false); setDeleteEstateId(''); }}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (!deleteEstateId) return;
                    if (confirm('Are you sure you want to delete this estate?')) {
                      await removeEstate(deleteEstateId);
                      setShowDelete(false);
                      setDeleteEstateId('');
                    }
                  }}
                  disabled={!deleteEstateId}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {showAdminLogin && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Admin Login</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="admin@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="+27..."
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => setShowAdminLogin(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (onAdminLogin) {
                      const ok = onAdminLogin(adminEmail, adminPhone);
                      if (ok) setShowAdminLogin(false);
                      else alert('Invalid admin credentials');
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Login
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EstatesPage;

