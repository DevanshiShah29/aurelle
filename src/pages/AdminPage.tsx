import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  Eye,
  FileText,
  Heart,
  Image as ImageIcon,
  Layers3,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Palette,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  fetchLandingSnapshot,
  saveLandingContent,
  savePreviewDraft,
  uploadLandingImage,
} from '../lib/landingCms'
import {
  DEFAULT_LANDING_CONTENT,
  LANDING_VALUE_ICONS,
  type LandingContent,
  type LandingValueIcon,
} from '../lib/landingContent'
import '../admin.css'

type SectionKey =
  | 'overview'
  | 'site'
  | 'visibility'
  | 'hero'
  | 'values'
  | 'intro'
  | 'features'
  | 'lookbook'
  | 'how'
  | 'philosophy'
  | 'cta'
  | 'footer'

const SECTIONS: {
  key: SectionKey
  label: string
  description: string
  icon: typeof LayoutDashboard
}[] = [
  {
    key: 'overview',
    label: 'Overview',
    description: 'How the landing page editor works',
    icon: LayoutDashboard,
  },
  { key: 'site', label: 'Site & SEO', description: 'Brand name, page title and search description', icon: Settings },
  { key: 'visibility', label: 'Section visibility', description: 'Show or hide whole sections on the landing page', icon: Eye },
  { key: 'hero', label: 'Hero', description: 'The first screen visitors see', icon: Sparkles },
  { key: 'values', label: 'Highlights', description: 'The four quick highlights under the hero', icon: Heart },
  { key: 'intro', label: 'Intro', description: 'The quiet introduction section', icon: BookOpen },
  { key: 'features', label: 'Feature chapters', description: 'The five “Inside Aurelle” chapters', icon: Layers3 },
  { key: 'lookbook', label: 'Lookbook', description: 'The lookbook section and its four looks', icon: ImageIcon },
  { key: 'how', label: 'How it works', description: 'The three-step guide', icon: MapPin },
  { key: 'philosophy', label: 'Philosophy', description: 'The philosophy section and moodboard', icon: Palette },
  { key: 'cta', label: 'Call to action', description: 'The closing invitation panel', icon: FileText },
  { key: 'footer', label: 'Footer', description: 'Footer copy and links', icon: FileText },
]

const VISIBILITY_FIELDS: {
  key: keyof LandingContent['visibility']
  label: string
  hint: string
}[] = [
  { key: 'hero', label: 'Hero', hint: 'The opening headline, buttons and editorial photograph.' },
  { key: 'values', label: 'Highlights', hint: 'The four quick highlights beneath the hero.' },
  { key: 'intro', label: 'Intro', hint: 'The quiet introduction with two circular photographs.' },
  { key: 'features', label: 'Feature chapters', hint: 'The five “Inside Aurelle” chapters.' },
  { key: 'lookbook', label: 'Lookbook', hint: 'The dark lookbook section and its four saved looks.' },
  { key: 'how', label: 'How it works', hint: 'The three-step guide with photographs.' },
  { key: 'philosophy', label: 'Philosophy', hint: 'The philosophy copy and moodboard photograph.' },
  { key: 'cta', label: 'Call to action', hint: 'The closing invitation panel.' },
  { key: 'footer', label: 'Footer', hint: 'Footer description, navigation links and copyright.' },
]

function cloneContent(content: LandingContent): LandingContent {
  return JSON.parse(JSON.stringify(content)) as LandingContent
}

/* -------------------------------------------------------------------------- */
/* Small form primitives                                                      */
/* -------------------------------------------------------------------------- */

function Field({
  label,
  hint,
  wide = false,
  children,
}: {
  label: string
  hint?: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <label className={`adm-field${wide ? ' adm-field--wide' : ''}`}>
      <span className="adm-field-label">{label}</span>
      {hint ? <span className="adm-field-hint">{hint}</span> : null}
      {children}
    </label>
  )
}

function TextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <input
      className="adm-input"
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

function TextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  rows?: number
  placeholder?: string
}) {
  return (
    <textarea
      className="adm-input adm-textarea"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <select
      className="adm-input adm-select"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <label className="adm-toggle">
      <span className="adm-toggle-copy">
        <span className="adm-toggle-label">{label}</span>
        {hint ? <span className="adm-toggle-hint">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="adm-switch" aria-hidden="true" />
    </label>
  )
}

function ImageField({
  label,
  hint,
  value,
  defaultValue,
  onChange,
}: {
  label: string
  hint?: string
  value: string
  defaultValue: string
  onChange: (url: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError(null)
    const result = await uploadLandingImage(file)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onChange(result.image.url)
  }

  return (
    <div className="adm-image-field">
      <div className="adm-image-head">
        <div>
          <span className="adm-field-label">{label}</span>
          {hint ? <span className="adm-field-hint">{hint}</span> : null}
        </div>
        <div className="adm-image-actions">
          <button
            type="button"
            className="adm-btn adm-btn--small"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            <Upload size={14} />
            {busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          </button>
          {value !== defaultValue ? (
            <button
              type="button"
              className="adm-btn adm-btn--ghost adm-btn--small"
              onClick={() => onChange(defaultValue)}
              disabled={busy}
            >
              <RotateCcw size={13} />
              {defaultValue ? 'Default' : 'Remove'}
            </button>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        className="adm-file-input"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          void handleFile(file)
        }}
      />
      <div className="adm-image-preview">
        {value ? (
          <img src={value} alt="" />
        ) : (
          <span className="adm-image-empty">
            Built-in visual is shown until you upload an image.
          </span>
        )}
        <span className="adm-image-badge">
          {busy
            ? 'Uploading…'
            : value
              ? value === defaultValue
                ? 'Default image'
                : 'Custom image'
              : 'Built-in visual'}
        </span>
      </div>
      {error ? (
        <p className="adm-inline-error" role="alert">
          <AlertCircle size={14} />
          {error}
        </p>
      ) : null}
    </div>
  )
}

function ItemCard({
  eyebrow,
  title,
  children,
  open = true,
}: {
  eyebrow: string
  title: string
  children: ReactNode
  open?: boolean
}) {
  return (
    <details className="adm-item" open={open}>
      <summary className="adm-item-summary">
        <span className="adm-item-eyebrow">{eyebrow}</span>
        <strong>{title}</strong>
      </summary>
      <div className="adm-item-body">{children}</div>
    </details>
  )
}

/* -------------------------------------------------------------------------- */
/* Admin page                                                                 */
/* -------------------------------------------------------------------------- */

export function AdminPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<LandingContent>(() => cloneContent(DEFAULT_LANDING_CONTENT))
  const [baseline, setBaseline] = useState<LandingContent>(() =>
    cloneContent(DEFAULT_LANDING_CONTENT),
  )
  const [revision, setRevision] = useState(0)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [section, setSection] = useState<SectionKey>('overview')
  const [navOpen, setNavOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [authExpired, setAuthExpired] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const flashTimer = useRef<number | null>(null)

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(baseline),
    [draft, baseline],
  )
  const activeSection = SECTIONS.find((entry) => entry.key === section) ?? SECTIONS[0]

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true)
    const snapshot = await fetchLandingSnapshot()
    if (snapshot) {
      setDraft(cloneContent(snapshot.content))
      setBaseline(cloneContent(snapshot.content))
      setRevision(snapshot.revision)
      setUpdatedAt(snapshot.updatedAt)
      setLoadError(null)
    } else {
      setLoadError(
        'We could not reach the server, so the default landing page is shown here. Check your connection before publishing.',
      )
      setDraft(cloneContent(DEFAULT_LANDING_CONTENT))
      setBaseline(cloneContent(DEFAULT_LANDING_CONTENT))
      setRevision(0)
      setUpdatedAt(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const update = (mutate: (next: LandingContent) => void) => {
    setDraft((previous) => {
      const next = cloneContent(previous)
      mutate(next)
      return next
    })
    setSaveError(null)
    setConflict(false)
    setAuthExpired(false)
  }

  const handleSave = async () => {
    if (saving || loading || !dirty) return
    setSaving(true)
    setSaveError(null)
    setConflict(false)
    setAuthExpired(false)
    const result = await saveLandingContent(draft, revision)
    setSaving(false)
    if (!result.ok) {
      setSaveError(result.error)
      setConflict(Boolean(result.conflict))
      setAuthExpired(Boolean(result.unauthorized))
      return
    }
    setDraft(cloneContent(result.content))
    setBaseline(cloneContent(result.content))
    setRevision(result.revision)
    setUpdatedAt(result.updatedAt)
    setSavedFlash(true)
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setSavedFlash(false), 2600)
  }

  const handleDiscard = () => {
    setDraft(cloneContent(baseline))
    setSaveError(null)
    setConflict(false)
    setAuthExpired(false)
  }

  const handlePreview = () => {
    savePreviewDraft(draft)
    const previewUrl = `${window.location.pathname}#/admin/preview`
    const opened = window.open(previewUrl, 'aurelle-landing-preview')
    if (!opened) navigate('/admin/preview')
  }

  useEffect(() => {
    if (loading) return
    savePreviewDraft(draft)
  }, [draft, loading])

  const openSection = (key: SectionKey) => {
    setSection(key)
    setNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const statusText = saving
    ? 'Publishing…'
    : saveError
      ? 'Not saved'
      : dirty
        ? 'Unsaved changes'
        : savedFlash
          ? 'Published'
          : 'All changes saved'

  const renderSection = () => {
    switch (section) {
      case 'site':
        return (
          <SectionIntro
            title="Site & SEO"
            description="The name visitors see and the title and description search engines show for your landing page."
          >
            <div className="adm-card">
              <div className="adm-grid">
                <Field label="Brand name" hint="Shown in the navigation, footer and hero watermark.">
                  <TextInput
                    value={draft.site.brandName}
                    onChange={(value) => update((next) => void (next.site.brandName = value))}
                  />
                </Field>
                <Field label="Menu link label" hint="The anchor link in the top navigation.">
                  <TextInput
                    value={draft.nav.explore}
                    onChange={(value) => update((next) => void (next.nav.explore = value))}
                  />
                </Field>
                <Field label="Navigation login label">
                  <TextInput
                    value={draft.nav.login}
                    onChange={(value) => update((next) => void (next.nav.login = value))}
                  />
                </Field>
                <Field
                  label="Page title"
                  hint="Used for the browser tab and social sharing title."
                  wide
                >
                  <TextInput
                    value={draft.site.seoTitle}
                    onChange={(value) => update((next) => void (next.site.seoTitle = value))}
                  />
                </Field>
                <Field
                  label="Search description"
                  hint="A short summary shown in search results and link previews."
                  wide
                >
                  <TextArea
                    rows={3}
                    value={draft.site.seoDescription}
                    onChange={(value) => update((next) => void (next.site.seoDescription = value))}
                  />
                </Field>
              </div>
            </div>
          </SectionIntro>
        )

      case 'visibility':
        return (
          <SectionIntro
            title="Section visibility"
            description="Choose which sections appear on the public landing page. Hidden sections keep their content and can be brought back at any time."
          >
            <div className="adm-card">
              <div className="adm-toggle-list">
                {VISIBILITY_FIELDS.map((field) => (
                  <Toggle
                    key={field.key}
                    label={field.label}
                    hint={field.hint}
                    checked={draft.visibility[field.key]}
                    onChange={(checked) =>
                      update((next) => {
                        next.visibility[field.key] = checked
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </SectionIntro>
        )

      case 'hero':
        return (
          <SectionIntro
            title="Hero"
            description="The opening screen — its headline, invitation and main editorial photograph."
          >
            <div className="adm-card">
              <div className="adm-grid">
                <Field label="Small eyebrow line" wide>
                  <TextInput
                    value={draft.hero.eyebrow}
                    onChange={(value) => update((next) => void (next.hero.eyebrow = value))}
                  />
                </Field>
                <Field label="Headline — line 1">
                  <TextInput
                    value={draft.hero.titleLine1}
                    onChange={(value) => update((next) => void (next.hero.titleLine1 = value))}
                  />
                </Field>
                <Field label="Headline — line 2">
                  <TextInput
                    value={draft.hero.titleLine2}
                    onChange={(value) => update((next) => void (next.hero.titleLine2 = value))}
                  />
                </Field>
                <Field label="Italic headline line">
                  <TextInput
                    value={draft.hero.titleEmphasis}
                    onChange={(value) => update((next) => void (next.hero.titleEmphasis = value))}
                  />
                </Field>
                <Field label="Intro paragraph" wide>
                  <TextArea
                    rows={3}
                    value={draft.hero.lede}
                    onChange={(value) => update((next) => void (next.hero.lede = value))}
                  />
                </Field>
                <Field label="Primary button label">
                  <TextInput
                    value={draft.hero.primaryCta}
                    onChange={(value) => update((next) => void (next.hero.primaryCta = value))}
                  />
                </Field>
                <Field label="Secondary button label">
                  <TextInput
                    value={draft.hero.secondaryCta}
                    onChange={(value) => update((next) => void (next.hero.secondaryCta = value))}
                  />
                </Field>
              </div>
            </div>

            <div className="adm-card">
              <h3 className="adm-card-title">Hero image & card details</h3>
              <ImageField
                label="Hero photograph"
                hint="Main editorial photo shown inside the hero panel. Recommended portrait or square crop."
                value={draft.hero.image}
                defaultValue={DEFAULT_LANDING_CONTENT.hero.image}
                onChange={(value) => update((next) => void (next.hero.image = value))}
              />
              <div className="adm-grid adm-grid--spaced">
                <Field label="Image description (alt text)" wide>
                  <TextArea
                    rows={2}
                    value={draft.hero.imageAlt}
                    onChange={(value) => update((next) => void (next.hero.imageAlt = value))}
                  />
                </Field>
                <Field label="Wardrobe count label">
                  <TextInput
                    value={draft.hero.countLabel}
                    onChange={(value) => update((next) => void (next.hero.countLabel = value))}
                  />
                </Field>
                <Field label="Saved card — title">
                  <TextInput
                    value={draft.hero.savedTitle}
                    onChange={(value) => update((next) => void (next.hero.savedTitle = value))}
                  />
                </Field>
                <Field label="Saved card — detail line">
                  <TextInput
                    value={draft.hero.savedDetail}
                    onChange={(value) => update((next) => void (next.hero.savedDetail = value))}
                  />
                </Field>
                <Field label="Round stamp text" hint="Repeated around the circular stamp.">
                  <TextInput
                    value={draft.hero.stampText}
                    onChange={(value) => update((next) => void (next.hero.stampText = value))}
                  />
                </Field>
              </div>
            </div>
          </SectionIntro>
        )

      case 'values':
        return (
          <SectionIntro
            title="Highlights"
            description="The four small highlights underneath the hero. Pick an icon and edit each line."
          >
            {draft.values.map((value, index) => (
              <ItemCard
                key={index}
                eyebrow={`Highlight ${index + 1}`}
                title={value.title || 'Untitled highlight'}
              >
                <div className="adm-grid">
                  <Field label="Icon">
                    <SelectInput
                      value={value.icon}
                      options={LANDING_VALUE_ICONS}
                      onChange={(nextIcon) =>
                        update((next) => {
                          next.values[index].icon = nextIcon as LandingValueIcon
                        })
                      }
                    />
                  </Field>
                  <Field label="Title">
                    <TextInput
                      value={value.title}
                      onChange={(nextValue) =>
                        update((next) => {
                          next.values[index].title = nextValue
                        })
                      }
                    />
                  </Field>
                  <Field label="Subtitle" wide>
                    <TextInput
                      value={value.subtitle}
                      onChange={(nextValue) =>
                        update((next) => {
                          next.values[index].subtitle = nextValue
                        })
                      }
                    />
                  </Field>
                </div>
              </ItemCard>
            ))}
          </SectionIntro>
        )

      case 'intro':
        return (
          <SectionIntro
            title="Intro"
            description="The calm introduction between the hero and the feature chapters, framed by two photographs."
          >
            <div className="adm-card">
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.intro.eyebrow}
                    onChange={(value) => update((next) => void (next.intro.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.intro.heading}
                    onChange={(value) => update((next) => void (next.intro.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.intro.emphasis}
                    onChange={(value) => update((next) => void (next.intro.emphasis = value))}
                  />
                </Field>
                <Field label="Paragraph" wide>
                  <TextArea
                    rows={3}
                    value={draft.intro.text}
                    onChange={(value) => update((next) => void (next.intro.text = value))}
                  />
                </Field>
              </div>
            </div>
            <div className="adm-card">
              <h3 className="adm-card-title">Framing photographs</h3>
              <div className="adm-pair">
                <div className="adm-stack">
                  <ImageField
                    label="Left circular photo"
                    value={draft.intro.leftImage}
                    defaultValue={DEFAULT_LANDING_CONTENT.intro.leftImage}
                    onChange={(value) => update((next) => void (next.intro.leftImage = value))}
                  />
                  <Field label="Left handwritten note">
                    <TextInput
                      value={draft.intro.leftNote}
                      onChange={(value) => update((next) => void (next.intro.leftNote = value))}
                    />
                  </Field>
                </div>
                <div className="adm-stack">
                  <ImageField
                    label="Right circular photo"
                    value={draft.intro.rightImage}
                    defaultValue={DEFAULT_LANDING_CONTENT.intro.rightImage}
                    onChange={(value) => update((next) => void (next.intro.rightImage = value))}
                  />
                  <Field label="Right handwritten note">
                    <TextInput
                      value={draft.intro.rightNote}
                      onChange={(value) => update((next) => void (next.intro.rightNote = value))}
                    />
                  </Field>
                </div>
              </div>
            </div>
          </SectionIntro>
        )

      case 'features':
        return (
          <SectionIntro
            title="Feature chapters"
            description="The five “Inside Aurelle” chapters. Each chapter has its own label, heading, paragraph and three bullet points."
          >
            <div className="adm-card">
              <h3 className="adm-card-title">Section heading</h3>
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.features.eyebrow}
                    onChange={(value) => update((next) => void (next.features.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.features.heading}
                    onChange={(value) => update((next) => void (next.features.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.features.emphasis}
                    onChange={(value) => update((next) => void (next.features.emphasis = value))}
                  />
                </Field>
                <Field label="Intro line" wide>
                  <TextArea
                    rows={2}
                    value={draft.features.lede}
                    onChange={(value) => update((next) => void (next.features.lede = value))}
                  />
                </Field>
              </div>
            </div>

            {draft.features.chapters.map((chapter, index) => (
              <ItemCard
                key={index}
                eyebrow={`Chapter ${index + 1}`}
                title={`${chapter.index} · ${chapter.tag || 'Untitled chapter'}`}
              >
                <ImageField
                  label="Chapter visual override"
                  hint="Optional. Upload a custom image to replace the built-in preview mockup for this chapter."
                  value={chapter.image}
                  defaultValue=""
                  onChange={(value) =>
                    update((next) => {
                      next.features.chapters[index].image = value
                    })
                  }
                />
                <div className="adm-grid">
                  <Field label="Chapter number">
                    <TextInput
                      value={chapter.index}
                      onChange={(value) =>
                        update((next) => {
                          next.features.chapters[index].index = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Chapter tag">
                    <TextInput
                      value={chapter.tag}
                      onChange={(value) =>
                        update((next) => {
                          next.features.chapters[index].tag = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Heading" wide>
                    <TextInput
                      value={chapter.heading}
                      onChange={(value) =>
                        update((next) => {
                          next.features.chapters[index].heading = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Paragraph" wide>
                    <TextArea
                      rows={4}
                      value={chapter.body}
                      onChange={(value) =>
                        update((next) => {
                          next.features.chapters[index].body = value
                        })
                      }
                    />
                  </Field>
                  {chapter.points.map((point, pointIndex) => (
                    <Field key={pointIndex} label={`Bullet ${pointIndex + 1}`} wide>
                      <TextInput
                        value={point}
                        onChange={(value) =>
                          update((next) => {
                            next.features.chapters[index].points[pointIndex] = value
                          })
                        }
                      />
                    </Field>
                  ))}
                </div>
              </ItemCard>
            ))}
          </SectionIntro>
        )

      case 'lookbook':
        return (
          <SectionIntro
            title="Lookbook"
            description="The dark lookbook section with four sample looks. Change the photos, names, occasions and styling notes."
          >
            <div className="adm-card">
              <h3 className="adm-card-title">Section heading</h3>
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.lookbook.eyebrow}
                    onChange={(value) => update((next) => void (next.lookbook.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.lookbook.heading}
                    onChange={(value) => update((next) => void (next.lookbook.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.lookbook.emphasis}
                    onChange={(value) => update((next) => void (next.lookbook.emphasis = value))}
                  />
                </Field>
                <Field label="Introduction" wide>
                  <TextArea
                    rows={3}
                    value={draft.lookbook.lede}
                    onChange={(value) => update((next) => void (next.lookbook.lede = value))}
                  />
                </Field>
                <Field label="Tab helper line" wide>
                  <TextInput
                    value={draft.lookbook.tabNote}
                    onChange={(value) => update((next) => void (next.lookbook.tabNote = value))}
                  />
                </Field>
              </div>
            </div>

            {draft.lookbook.looks.map((look, index) => (
              <ItemCard
                key={index}
                eyebrow={`Look ${String(index + 1).padStart(2, '0')}`}
                title={look.name || 'Untitled look'}
              >
                <ImageField
                  label="Look photograph"
                  value={look.image}
                  defaultValue={DEFAULT_LANDING_CONTENT.lookbook.looks[index].image}
                  onChange={(value) =>
                    update((next) => {
                      next.lookbook.looks[index].image = value
                    })
                  }
                />
                <div className="adm-grid adm-grid--spaced">
                  <Field label="Look name">
                    <TextInput
                      value={look.name}
                      onChange={(value) =>
                        update((next) => {
                          next.lookbook.looks[index].name = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Occasion">
                    <TextInput
                      value={look.occasion}
                      onChange={(value) =>
                        update((next) => {
                          next.lookbook.looks[index].occasion = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Plan line">
                    <TextInput
                      value={look.plan}
                      onChange={(value) =>
                        update((next) => {
                          next.lookbook.looks[index].plan = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Image description (alt text)">
                    <TextInput
                      value={look.imageAlt}
                      onChange={(value) =>
                        update((next) => {
                          next.lookbook.looks[index].imageAlt = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Styling note" wide>
                    <TextArea
                      rows={3}
                      value={look.note}
                      onChange={(value) =>
                        update((next) => {
                          next.lookbook.looks[index].note = value
                        })
                      }
                    />
                  </Field>
                </div>
              </ItemCard>
            ))}
          </SectionIntro>
        )

      case 'how':
        return (
          <SectionIntro
            title="How it works"
            description="The three numbered steps beneath the lookbook, each with a photograph."
          >
            <div className="adm-card">
              <h3 className="adm-card-title">Section heading</h3>
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.how.eyebrow}
                    onChange={(value) => update((next) => void (next.how.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.how.heading}
                    onChange={(value) => update((next) => void (next.how.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.how.emphasis}
                    onChange={(value) => update((next) => void (next.how.emphasis = value))}
                  />
                </Field>
                <Field label="Introduction" wide>
                  <TextArea
                    rows={2}
                    value={draft.how.lede}
                    onChange={(value) => update((next) => void (next.how.lede = value))}
                  />
                </Field>
              </div>
            </div>

            {draft.how.steps.map((step, index) => (
              <ItemCard
                key={index}
                eyebrow={`Step ${String(index + 1).padStart(2, '0')}`}
                title={step.title || 'Untitled step'}
              >
                <ImageField
                  label="Step photograph"
                  value={step.image}
                  defaultValue={DEFAULT_LANDING_CONTENT.how.steps[index].image}
                  onChange={(value) =>
                    update((next) => {
                      next.how.steps[index].image = value
                    })
                  }
                />
                <div className="adm-grid adm-grid--spaced">
                  <Field label="Step title" wide>
                    <TextInput
                      value={step.title}
                      onChange={(value) =>
                        update((next) => {
                          next.how.steps[index].title = value
                        })
                      }
                    />
                  </Field>
                  <Field label="Step description" wide>
                    <TextArea
                      rows={3}
                      value={step.body}
                      onChange={(value) =>
                        update((next) => {
                          next.how.steps[index].body = value
                        })
                      }
                    />
                  </Field>
                </div>
              </ItemCard>
            ))}
          </SectionIntro>
        )

      case 'philosophy':
        return (
          <SectionIntro
            title="Philosophy"
            description="The editorial philosophy section with the moodboard photograph and promise line."
          >
            <div className="adm-card">
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.philosophy.eyebrow}
                    onChange={(value) => update((next) => void (next.philosophy.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.philosophy.heading}
                    onChange={(value) => update((next) => void (next.philosophy.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.philosophy.emphasis}
                    onChange={(value) => update((next) => void (next.philosophy.emphasis = value))}
                  />
                </Field>
                <Field label="Body paragraph" wide>
                  <TextArea
                    rows={4}
                    value={draft.philosophy.body}
                    onChange={(value) => update((next) => void (next.philosophy.body = value))}
                  />
                </Field>
                <Field label="Moodboard label">
                  <TextInput
                    value={draft.philosophy.archLabel}
                    onChange={(value) => update((next) => void (next.philosophy.archLabel = value))}
                  />
                </Field>
                <Field label="Moodboard caption">
                  <TextInput
                    value={draft.philosophy.caption}
                    onChange={(value) => update((next) => void (next.philosophy.caption = value))}
                  />
                </Field>
              </div>
            </div>
            <div className="adm-card">
              <h3 className="adm-card-title">Moodboard photograph</h3>
              <ImageField
                label="Moodboard image"
                value={draft.philosophy.image}
                defaultValue={DEFAULT_LANDING_CONTENT.philosophy.image}
                onChange={(value) => update((next) => void (next.philosophy.image = value))}
              />
              <div className="adm-grid adm-grid--spaced">
                <Field label="Image description (alt text)" wide>
                  <TextArea
                    rows={2}
                    value={draft.philosophy.imageAlt}
                    onChange={(value) => update((next) => void (next.philosophy.imageAlt = value))}
                  />
                </Field>
              </div>
            </div>
          </SectionIntro>
        )

      case 'cta':
        return (
          <SectionIntro
            title="Call to action"
            description="The closing invitation panel with its two decorative photographs."
          >
            <div className="adm-card">
              <h3 className="adm-card-title">Copy</h3>
              <div className="adm-grid">
                <Field label="Eyebrow line" wide>
                  <TextInput
                    value={draft.cta.eyebrow}
                    onChange={(value) => update((next) => void (next.cta.eyebrow = value))}
                  />
                </Field>
                <Field label="Heading">
                  <TextInput
                    value={draft.cta.heading}
                    onChange={(value) => update((next) => void (next.cta.heading = value))}
                  />
                </Field>
                <Field label="Italic ending">
                  <TextInput
                    value={draft.cta.emphasis}
                    onChange={(value) => update((next) => void (next.cta.emphasis = value))}
                  />
                </Field>
                <Field label="Supporting line" wide>
                  <TextArea
                    rows={2}
                    value={draft.cta.lede}
                    onChange={(value) => update((next) => void (next.cta.lede = value))}
                  />
                </Field>
                <Field label="Button label">
                  <TextInput
                    value={draft.cta.buttonLabel}
                    onChange={(value) => update((next) => void (next.cta.buttonLabel = value))}
                  />
                </Field>
              </div>
            </div>
            <div className="adm-card">
              <h3 className="adm-card-title">Panel photographs</h3>
              <div className="adm-pair">
                <ImageField
                  label="Left photo"
                  value={draft.cta.leftImage}
                  defaultValue={DEFAULT_LANDING_CONTENT.cta.leftImage}
                  onChange={(value) => update((next) => void (next.cta.leftImage = value))}
                />
                <ImageField
                  label="Right photo"
                  value={draft.cta.rightImage}
                  defaultValue={DEFAULT_LANDING_CONTENT.cta.rightImage}
                  onChange={(value) => update((next) => void (next.cta.rightImage = value))}
                />
              </div>
            </div>
          </SectionIntro>
        )

      case 'footer':
        return (
          <SectionIntro
            title="Footer"
            description="The closing footer description, tagline and copyright line."
          >
            <div className="adm-card">
              <div className="adm-grid">
                <Field label="Footer description" wide>
                  <TextArea
                    rows={3}
                    value={draft.footer.description}
                    onChange={(value) => update((next) => void (next.footer.description = value))}
                  />
                </Field>
                <Field label="Tagline" wide>
                  <TextInput
                    value={draft.footer.tag}
                    onChange={(value) => update((next) => void (next.footer.tag = value))}
                  />
                </Field>
                <Field label="Login link label">
                  <TextInput
                    value={draft.footer.loginLabel}
                    onChange={(value) => update((next) => void (next.footer.loginLabel = value))}
                  />
                </Field>
                <Field label="Back-to-top label">
                  <TextInput
                    value={draft.footer.backToTop}
                    onChange={(value) => update((next) => void (next.footer.backToTop = value))}
                  />
                </Field>
                <Field
                  label="Copyright line"
                  hint="Use {year} to insert the current year automatically."
                  wide
                >
                  <TextInput
                    value={draft.footer.copyright}
                    onChange={(value) => update((next) => void (next.footer.copyright = value))}
                  />
                </Field>
                <Field label="Closing line" wide>
                  <TextInput
                    value={draft.footer.madeFor}
                    onChange={(value) => update((next) => void (next.footer.madeFor = value))}
                  />
                </Field>
              </div>
            </div>
          </SectionIntro>
        )

      case 'overview':
      default:
        return (
          <SectionIntro
            title="Landing page"
            description="Edit the words and photographs on the public landing page. Your draft stays here until you publish it."
          >
            <div className="adm-card adm-welcome">
              <p className="adm-kicker">Aurelle Studio</p>
              <h2>Your landing page, in your hands.</h2>
              <p>
                Choose a section from the menu to update headlines, paragraphs and photographs.
                Preview your draft before publishing, and changes go live the moment you press{' '}
                <strong>Publish changes</strong>.
              </p>
              {dirty ? (
                <p className="adm-welcome-note">
                  <AlertCircle size={15} /> You have unpublished changes waiting.
                </p>
              ) : null}
              <div className="adm-welcome-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => openSection('hero')}
                >
                  Edit the hero
                </button>
                <button type="button" className="adm-btn" onClick={handlePreview}>
                  <Eye size={15} />
                  Preview draft
                </button>
              </div>
            </div>

            <div className="adm-overview-grid">
              {SECTIONS.filter((entry) => entry.key !== 'overview').map((entry) => {
                const Icon = entry.icon
                return (
                  <button
                    key={entry.key}
                    type="button"
                    className="adm-overview-card"
                    onClick={() => openSection(entry.key)}
                  >
                    <span className="adm-overview-icon">
                      <Icon size={17} />
                    </span>
                    <span>
                      <strong>{entry.label}</strong>
                      <em>{entry.description}</em>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="adm-card adm-meta-card">
              <div>
                <span>Status</span>
                <strong>{dirty ? 'Draft changes' : 'Published'}</strong>
              </div>
              <div>
                <span>Published revision</span>
                <strong>{revision || '—'}</strong>
              </div>
              <div>
                <span>Last published</span>
                <strong>
                  {updatedAt
                    ? new Date(updatedAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : 'Not published yet'}
                </strong>
              </div>
            </div>
          </SectionIntro>
        )
    }
  }

  return (
    <div className="adm">
      <aside className={`adm-sidebar${navOpen ? ' is-open' : ''}`}>
        <div className="adm-brand">
          <span className="adm-brand-mark" aria-hidden="true">
            {draft.site.brandName.trim().slice(0, 1).toUpperCase() || 'A'}
          </span>
          <div className="adm-brand-copy">
            <strong>Aurelle Studio</strong>
            <span>Landing page CMS</span>
          </div>
          <button
            type="button"
            className="adm-icon-btn adm-sidebar-close"
            onClick={() => setNavOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label="CMS sections">
          <p className="adm-nav-label">Landing page</p>
          {SECTIONS.map((entry) => {
            const Icon = entry.icon
            return (
              <button
                key={entry.key}
                type="button"
                className={`adm-nav-item${section === entry.key ? ' is-active' : ''}`}
                onClick={() => openSection(entry.key)}
                aria-current={section === entry.key ? 'page' : undefined}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{entry.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="adm-sidebar-foot">
          <Link
            to="/home"
            className="adm-side-link"
            onClick={(event) => {
              if (
                dirty &&
                !window.confirm('You have unpublished changes. Leave without publishing them?')
              ) {
                event.preventDefault()
              }
            }}
          >
            <ArrowLeft size={15} />
            Back to wardrobe
          </Link>
          <button
            type="button"
            className="adm-side-link"
            onClick={() => {
              if (
                dirty &&
                !window.confirm('You have unpublished changes. Sign out without publishing them?')
              ) {
                return
              }
              void logout()
            }}
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      {navOpen ? (
        <button
          type="button"
          className="adm-backdrop"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <div className="adm-body">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-icon-btn adm-menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open sections"
            >
              <Menu size={19} />
            </button>
            <div className="adm-topbar-title">
              <span>Landing page</span>
              <h1>{activeSection.label}</h1>
            </div>
          </div>

          <div className="adm-topbar-actions">
            <span
              className={`adm-status${saveError ? ' is-error' : dirty ? ' is-dirty' : ' is-clean'}`}
              aria-live="polite"
            >
              {saveError ? (
                <AlertCircle size={14} />
              ) : dirty ? (
                <span className="adm-status-dot" />
              ) : (
                <Check size={14} />
              )}
              {statusText}
            </span>
            {dirty && !saving ? (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={handleDiscard}
              >
                Discard
              </button>
            ) : null}
            <button
              type="button"
              className="adm-btn"
              onClick={handlePreview}
              disabled={loading || saving}
            >
              <Eye size={15} />
              <span className="adm-btn-label">Preview</span>
            </button>
            <button
              type="button"
              className="adm-btn adm-btn--primary"
              onClick={() => void handleSave()}
              disabled={!dirty || saving || loading}
            >
              {saving ? (
                <span className="adm-spinner" aria-hidden="true" />
              ) : (
                <Save size={15} />
              )}
              {saving ? 'Publishing…' : 'Publish changes'}
            </button>
          </div>
        </header>

        {loadError && !loading ? (
          <div className="adm-alert adm-alert--warning" role="status">
            <AlertCircle size={16} />
            <p>{loadError}</p>
          </div>
        ) : null}

        {saveError ? (
          <div className="adm-alert adm-alert--error" role="alert">
            <AlertCircle size={16} />
            <div className="adm-alert-copy">
              <strong>Could not publish your changes</strong>
              <p>{saveError}</p>
            </div>
            {conflict ? (
              <button
                type="button"
                className="adm-btn adm-btn--small"
                onClick={() => {
                  setSaveError(null)
                  setConflict(false)
                  void load(true)
                }}
              >
                Load latest
              </button>
            ) : null}
            {authExpired ? (
              <button
                type="button"
                className="adm-btn adm-btn--small"
                onClick={() => void logout()}
              >
                Sign in again
              </button>
            ) : null}
          </div>
        ) : null}

        <main className="adm-main" id="adm-main">
          {loading ? (
            <div className="adm-loading" role="status">
              <span className="adm-spinner adm-spinner--large" aria-hidden="true" />
              <p>Opening your landing page…</p>
            </div>
          ) : (
            <div className="adm-canvas">{renderSection()}</div>
          )}
        </main>
      </div>
    </div>
  )
}

function SectionIntro({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="adm-section">
      <header className="adm-section-head">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      <div className="adm-section-body">{children}</div>
    </section>
  )
}
