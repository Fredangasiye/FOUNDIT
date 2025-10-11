import { useEffect, useState } from 'react';
import { CreateEstateData, Estate } from '../types';
import { createEstate, deleteEstate, getEstates, updateEstate, uploadEstateImage } from '../services/estatesService';

export const useEstates = () => {
  const [estates, setEstates] = useState<Estate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEstates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEstates();
      setEstates(data);
    } catch (e: any) {
      setError(e.message || 'Failed to load estates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEstates();
  }, []);

  const addEstate = async (data: CreateEstateData) => {
    setLoading(true);
    setError(null);
    try {
      const id = await createEstate(data);
      await loadEstates();
      return id;
    } catch (e: any) {
      setError(e.message || 'Failed to create estate');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const editEstate = async (id: string, data: Partial<CreateEstateData>) => {
    setLoading(true);
    setError(null);
    try {
      await updateEstate(id, data);
      await loadEstates();
      return true;
    } catch (e: any) {
      setError(e.message || 'Failed to update estate');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const removeEstate = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await deleteEstate(id);
      await loadEstates();
      return true;
    } catch (e: any) {
      setError(e.message || 'Failed to delete estate');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const uploadEstateProfileImage = async (file: File, estateId: string) => {
    return await uploadEstateImage(file, estateId, 'profile');
  };

  const uploadEstateHeaderImage = async (file: File, estateId: string) => {
    return await uploadEstateImage(file, estateId, 'header');
  };

  return {
    estates,
    loading,
    error,
    loadEstates,
    addEstate,
    editEstate,
    removeEstate,
    uploadEstateProfileImage,
    uploadEstateHeaderImage,
  };
};