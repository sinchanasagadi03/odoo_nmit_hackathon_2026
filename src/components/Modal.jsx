import React from 'react'

export default function Modal({ open, title, children, onConfirm, onCancel, confirmText = 'OK', cancelText = 'Cancel' }) {
  if (!open) return null
  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {title && <h3 className="modal-title">{title}</h3>}
        <div className="modal-body">{children}</div>
        <div className="modal-actions">
          {onCancel && <button className="btn-outline" onClick={onCancel}>{cancelText}</button>}
          {onConfirm && <button onClick={onConfirm}>{confirmText}</button>}
        </div>
      </div>
    </div>
  )
}
