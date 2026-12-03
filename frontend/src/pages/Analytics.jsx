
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
import {
  Activity,
  CircleCheck,
  RefreshCw,
  UsersRound,
  MessageSquare,
  MessageCircle,
} from 'lucide-react'
import PageHeading from '../components/PageHeading'
import { isDemoMode } from '../services/api'
import { getAnalyticsDashboard } from '../services/analyticsService'

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const chartColors = ['#12b8a5', '#5273df', '#f0a04b', '#8169cf', '#4b98c7', '#e35454']

export default function Analytics() {
  const [dashboard, setDashboard] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const fetchAnalytics = async () => {
      if (isDemoMode) {
        setDashboard(null)
        return
      }

      setAnalyticsLoading(true)
      setAnalyticsError('')

      try {
        const data = await getAnalyticsDashboard()

        if (!cancelled) {
          setDashboard(data)
        }
      } catch (error) {
        if (!cancelled) {
          setAnalyticsError(
            error?.response?.data?.message ||
            'Unable to load analytics. Please try again.'
          )
        }
      } finally {
        if (!cancelled) {
          setAnalyticsLoading(false)
        }
      }
    }

    fetchAnalytics()

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  const overview = dashboard?.overview
  const decisions = dashboard?.decisions
  const voting = dashboard?.voting
  const communities = dashboard?.communities
  const engagement = dashboard?.engagement
  const trends = dashboard?.trends

  const stats = [
    { label: 'Total decisions', value: overview?.totalDecisions ?? 0, icon: Activity },
    { label: 'Active decisions', value: overview?.activeDecisions ?? 0, icon: CircleCheck },
    { label: 'Total votes', value: overview?.totalBallots ?? 0, icon: CircleCheck },
    { label: 'Active communities', value: overview?.totalCommunities ?? 0, icon: UsersRound },
    { label: 'Total memberships', value: communities?.totalMemberships ?? 0, icon: UsersRound },
    { label: 'Total comments', value: engagement?.totalComments ?? 0, icon: MessageSquare },
    { label: 'Total feedback', value: engagement?.totalFeedback ?? 0, icon: MessageCircle },
  ]

  const categoryData = useMemo(() => {
    const data = decisions?.byCategory || {}
    return { labels: Object.keys(data), values: Object.values(data) }
  }, [decisions])

  const statusData = useMemo(() => {
    const data = decisions?.byStatus || {}
    return { labels: Object.keys(data), values: Object.values(data) }
  }, [decisions])

  const participationData = useMemo(() => {
    const points = trends?.points || []
    return {
      labels: points.map((point) => point.date),
      values: points.map((point) =>
        Number(point.ballotsSubmitted || 0) +
        Number(point.commentsPosted || 0) +
        Number(point.feedbackSubmitted || 0)
      ),
    }
  }, [trends])

  const voteDistributionData = useMemo(() => {
    const options = voting?.optionDistributions || []
    return {
      labels: options.map((option) => option.title),
      values: options.map((option) => option.voteCount),
    }
  }, [voting])

  const communityRoleData = useMemo(() => {
    const data = communities?.byRole || {}
    return { labels: Object.keys(data), values: Object.values(data) }
  }, [communities])

  const feedbackTypeData = useMemo(() => {
    const data = engagement?.feedbackByType || {}
    return { labels: Object.keys(data), values: Object.values(data) }
  }, [engagement])

  const feedbackStatusData = Object.entries(engagement?.feedbackByStatus || {})
  const topCommunities = communities?.mostActiveCommunities || []
  const topDiscussed = engagement?.mostDiscussedDecisions || []

  const makeBarData = (labels, values, label, color = '#5273df') => ({
    labels,
    datasets: [{
      label,
      data: values,
      backgroundColor: color,
      borderRadius: 5,
    }],
  })

  const makeDoughnutData = (labels, values) => ({
    labels,
    datasets: [{
      data: values,
      backgroundColor: chartColors,
      borderWidth: 0,
    }],
  })

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  }

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '58%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 10, font: { size: 10 } },
      },
    },
  }

  return (
    <div className="page-block feature-page analytics-page">
      <PageHeading
        title="Analytics"
        description="A snapshot of decisions, voting, and community participation."
        actions={
          <button
            type="button"
            className="button button--outline"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={analyticsLoading || isDemoMode}
          >
            <RefreshCw
              size={15}
              className={analyticsLoading ? 'is-spinning' : ''}
            />
            Refresh
          </button>
        }
      />

      {isDemoMode && (
        <p className="feature-demo-note">
          Live backend analytics are unavailable in demo mode.
        </p>
      )}

      {analyticsLoading && (
        <p className="feature-loading-note" role="status">
          Loading analytics...
        </p>
      )}

      {analyticsError && (
        <p className="form-alert" role="alert">
          {analyticsError}
        </p>
      )}

      {/* Summary cards */}
      <div className="stats-grid feature-analytics-stats">
        {stats.map(({ label, value, icon: Icon }) => (
          <article className="stat-card feature-stat-card" key={label}>
            <div className="stat-card-top">
              <p>{label}</p>
              <span className="stat-icon">
                <Icon size={17} />
              </span>
            </div>
            <h2>{Number(value).toLocaleString()}</h2>
            <span className="stat-caption">Backend analytics</span>
          </article>
        ))}
      </div>

      {/* Decision analytics */}
      <div className="feature-chart-grid">
        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Decisions by category</h2>
              <p>Distribution across decision topics</p>
            </div>
          </div>
          {categoryData.labels.length ? (
            <div className="feature-chart">
              <Bar
                data={makeBarData(categoryData.labels, categoryData.values, 'Decisions', '#12b8a5')}
                options={barOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Category analytics will appear when decisions are available.</p>
          )}
        </section>

        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Decision status</h2>
              <p>Decisions grouped by current status</p>
            </div>
          </div>
          {statusData.labels.length ? (
            <div className="feature-chart">
              <Doughnut
                data={makeDoughnutData(statusData.labels, statusData.values)}
                options={doughnutOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Decision status statistics will appear here.</p>
          )}
        </section>

        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Participation</h2>
              <p>Recent voting, comments, and feedback activity</p>
            </div>
          </div>
          {participationData.labels.length ? (
            <div className="feature-chart">
              <Bar
                data={makeBarData(participationData.labels, participationData.values, 'Participation events')}
                options={barOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Participation statistics will appear when activity is recorded.</p>
          )}
        </section>

        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Vote distribution</h2>
              <p>Votes across poll options</p>
            </div>
          </div>
          {voteDistributionData.labels.length ? (
            <div className="feature-chart">
              <Doughnut
                data={makeDoughnutData(voteDistributionData.labels, voteDistributionData.values)}
                options={doughnutOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Vote distribution will appear after participants vote.</p>
          )}
        </section>
      </div>

      {/* Community analytics */}
      <div className="feature-chart-grid">
        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Community members by role</h2>
              <p>Distribution of community membership roles</p>
            </div>
          </div>
          {communityRoleData.labels.length ? (
            <div className="feature-chart">
              <Doughnut
                data={makeDoughnutData(communityRoleData.labels, communityRoleData.values)}
                options={doughnutOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Community role statistics will appear here.</p>
          )}
        </section>

        <section className="panel-card feature-chart-card">
  <div className="panel-heading">
    <div>
      <h2>Most active communities</h2>
      <p>Communities with the most active members</p>
    </div>
    <UsersRound size={20} />
  </div>

  {topCommunities.length ? (
    <div className="analytics-ranking-list">
      {topCommunities.map((community, index) => {
        const maxMembers = Math.max(
          ...topCommunities.map((item) => Number(item.memberCount || 0)),
          1
        )
        const count = Number(community.memberCount || 0)

        return (
          <div className="analytics-ranking-item" key={community.communityId}>
            <div className="analytics-ranking-top">
              <div className="analytics-rank-number">{index + 1}</div>
              <div className="analytics-ranking-info">
                <strong>{community.communityName}</strong>
                <span>Active members</span>
              </div>
              <span className="analytics-count">{count}</span>
            </div>
            <div className="analytics-progress-track">
              <div
                className="analytics-progress-fill"
                style={{ width: `${(count / maxMembers) * 100}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  ) : (
    <p className="muted-copy">Community activity will appear here.</p>
  )}
</section>
      </div>

      {/* Engagement analytics */}
      <div className="feature-chart-grid">
        <section className="panel-card feature-chart-card">
          <div className="panel-heading">
            <div>
              <h2>Feedback by type</h2>
              <p>Suggestions, advice, and other feedback</p>
            </div>
          </div>
          {feedbackTypeData.labels.length ? (
            <div className="feature-chart">
              <Doughnut
                data={makeDoughnutData(feedbackTypeData.labels, feedbackTypeData.values)}
                options={doughnutOptions}
              />
            </div>
          ) : (
            <p className="muted-copy">Feedback type statistics will appear here.</p>
          )}
        </section>

        <section className="panel-card feature-chart-card">
  <div className="panel-heading">
    <div>
      <h2>Feedback by status</h2>
      <p>Current status of submitted feedback</p>
    </div>
    <MessageSquare size={20} />
  </div>

  {feedbackStatusData.length ? (
    <div className="analytics-status-list">
      {feedbackStatusData.map(([status, count]) => (
        <div className="analytics-status-item" key={status}>
          <div className="analytics-status-icon">
            <CircleCheck size={18} />
          </div>
          <div className="analytics-status-info">
            <strong>{status.replaceAll('_', ' ')}</strong>
            <span>Feedback entries</span>
          </div>
          <span className="analytics-count">{count}</span>
        </div>
      ))}
    </div>
  ) : (
    <p className="muted-copy">Feedback status statistics will appear here.</p>
  )}
</section>

<section className="panel-card feature-chart-card">
  <div className="panel-heading">
    <div>
      <h2>Most discussed decisions</h2>
      <p>Decisions receiving the most comments</p>
    </div>
    <MessageCircle size={20} />
  </div>

  {topDiscussed.length ? (
    <div className="analytics-ranking-list">
      {topDiscussed.map((decision, index) => (
        <div className="analytics-discussion-item" key={decision.decisionId}>
          <div className="analytics-rank-number">{index + 1}</div>
          <div className="analytics-ranking-info">
            <strong>{decision.title}</strong>
            <span>Community discussion</span>
          </div>
          <div className="analytics-comment-count">
            <MessageCircle size={14} />
            {decision.commentCount}
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div className="analytics-empty-state">
      <MessageCircle size={25} />
      <strong>No discussions yet</strong>
      <p>Discussion statistics will appear when comments are added.</p>
    </div>
  )}
</section>
      </div>
    </div>
  )
}
