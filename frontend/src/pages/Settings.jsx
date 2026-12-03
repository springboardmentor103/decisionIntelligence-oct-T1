
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import { useAuth } from '../context/AuthContext'
import {
  getUserSettings,
  updateUserSettings,
} from '../services/authService'

const initialPreferences = {
  votingReminders: true,
  comments: true,
  deadlines: true,
  results: false,
  profileVisible: true,
  votesPublic: false,
  findByEmail: true,
}

function Preference({ checked, onChange, children }) {
  return (
    <label className="preference">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  )
}

export default function Settings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [preferences, setPreferences] = useState(initialPreferences)
  const [language, setLanguage] = useState('English')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  })
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => {
    let active = true

    const loadSettings = async () => {
      try {
        const settings = await getUserSettings()

        if (!active) return

        setLanguage(settings.language || 'English')
        setPreferences({
          votingReminders: settings.votingReminders ?? true,
          comments: settings.comments ?? true,
          deadlines: settings.deadlines ?? true,
          results: settings.results ?? false,
          profileVisible: settings.profileVisible ?? true,
          votesPublic: settings.votesPublic ?? false,
          findByEmail: settings.findByEmail ?? true,
        })
      } catch (error) {
        if (active) {
          setSettingsError(error.message || 'Unable to load settings.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSettings()

    return () => {
      active = false
    }
  }, [])

  const toggle = (key) => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }))
    setSaved(false)
  }

  const saveSettings = async () => {
    setSaving(true)
    setSaved(false)
    setSettingsError('')

    try {
      await updateUserSettings({
        language,
        ...preferences,
      })
      setSaved(true)
    } catch (error) {
      setSettingsError(error.message || 'Unable to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const updatePassword = (event) => {
    event.preventDefault()

    setPasswordMessage(
      passwords.next.length < 8
        ? 'New password must be at least 8 characters.'
        : passwords.next !== passwords.confirm
          ? 'New passwords do not match.'
          : 'Password update is not connected to the backend yet.'
    )
  }

  return (
    <div className="page-block">
      <PageHeading
        title="Settings"
        description="Manage your account, notifications and privacy."
      />

      {settingsError && <p className="form-error">{settingsError}</p>}

      <section className="panel-card settings-section">
        <h2>Account</h2>
        <div className="settings-account-grid">
          <label className="form-control">
            Email Address
            <input disabled value={user?.email || ''} />
          </label>

          <label className="form-control">
            Language
            <select
              disabled={loading}
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value)
                setSaved(false)
              }}
            >
              <option>English</option>
              <option>Hindi</option>
              <option>Telugu</option>
            </select>
          </label>
        </div>
      </section>

      <form className="panel-card settings-section" onSubmit={updatePassword}>
        <h2>Change Password</h2>
        <div className="password-fields">
          {[
            ['current', 'Current Password'],
            ['next', 'New Password'],
            ['confirm', 'Confirm New Password'],
          ].map(([key, label]) => (
            <label className="form-control" key={key}>
              {label}
              <input
                required
                type="password"
                autoComplete={
                  key === 'current' ? 'current-password' : 'new-password'
                }
                value={passwords[key]}
                onChange={(event) =>
                  setPasswords({
                    ...passwords,
                    [key]: event.target.value,
                  })
                }
                placeholder="••••••••"
              />
            </label>
          ))}
        </div>
        <button className="button button--outline button--small" type="submit">
          Update Password
        </button>
        {passwordMessage && <p className="form-success">{passwordMessage}</p>}
      </form>

      <section className="panel-card settings-section">
        <h2>Notification preferences</h2>
        <div className="preferences-list">
          <Preference
            checked={preferences.votingReminders}
            onChange={() => toggle('votingReminders')}
          >
            Voting reminders
          </Preference>
          <Preference
            checked={preferences.comments}
            onChange={() => toggle('comments')}
          >
            Comments and replies
          </Preference>
          <Preference
            checked={preferences.deadlines}
            onChange={() => toggle('deadlines')}
          >
            Deadline reminders
          </Preference>
          <Preference
            checked={preferences.results}
            onChange={() => toggle('results')}
          >
            Results published
          </Preference>
        </div>
      </section>

      <section className="panel-card settings-section">
        <h2>Privacy</h2>
        <div className="preferences-list">
          <Preference
            checked={preferences.profileVisible}
            onChange={() => toggle('profileVisible')}
          >
            Show my profile to community members
          </Preference>
          <Preference
            checked={preferences.votesPublic}
            onChange={() => toggle('votesPublic')}
          >
            Show my voting activity publicly
          </Preference>
          <Preference
            checked={preferences.findByEmail}
            onChange={() => toggle('findByEmail')}
          >
            Allow others to find me by email
          </Preference>
        </div>
      </section>

      <div className="settings-footer">
        <button
          type="button"
          className="button button--danger-outline"
          onClick={() => {
            logout()
            navigate('/login')
          }}
        >
          Logout
        </button>

        <button
          type="button"
          className="button button--primary"
          onClick={saveSettings}
          disabled={loading || saving}
        >
          {saving ? 'Saving...' : saved ? 'Settings Saved' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}
