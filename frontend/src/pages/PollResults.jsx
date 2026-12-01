import { ArrowLeft, CheckCircle2, Vote } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  getCommunityPolls,
  getPollDetails,
  getDecisionOptions,
  getVoteStatus,
  submitVote as submitVoteToBackend,
} from '../services/decisionService'
import { Link, useParams } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import { useDecisions } from '../context/DecisionContext'

export default function PollResults() {
  const { pollId } = useParams()
  const { polls, votes, castPollVote } = useDecisions()
  const [backendPoll, setBackendPoll] = useState(null)
const [loading, setLoading] = useState(true)
const [backendOptions, setBackendOptions] = useState([])
const [hasVoted, setHasVoted] = useState(false)
const [submitting, setSubmitting] = useState(false)

useEffect(() => {
  let cancelled = false

  const loadPoll = async () => {
    try {
      const communityPolls = await getCommunityPolls()
      console.log('URL pollId:', pollId)
console.log('Community polls from backend:', communityPolls)
      const decision = (communityPolls || []).find(
        (item) => String(item.id) === String(pollId)
      )
console.log('Matching decision:', decision)
console.log('Backend creator ID:', decision?.creatorId)
      if (!decision) return

const [options, voteStatus] = await Promise.all([
  getDecisionOptions(decision.id),
  getVoteStatus(decision.id),
])

if (!cancelled) {
  setBackendOptions(options || [])
  setHasVoted(voteStatus.hasVoted)
}

const response = await getPollDetails(decision.id)
      const details = response?.data?.data ?? response?.data ?? response

      const resultOptions = details?.options || []
      console.log('Updated poll details:', updatedDetails)
console.log('Updated option counts:', resultOptions)
console.log('Updated voting status:', hasVoted)

      if (!cancelled) {
        setBackendPoll({
          id: String(decision.id),
          title: decision.title,
          description: decision.description || '',
          creatorId: decision.creatorId,
          options: resultOptions.map((option) => option.title),
votes: Object.fromEntries(
  resultOptions.map((option) => [option.title, option.voteCount || 0])
),
          closesAt: (details?.deadline || decision.deadline || '').slice(0, 10),
          creator: decision.creatorName || 'Community Member',
        })
      }
    } catch (error) {
      console.error('Unable to load poll:', error)
    } finally {
      if (!cancelled) setLoading(false)
    }
  }

  loadPoll()

  return () => {
    cancelled = true
  }
}, [pollId])
  const poll =
  backendPoll || polls.find((item) => String(item.id) === String(pollId))
  const [selected, setSelected] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

if (loading) {
  return <div className="page-block">Loading poll...</div>
}

if (!poll) {
  return (
    <div className="page-block">
      <div className="panel-card empty-state">
        <h2>Poll not found</h2>
        <Link to="/polls" className="button button--primary">
          Browse polls
        </Link>
      </div>
    </div>
  )
}

  const totalVotes = Object.values(poll.votes).reduce((sum, count) => sum + count, 0)
  const existingVote = hasVoted
  const isOpen = poll.closesAt >= new Date().toISOString().slice(0, 10)
   const submitVote = async () => {
  if (!confirming) {
    if (!selected) {
      setError('Choose an option before continuing.')
      return
    }

    setConfirming(true)
    setError('')
    return
  }

  try {
    setSubmitting(true)
    setError('')

    await submitVoteToBackend(poll.id, [
      {
        optionId: Number(selected),
        rating: null,
      },
    ])

    setHasVoted(true)
    setConfirming(false)

    const [updatedResponse, updatedOptions] = await Promise.all([
      getPollDetails(poll.id),
      getDecisionOptions(poll.id),
    ])

    const updatedDetails =
      updatedResponse?.data?.data ??
      updatedResponse?.data ??
      updatedResponse

    const resultOptions = updatedDetails?.options || []

    setBackendOptions(updatedOptions || [])

    setBackendPoll((current) => ({
      ...current,
      options: resultOptions.map((option) => option.title),
      votes: Object.fromEntries(
        resultOptions.map((option) => [
          option.title,
          option.voteCount || 0,
        ])
      ),
    }))
  } catch (error) {
    console.error('Unable to submit poll vote:', error)
    setError(
      error.response?.data?.message ||
      'Unable to submit your vote. Please try again.'
    )
  } finally {
    setSubmitting(false)
  }
}

  return (
    <div className="page-block">
      <Link to="/polls" className="back-link"><ArrowLeft size={15} /> Back to polls</Link>
      <PageHeading title={poll.title} description={poll.description} actions={<span className={`status-badge ${isOpen ? 'status-active' : 'status-completed'}`}>{isOpen ? 'Open' : 'Closed'}</span>} />
      <section className="panel-card poll-results-panel">
        <div className="panel-heading"><div><h2>Poll results</h2><p>{totalVotes} total votes · Closes {new Date(`${poll.closesAt}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p></div></div>
        <div className="poll-chart" role="img" aria-label={`Poll results from ${totalVotes} votes`}>
          {poll.options.map((option) => {
            const count = poll.votes[option] || 0
            const percentage = totalVotes ? Math.round(count / totalVotes * 100) : 0
            return <div className="poll-result-row" key={option}>
              <div className="poll-result-label"><span>{option}</span><strong>{percentage}% <small>({count})</small></strong></div>
              <div className="poll-result-track"><span style={{ width: `${percentage}%` }} /></div>
            </div>
          })}
        </div>
      </section>
      {existingVote ? (
  <section className="panel-card poll-vote-status">
    <CheckCircle2 size={18} />
    <p>Your vote has been recorded successfully.</p>
  </section>
      ) : isOpen ? (
        <section className="panel-card poll-vote-panel">
          <h2><Vote size={16} /> Cast your vote</h2>
          <div className="vote-options">
            {backendOptions.map((option) => (
  <label
    className={`vote-option ${selected === String(option.id) ? 'selected' : ''}`}
    key={option.id}
  >
    <input
      type="radio"
      name="poll-vote"
      checked={selected === String(option.id)}
      onChange={() => {
        setSelected(String(option.id))
        setConfirming(false)
        setError('')
      }}
    />
    <span><strong>{option.title}</strong></span>
  </label>
))}
              
          </div>
          {confirming ? <div className="vote-confirmation" role="status"><strong>
  Confirm your vote for “{backendOptions.find(
    (option) => String(option.id) === selected
  )?.title}”?
</strong><span>Your response can only be submitted once.</span></div> : null}
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <div className="form-footer-actions">{confirming ? <button type="button" className="button button--outline" onClick={() => setConfirming(false)}>Change selection</button> : null}<button
  type="button"
  className="button button--primary"
  onClick={submitVote}
  disabled={submitting}
>
  {submitting ? 'Submitting...' : confirming ? 'Confirm Vote' : 'Continue'}
</button></div>
        </section>
      ) : <p className="muted-copy">This poll is closed and no longer accepting votes.</p>}
    </div>
  )
}
