import { useEffect, useRef } from 'react';

/**
 * 画面の上に重ねる箱です。<dialog> を使うため、後ろは操作できず、Esc キーで閉じられます。
 * @param {{ label: string, className: string, onClose: () => void, children: import('react').ReactNode }} props
 */
export function Modal({ label, className, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal-layer no-print ${className}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {children}
    </dialog>
  );
}

/**
 * 消す前に確かめる箱です。
 * @param {{ title: string, body: string, action: string, onConfirm: () => void, onClose: () => void }} props
 */
export function ConfirmDialog({ title, body, action, onConfirm, onClose }) {
  return (
    <Modal label={title} className="modal-backdrop" onClose={onClose}>
      <div className="modal-card modal-enter">
        <h2 className="modal-title">{title}</h2>
        <p className="modal-body">{body}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {action}
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>
            キャンセル
          </button>
        </div>
      </div>
    </Modal>
  );
}
