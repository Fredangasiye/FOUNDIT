import { collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { CreateEstateData, Estate } from '../types';

export const getEstates = async (): Promise<Estate[]> => {
  const q = query(collection(db, 'estates'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any), createdAt: d.data().createdAt?.toDate(), updatedAt: d.data().updatedAt?.toDate() })) as Estate[];
};

export const getEstate = async (id: string): Promise<Estate | null> => {
  const d = await getDoc(doc(db, 'estates', id));
  if (!d.exists()) return null;
  const data = d.data() as any;
  return { id: d.id, ...data, createdAt: data.createdAt?.toDate(), updatedAt: data.updatedAt?.toDate() } as Estate;
};

export const createEstate = async (estate: CreateEstateData): Promise<string> => {
  const docRef = await addDoc(collection(db, 'estates'), {
    ...estate,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return docRef.id;
};

export const updateEstate = async (id: string, data: Partial<CreateEstateData>): Promise<void> => {
  await updateDoc(doc(db, 'estates', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
};

export const deleteEstate = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'estates', id));
};

export const uploadEstateImage = async (file: File, estateId: string, type: 'profile' | 'header'): Promise<{ url: string; path: string; }> => {
  const timestamp = Date.now();
  const storageRef = ref(storage, `estates/${estateId}/${type}_${timestamp}_${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  const url = await getDownloadURL(snapshot.ref);
  return { url, path: snapshot.ref.fullPath };
};

export const deleteStoragePath = async (path: string): Promise<void> => {
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
}