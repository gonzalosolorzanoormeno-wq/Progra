import TfcModal from './TfcModal';

export default function ConfirmDialog({
  title,
  children,
  onCancel,
  onConfirm,
  confirmText = 'Confirmar',
}) {
  return (
    <TfcModal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="tfc-btn ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button className="tfc-btn danger" onClick={onConfirm}>
            {confirmText}
          </button>
        </>
      }
    >
      {children}
    </TfcModal>
  );
}
