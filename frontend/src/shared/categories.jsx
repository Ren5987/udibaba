import { useEffect, useState } from 'react';
import { api } from './api';

export const defaultCategories = ['Electronics', 'Clothing', 'Home', 'Beauty', 'Food', 'Machinery'];
export const categories = defaultCategories; // kept so older imports keep working

let cache = defaultCategories;
const listeners = new Set();
const publish = (list) => { cache = list; listeners.forEach((l) => l(list)); };

export const refreshCategories = () =>
  api('/categories').then((list) => { publish(list); return list; }).catch(() => cache);

// Adds a category on the server and updates every screen that shows the list
export const addCategory = async (name) => {
  const { name: added } = await api('/categories', 'POST', { name });
  await refreshCategories();
  return added;
};

export function useCategories() {
  const [list, setList] = useState(cache);
  useEffect(() => {
    listeners.add(setList);
    refreshCategories();
    return () => listeners.delete(setList);
  }, []);
  return list;
}