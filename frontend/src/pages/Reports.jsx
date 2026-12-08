import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Download, Filter, FileText, Table2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import { useFeatures } from '../context/FeatureContext'
import { isDemoMode } from '../services/api'
import { useDecisions } from '../context/DecisionContext'
import { getCommunityReports, resolveReport } from '../services/reportService'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ConfirmDialog'

const escapeCsv = (value) => {
  const text = String(value ?? '')
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safeText.replaceAll('"', '""')}"`
}

export default function Reports() {
    const { communityId } = useParams()
  const { moderationItems } = useFeatures()
  const { showToast } = useToast()
const [showResolveDialog, setShowResolveDialog] = useState(false)
const [selectedReportAction, setSelectedReportAction] = useState(null)
  const { decisions, polls } = useDecisions()
  const [type, setType] = useState('All')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [error, setError] = useState('')
  const [communityReports, setCommunityReports] = useState([])
  const [exporting, setExporting] = useState('')
  


const [reportsLoading, setReportsLoading] = useState(false)
const [reportsError, setReportsError] = useState('')
useEffect(() => {
  if (!communityId) return

  const loadReports = async () => {
    setReportsLoading(true)
    setReportsError('')

    try {
      const data = await getCommunityReports(communityId)
      setCommunityReports(data?.content || data || [])
    } catch (err) {
      console.error('Failed to load community reports:', err)
      setReportsError(err.response?.data?.message || 'Failed to load community reports.')
    } finally {
      setReportsLoading(false)
    }
  }

  loadReports()
}, [communityId])
const handleResolveReport = (reportId, action) => {
  setSelectedReportAction({ reportId, action })
  setShowResolveDialog(true)
}
const confirmResolveReport = async () => {
  if (!selectedReportAction) return

  const { reportId, action } = selectedReportAction

  try {
    await resolveReport(reportId, action)

    const data = await getCommunityReports(communityId)
    setCommunityReports(data?.content || data || [])

    showToast(
      `Report ${action.replaceAll('_', ' ').toLowerCase()} successfully!`,
      'success',
    )
  } catch (err) {
    showToast(
      err.response?.data?.message || 'Failed to resolve report.',
      'error',
    )
  } finally {
    setShowResolveDialog(false)
    setSelectedReportAction(null)
  }
}
  const allReports = useMemo(() => {
  const decisionReports = decisions.map((decision) => ({
    id: `decision-${decision.id}`,
    type: 'Decision report',
    title: decision.title,
    detail: `${decision.options?.length || 0} options · ${decision.participants || 0} participants`,
    status: decision.status || 'Available',
    date: decision.createdAt || '',
   link: `/decision/${decision.id}`,
  }))

  const pollReports = polls.map((poll) => ({
    id: `poll-${poll.id}`,
    type: 'Poll results',
    title: poll.title,
    detail: `${poll.options?.length || 0} options · ${
      Object.values(poll.votes || {}).reduce((sum, count) => sum + count, 0)
    } votes`,
    status: 'Available',
    date: poll.closesAt || '',
    link: `/polls/${poll.id}/results`,
  }))

  const moderationReports = moderationItems.map((item) => ({
    id: `moderation-${item.id}`,
    type: 'Community participation',
    title: item.title,
    detail: `${item.contentType} · ${item.reason}`,
    status: item.status,
    date: item.createdAt?.slice(0, 10) || '',
    link: '/moderation',
  }))

  return [...decisionReports, ...pollReports, ...moderationReports]
}, [decisions, polls, moderationItems])

const types = communityId
  ? ['COMMENT', 'DISCUSSION']
  : [...new Set(allReports.map((report) => report.type))]
const filteredCommunityReports = useMemo(() => {
  
  return communityReports.filter((report) => {
    const reportDate = report.createdAt?.slice(0, 10) || ''

    const matchesType =
      type === 'All' || report.contentType === type

    const matchesFromDate =
      !fromDate || reportDate >= fromDate

    const matchesToDate =
      !toDate || reportDate <= toDate

    return matchesType && matchesFromDate && matchesToDate
  })
}, [communityReports, type, fromDate, toDate])
const filtered = useMemo(() => allReports.filter((report) => (
  (type === 'All' || report.type === type)
  && (!fromDate || report.date >= fromDate)
  && (!toDate || report.date <= toDate)
)), [fromDate, allReports, toDate, type])
  const exportRows = useMemo(() => {
    if (communityId) {
      return filteredCommunityReports.map((report) => [
        report.reporterName || '',
        `${report.contentType || ''} #${report.contentId || ''}`,
        report.reason || '',
        report.description || '',
        report.status || '',
        report.createdAt?.slice(0, 10) || '',
      ])
    }
    return filtered.map((report) => [
      report.type,
      report.title,
      report.detail,
      report.status,
      report.date,
    ])
  }, [communityId, filteredCommunityReports, filtered])
  const validateExport = () => {
    if (fromDate && toDate && fromDate > toDate) {
      setError('The start date must be on or before the end date.')
      return false
    }
    setError('')
    return true
  }

  const downloadBlob = (content, fileName, mimeType) => {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const downloadCsv = () => {
    if (!validateExport()) return
    if (!exportRows.length) {
      setError('There are no reports in the selected date range to export.')
      return
    }

    setExporting('csv')
    const header = communityId
      ? ['Reporter', 'Content', 'Reason', 'Description', 'Status', 'Date']
      : ['Type', 'Title', 'Details', 'Status', 'Date']
    const rows = exportRows
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n')
    downloadBlob(csv, communityId ? 'community-reports.csv' : 'decisionhub-reports.csv', 'text/csv;charset=utf-8')
    setExporting('')
  }

  const downloadExcel = () => {
  if (!validateExport()) return

  if (!exportRows.length) {
    setError('There are no reports in the selected date range to export.')
    return
  }

  setExporting('excel')

  try {
    const header = communityId
      ? ['Reporter', 'Content', 'Reason', 'Description', 'Status', 'Date']
      : ['Type', 'Title', 'Details', 'Status', 'Date']

    const worksheet = XLSX.utils.aoa_to_sheet([
      header,
      ...exportRows,
    ])

    worksheet['!cols'] = header.map(() => ({ wch: 22 }))

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Reports')

    XLSX.writeFile(
      workbook,
      communityId ? 'community-reports.xlsx' : 'decisionhub-reports.xlsx',
    )

    showToast('Excel report downloaded successfully.', 'success')
  } catch (err) {
    console.error('Excel export failed:', err)
    showToast('Failed to export Excel report.', 'error')
  } finally {
    setExporting('')
  }
}

  const printPdf = () => {
  if (!validateExport()) return

  if (!exportRows.length) {
    setError('There are no reports in the selected date range to export.')
    return
  }

  setExporting('pdf')

  try {
    const doc = new jsPDF({
      orientation: communityId ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
    })

    const header = communityId
      ? ['Reporter', 'Content', 'Reason', 'Description', 'Status', 'Date']
      : ['Type', 'Title', 'Details', 'Status', 'Date']

    doc.setFontSize(18)
    doc.text('DecisionHub Reports', 14, 18)

    doc.setFontSize(10)
    doc.text(
      `Generated: ${new Date().toLocaleString()}`,
      14,
      26,
    )

    autoTable(doc, {
      head: [header],
      body: exportRows,
      startY: 32,
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: 'linebreak',
      },
      headStyles: {
        fontStyle: 'bold',
      },
      margin: { left: 14, right: 14 },
    })

    doc.save(
      communityId ? 'community-reports.pdf' : 'decisionhub-reports.pdf',
    )

    showToast('PDF report downloaded successfully.', 'success')
  } catch (err) {
    console.error('PDF export failed:', err)
    showToast('Failed to export PDF report.', 'error')
  } finally {
    setExporting('')
  }
}

  
    const reportLink = (report) => report.link || '/moderation'

  return (
    <div className="page-block feature-page">
      <PageHeading
        title="Reports"
        description="Review decision, poll, and community participation reports."
        actions={
          <>
            <button type="button" className="button button--primary button--small" onClick={downloadCsv} disabled={Boolean(exporting)}>
              <Download size={15} /> {exporting === 'csv' ? 'Exporting...' : 'CSV'}
            </button>
            <button type="button" className="button button--primary button--small" onClick={downloadExcel} disabled={Boolean(exporting)}>
              <Table2 size={15} /> {exporting === 'excel' ? 'Exporting...' : 'Excel'}
            </button>
            <button type="button" className="button button--primary" onClick={printPdf} disabled={Boolean(exporting)}>
              <FileText size={15} /> {exporting === 'pdf' ? 'Preparing...' : 'PDF'}
            </button>
          </>
        }
      />
      <section className="panel-card feature-report-filters">
        <div className="feature-filter-title"><Filter size={16} /><strong>Filter reports</strong></div>
        <label className="form-control">Report type
          <select className="form-input" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="All">All report types</option>
            {types.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="form-control">From
          <input className="form-input" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
        </label>
        <label className="form-control">To
          <input className="form-input" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
        </label>
        <button type="button" className="button button--outline" onClick={() => { setType('All'); setFromDate(''); setToDate(''); setError('') }}>Clear filters</button>
      </section>
      {isDemoMode ? <p className="feature-demo-note">Demo reports are stored in this browser; exported files contain only the rows shown below.</p> : null}
      {communityId && (
  <section className="panel-card">
    <div className="panel-heading">
      <div>
        <h2>Community Moderation Reports</h2>
        <p>Review reports submitted by community members.</p>
      </div>
    </div>

    {reportsLoading && <p>Loading reports...</p>}

    {reportsError && <p className="form-alert">{reportsError}</p>}

    {!reportsLoading && !reportsError && communityReports.length === 0 && (
      <div className="empty-state">
        <p>No reports submitted for this community.</p>
      </div>
    )}

   {!reportsLoading && !reportsError && filteredCommunityReports.length > 0 && (
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reporter</th>
              <th>Content</th>
              <th>Reason</th>
              <th>Description</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCommunityReports.map((report) => (
              <tr key={report.id}>
                <td>{report.reporterName}</td>
                <td>{report.contentType} #{report.contentId}</td>
                <td>{report.reason}</td>
                <td>{report.description || '—'}</td>
                <td>{report.status}</td>
                <td>{report.createdAt ? report.createdAt.slice(0, 10) : '—'}</td>
                <td>
  {report.status === 'PENDING' ? (
    <div className="report-actions">
      <button
        type="button"
        className="button button--outline"
        onClick={() => handleResolveReport(report.id, 'DISMISS')}
      >
        Dismiss
      </button>

      <button
        type="button"
        className="button button--outline"
        onClick={() => handleResolveReport(report.id, 'REMOVE_CONTENT')}
      >
        Remove Content
      </button>

      <button
        type="button"
        className="button button--outline"
        onClick={() => handleResolveReport(report.id, 'RESTRICT_MEMBER')}
      >
        Restrict Member
      </button>
    </div>
  ) : (
    <span>Reviewed</span>
  )}
</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}
      
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      {!communityId && (
  <section className="panel-card table-panel feature-report-table">
        <div className="panel-heading"><div><h2>Available reports</h2><p>{filtered.length} report{filtered.length === 1 ? '' : 's'}</p></div></div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Report</th><th>Type</th><th>Details</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {filtered.map((report) => (
                <tr key={report.id}>
                  <td><Link className="table-title" to={reportLink(report)}>{report.title}</Link></td>
                  <td>{report.type}</td>
                  <td>{report.detail}</td>
                  <td><span className={`feature-status status-${report.status.toLowerCase().replaceAll(' ', '-')}`}>{report.status}</span></td>
                  <td>{report.date}</td>
                </tr>
              ))}
              {!filtered.length ? <tr><td colSpan="5">No reports match the selected filters.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>)}
      <ConfirmDialog
  open={showResolveDialog}
  title="Confirm Report Action"
  message={
    selectedReportAction
      ? `Are you sure you want to ${selectedReportAction.action
          .replaceAll('_', ' ')
          .toLowerCase()}?`
      : ''
  }
  confirmText="Confirm"
  cancelText="Cancel"
  onConfirm={confirmResolveReport}
  onCancel={() => {
    setShowResolveDialog(false)
    setSelectedReportAction(null)
  }}
/>
    </div>
  )
}
