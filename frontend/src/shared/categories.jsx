import { useEffect, useState } from 'react';
import { api } from './api';
import { toast, confirmBox } from './ui';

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

// Categories added by the signed-in seller, each with a delete button
export function MyCategories() {
  const all = useCategories();
  const [mine, setMine] = useState([]);

  useEffect(() => {
    api('/my-categories').then(setMine).catch((e) => toast(e.message, 'error'));
  }, [all]);

  const remove = async (name) => {
    const ok = await confirmBox({
      title: 'Delete this category?',
      message: `"${name}" will be removed from the category list.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/categories/${encodeURIComponent(name)}`, 'DELETE');
      toast('Category deleted');
      await refreshCategories();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div>
      <h3>Categories you added</h3>
      {!mine.length && <p>You haven't added any categories yet.</p>}
      {mine.map((name) => (
        <p key={name}>
          {name} <button type="button" onClick={() => remove(name)}>Delete</button>
        </p>
      ))}
    </div>
  );
}