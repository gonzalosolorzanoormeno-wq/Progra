export function nextId(list) {
  const ids = list.map((item) => Number(item.id) || 0);
  return Math.max(0, ...ids) + 1;
}
