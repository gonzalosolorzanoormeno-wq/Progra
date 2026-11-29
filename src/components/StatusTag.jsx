export default function StatusTag({ value }) {
  const normalized = String(value || '').toLowerCase();
  let type = 'neutral';

  if (
    normalized.includes('aprob') ||
    normalized.includes('conclu') ||
    normalized.includes('acept')
  )
    type = 'success';
  if (
    normalized.includes('observ') ||
    normalized.includes('retraso') ||
    normalized.includes('propuesta')
  )
    type = 'warning';
  if (
    normalized.includes('pendiente') ||
    normalized.includes('desarrollo') ||
    normalized.includes('entregado')
  )
    type = 'info';
  if (
    normalized.includes('rechaz') ||
    normalized.includes('desist') ||
    normalized.includes('vencido')
  )
    type = 'danger';

  return <span className={`tfc-status ${type}`}>{value}</span>;
}
