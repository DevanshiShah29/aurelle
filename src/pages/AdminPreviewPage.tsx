import { useEffect, useState } from 'react'
import { ArrowLeft, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LandingPage } from './LandingPage'
import { readPreviewDraft, subscribePreviewDraft } from '../lib/landingCms'
import '../admin.css'

/**
 * Opens the public landing page with the editor's unsaved draft, without
 * publishing it. Stays in sync with the editor tab as they keep editing.
 */
export function AdminPreviewPage() {
  const [draft, setDraft] = useState(() => readPreviewDraft())

  useEffect(() => subscribePreviewDraft((next) => setDraft(next)), [])

  return (
    <>
      <LandingPage content={draft ?? undefined} />
      <div className="adm-preview-bar" role="status">
        <span className="adm-preview-label">
          <Eye size={14} />
          {draft ? 'Draft preview — not published yet' : 'Live landing page'}
        </span>
        <Link to="/admin" className="adm-preview-back">
          <ArrowLeft size={14} />
          Back to editor
        </Link>
      </div>
    </>
  )
}
