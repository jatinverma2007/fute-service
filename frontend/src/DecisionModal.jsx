import { useState } from 'react'
import { api } from './api'
import { useAuth } from './auth'
import { Button, Field, inputCls, Modal, OldNew, toast } from './ui'

export default function DecisionModal({ change, decision, onClose, onDone }) {
  const { user } = useAuth()
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const approving = decision === 'approved'
  const commentRequired = !approving && user.org.settings?.require_comment_on_reject

  const submit = async () => {
    setError('')
    if (commentRequired && !comment.trim()) return setError('A comment is required when rejecting a change.')
    setBusy(true)
    try {
      const updated = await api.decide(change.id, decision, comment.trim())
      toast(approving ? `Approved. Affected departments have been alerted.` : 'Change rejected.')
      onDone(updated)
    } catch (e) {
      if (e.status === 409) { toast('This change was already decided.', 'error'); onDone() } else setError(e.message)
    } finally { setBusy(false) }
  }

  return (
    <Modal title={approving ? 'Approve change' : 'Reject change'} onClose={onClose}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={approving ? 'primary' : 'danger'} loading={busy} onClick={submit}>{approving ? 'Approve' : 'Reject'}</Button>
      </>}>
      <div className="mb-5 px-4 py-3 bg-cream border border-hairline">
        <div className="label-caps">{change.field_name}</div>
        <div className="mt-1 text-[15px]"><OldNew change={change} /></div>
        {approving && <div className="mt-2 text-[13px] text-ink-muted">Alerts will go to: {change.affected_departments.join(', ')}.</div>}
      </div>
      <Field label={`Comment${commentRequired ? ' (required)' : ' (optional)'}`} error={error} hint={`${comment.length}/1000`}>
        <textarea autoFocus maxLength={1000} rows={4} value={comment} onChange={(e) => setComment(e.target.value)}
          className={`${inputCls} h-auto py-2 resize-y`} placeholder={approving ? 'Note for the record…' : 'Why is this change rejected?'} />
      </Field>
    </Modal>
  )
}
