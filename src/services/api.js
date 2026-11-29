// Todas las peticiones comparten la cookie de sesión que maneja Express.
export async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || data.message || `Error ${response.status}`);
    error.status = response.status;
    error.errors = data.errors || {};
    throw error;
  }

  return data;
}
