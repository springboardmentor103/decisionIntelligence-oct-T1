
import { Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import { useAuth } from '../context/AuthContext'
import { useDecisions } from '../context/DecisionContext'
import { getCurrentUser, updateProfile } from '../services/authService'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const { decisions, votes } = useDecisions()

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState('')
  const [commentCount, setCommentCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      try {
        const profile = await getCurrentUser()

        if (!active) return

        const savedName = profile.fullName || profile.name || ''
        setName(savedName)
        setBio(profile.bio || '')
        setCommentCount(profile.commentCount ?? 0)
        updateUser({
          name: savedName,
          fullName: savedName,
          email: profile.email,
        })
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load your profile.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [updateUser])

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  const voteCount = Object.keys(votes).length
  const owned = decisions.filter(
    (decision) => decision.isMine || decision.creator === 'You'
  )

  const saveProfile = async (event) => {
    event.preventDefault()

    if (!name.trim()) {
      setError('Name is required.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const savedProfile = await updateProfile({
        fullName: name.trim(),
        bio,
      })

      const savedName = savedProfile.fullName || name.trim()

      setName(savedName)
      setBio(savedProfile.bio || '')
      setCommentCount(savedProfile.commentCount ?? 0)
      updateUser({
        name: savedName,
        fullName: savedName,
        email: savedProfile.email,
      })

      setEditing(false)
      setMessage('Profile updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to save your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-block">
      <PageHeading
        title="My Profile"
        actions={
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setEditing((current) => !current)
              setError('')
              setMessage('')
            }}
            disabled={loading || saving}
          >
            <Pencil size={14} />
            {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        }
      />

      {error && <p className="form-error">{error}</p>}
      {message && <p className="form-success">{message}</p>}

      <div className="profile-layout">
        <section className="panel-card profile-summary">
          <div className="profile-big-avatar">{initials}</div>
          <h2>{name}</h2>
          <p>{user?.email || ''}</p>

          <div className="profile-stat-strip">
            <div>
              <strong>{owned.length}</strong>
              <span>Decisions created</span>
            </div>
            <div>
              <strong>{voteCount}</strong>
              <span>Votes cast</span>
            </div>
            <div>
              <strong>{commentCount}</strong>
              <span>Comments</span>
            </div>
          </div>
        </section>

        <form className="panel-card profile-form" onSubmit={saveProfile}>
          <div className="profile-form-grid">
            <label className="form-control">
              First Name
              <input
                disabled={!editing || loading}
                value={name.split(' ')[0] || ''}
                onChange={(event) =>
                  setName(
                    `${event.target.value} ${name
                      .split(' ')
                      .slice(1)
                      .join(' ')}`.trim()
                  )
                }
              />
            </label>

            <label className="form-control">
              Last Name
              <input
                disabled={!editing || loading}
                value={name.split(' ').slice(1).join(' ')}
                onChange={(event) =>
                  setName(
                    `${name.split(' ')[0] || ''} ${event.target.value}`.trim()
                  )
                }
              />
            </label>

            <label className="form-control form-control--wide">
              Email Address
              <input disabled value={user?.email || ''} />
            </label>

            <label className="form-control form-control--wide">
              Bio
              <textarea
                disabled={!editing || loading}
                rows="3"
                maxLength={500}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell the community about yourself"
              />
            </label>
          </div>

          {editing && (
            <button
              className="button button--primary"
              type="submit"
              disabled={saving || loading}
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          )}
        </form>
      </div>

      <section className="panel-card profile-recent">
        <h2>Recent voting activity</h2>
        {Object.keys(votes).length ? (
          <ul>
            {Object.entries(votes).map(([id, option]) => {
              const decision = decisions.find((item) => item.id === id)

              return (
                <li key={id}>
                  You voted for <strong>{option}</strong> in{' '}
                  <Link to={`/decision/${id}`}>{decision?.title}</Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p>
            No votes yet this session.{' '}
            <Link className="text-link" to="/explore">
              Explore decisions
            </Link>
          </p>
        )}
      </section>
    </div>
  )
}
