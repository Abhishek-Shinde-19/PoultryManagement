export const today = new Date().toISOString().slice(0, 10);
export const dateLabel = (value) => (value ? new Date(value).toLocaleDateString() : '—');
export const numberLabel = (value) => Number(value || 0).toLocaleString();
