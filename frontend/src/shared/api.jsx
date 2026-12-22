export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const isFile = body instanceof FormData;
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(!isFile && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: isFile ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Cannot reach the server');
  return data;
}

export const money = (n) =>
  `Rs. ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;