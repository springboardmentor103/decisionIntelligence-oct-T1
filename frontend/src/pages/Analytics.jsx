import { useEffect, useMemo, useState } from 'react'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Activity, CircleCheck, RefreshCw, UsersRound, Vote } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import { useDecisions } from '../context/DecisionContext'
import { useFeatures } from '../context/FeatureContext'
import { isDemoMode } from '../services/api'
import { getPollResults } from '../services/decisionService'

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const demoMetrics = {
  decisions: 6,
  polls: 1,
  votes: 461,
  communities: 4,
}

export default function Analytics() {
  const { decisions, polls, communities, activityEvents } = useDecisions()
  const [voteResults, setVoteResults] = useState({})
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const publishedDecisions = useMemo(() => decisions.filter(
    (decision) => decision.status !== 'Draft' && decision.status !== 'DRAFT'
  ), [decisions])

  useEffect(() => {
    let cancelled = false

    const fetchResults = async () => {
      if (isDemoMode || publishedDecisions.length === 0) {
        setVoteResults({})
        setAnalyticsError('')
        return
      }

      setAnalyticsLoading(true)
      setAnalyticsError('')
      const results = await Promise.all(
        publishedDecisions
          .filter((decision) => decision.id)
          .map(async (decision) => {
            try {
              const response = await getPollResults(decision.id)
              return [decision.id, response]
            } catch (error) {
              return [decision.id, { __error: error?.response?.data?.message || 'Result unavailable' }]
            }
          })
      )

      if (!cancelled) {
        const nextResults = Object.fromEntries(results)
        setVoteResults(nextResults)
        const failed = Object.values(nextResults).filter((result) => result?.__error).length
        setAnalyticsError(failed ? `${failed} decision result${failed === 1 ? '' : 's'} could not be loaded.` : '')
        setAnalyticsLoading(false)
      }
    }

    fetchResults()
    return () => {
      cancelled = true
    }
  }, [publishedDecisions, refreshKey])
  const { discussions, feedback } = useFeatures()
  const useDemoSamples = isDemoMode && decisions.length === 0 && polls.length === 0
  const voteTotal = Object.values(voteResults).reduce(
    (sum, result) => sum + Number(result?.totalBallots || result?.totalVotes || 0),
    0
  ) + polls.reduce(
    (sum, poll) => sum + Object.values(poll.votes || {}).reduce(
      (count, value) => count + Number(value || 0),
      0
    ),
    0
  )
  const stats = [
    { label: 'Total decisions', value: useDemoSamples ? demoMetrics.decisions : publishedDecisions.length, icon: Activity },
    { label: 'Total polls', value: useDemoSamples ? demoMetrics.polls : polls.length, icon: Vote },
    { label: 'Total votes', value: useDemoSamples ? demoMetrics.votes : voteTotal, icon: CircleCheck },
    { label: 'Active communities', value: useDemoSamples ? demoMetrics.communities : communities.length, icon: UsersRound },
  ]

  const categoryData = useMemo(() => {
    const categories = publishedDecisions.reduce((counts, decision) => {
      
      const category = decision.category || 'Other'
      counts[category] = (counts[category] || 0) + 1
      return counts
    }, {})
    if (useDemoSamples) {
      return { labels: ['Technology', 'Campus', 'Career', 'Travel', 'Finance'], values: [2, 1, 1, 1, 1] }
    }
    return { labels: Object.keys(categories), values: Object.values(categories) }
  }, [publishedDecisions, useDemoSamples])

  const participationData = useMemo(() => {
    const sources = [
      ...activityEvents.map((event) => event.timestamp),
      ...discussions.map((item) => item.createdAt),
      ...feedback.map((item) => item.submittedAt),
    ].filter(Boolean).map((value) => new Date(value))
    if (!sources.length && useDemoSamples) {
      return { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values: [12, 19, 14, 26, 18, 31, 24] }
    }

    const today = new Date()
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() - (6 - index))
      return date
    })
    return {
      labels: days.map((date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
      values: days.map((day) => sources.filter((date) => date.toDateString() === day.toDateString()).length),
    }
  }, [activityEvents, discussions, feedback, useDemoSamples])

  const categoryChart = {
    labels: categoryData.labels,
    datasets: [{
      label: 'Decisions',
      data: categoryData.values,
      backgroundColor: ['#12b8a5', '#5273df', '#f0a04b', '#8169cf', '#4b98c7'],
      borderRadius: 5,
    }],
  }
  const participationChart = {
    labels: participationData.labels,
    datasets: [{
      label: 'Participation events',
      data: participationData.values,
      backgroundColor: '#5273df',
      borderRadius: 5,
    }],
  }

  const voteDistributionData = useMemo(() => {
    const pollCounts = polls.reduce((counts, poll) => {
      Object.entries(poll.votes || {}).forEach(([option, count]) => {
        counts[option] = (counts[option] || 0) + Number(count || 0)
      })
      return counts
    }, {})
    if (!Object.keys(pollCounts).length && useDemoSamples) {
      return { labels: ['AI for Everyone', 'Build with React', 'Career Clinic'], values: [18, 27, 12] }
    }
    return { labels: Object.keys(pollCounts), values: Object.values(pollCounts) }
  }, [polls, useDemoSamples])

  const voteDistributionChart = {
    labels: voteDistributionData.labels,
    datasets: [{
      data: voteDistributionData.values,
      backgroundColor: ['#12b8a5', '#5273df', '#f0a04b', '#8169cf', '#4b98c7', '#e35454'],
      borderWidth: 0,
    }],
  }
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  }

  return (
    <div className="page-block feature-page analytics-page">
      <PageHeading
        title="Analytics"
        description="A snapshot of decisions, polls, votes, and community participation."
        actions={
          <button
            type="button"
            className="button button--outline"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={analyticsLoading || isDemoMode}
          >
            <RefreshCw size={15} className={analyticsLoading ? 'is-spinning' : ''} />
            Refresh
          </button>
        }
      />
      {useDemoSamples ? <p className="feature-demo-note">Demo sample data is shown. Live backend analytics are not connected in frontend-only mode.</p> : null}
      {analyticsLoading ? <p className="feature-loading-note" role="status">Loading analytics...</p> : null}
      {analyticsError ? <p className="form-alert" role="alert">{analyticsError}</p> : null}
      <div className="stats-grid feature-analytics-stats">
        {stats.map(({ label, value, icon: Icon }) => <article className="stat-card feature-stat-card" key={label}><div className="stat-card-top"><p>{label}</p><span className="stat-icon"><Icon size={17} /></span></div><h2>{value.toLocaleString()}</h2><span className="stat-caption">{useDemoSamples ? 'Demo sample' : 'Current workspace'}</span></article>)}
      </div>
      <div className="feature-chart-grid">
        <section className="panel-card feature-chart-card">
          <div className="panel-heading"><div><h2>Decisions by category</h2><p>Distribution across decision topics</p></div></div>
          {categoryData.labels.length ? <div className="feature-chart"><Bar data={categoryChart} options={options} /></div> : <p className="muted-copy">Create decisions to see category analytics.</p>}
        </section>
        <section className="panel-card feature-chart-card">
          <div className="panel-heading"><div><h2>Participation</h2><p>Recent activity in the workspace</p></div></div>
          {participationData.labels.length ? <div className="feature-chart" role="img" aria-label="Participation activity by day"><Bar data={participationChart} options={options} /></div> : <p className="muted-copy">Participation statistics will appear when activity is recorded.</p>}
        </section>
        <section className="panel-card feature-chart-card">
          <div className="panel-heading"><div><h2>Vote distribution</h2><p>Votes across poll options</p></div></div>
          {voteDistributionData.labels.length ? (
            <div className="feature-chart" role="img" aria-label="Vote distribution across poll options">
              <Doughnut
                data={voteDistributionChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '58%',
                  plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                }}
              />
            </div>
          ) : (
            <p className="muted-copy">Vote distribution will appear after participants vote.</p>
          )}
        </section>
      </div>
      <p className="feature-data-note">{discussions.length} discussions · {feedback.length} feedback submissions. Participation totals depend on the data available in this browser.</p>
    </div>
  )
}
