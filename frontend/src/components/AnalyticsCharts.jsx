import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'

const tooltipStyle = { border: '1px solid #dce8f1', borderRadius: 10, fontSize: 12, boxShadow: '0 8px 24px #143f5d1a' }

function EmptyChart({ title, detail }) {
  return <div className="empty-state"><strong>{title}</strong><p>{detail}</p></div>
}

export default function AnalyticsCharts({ categories, priorities, statuses }) {
  const categoryRows = Array.isArray(categories) ? categories : []
  const priorityRows = Array.isArray(priorities) ? priorities : []
  const statusRows = Array.isArray(statuses) ? statuses : []
  return <div className="analytics-grid">
    <section className="surface-card chart-card">
      <header className="section-title"><h2>Reports by Water Loss Category</h2></header>
      {categoryRows.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryRows} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}><CartesianGrid stroke="#e8f0f5" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="category" tick={{ fontSize: 11, fill: '#6f879b' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6f879b' }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="reports" fill="#0b91c6" radius={[6,6,0,0]} maxBarSize={48} /></BarChart></ResponsiveContainer></div> : <EmptyChart title="No incident data" detail="Category analytics appear when reports are available." />}
    </section>
    <section className="surface-card chart-card">
      <header className="section-title"><h2>Active Priority & Resolution Mix</h2></header>
      {priorityRows.length ? <div className="chart-area chart-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={priorityRows} dataKey="value" nameKey="name" innerRadius={66} outerRadius={98} paddingAngle={3} stroke="#fff" strokeWidth={3}>{priorityRows.map(entry => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer></div> : <EmptyChart title="No issue data" detail="The chart will populate from your backend." />}
      <div className="chart-legend">{priorityRows.map(item => <span key={item.name}><i style={{ background: item.color }} />{item.name}: {item.value}</span>)}</div>
    </section>
    <section className="surface-card chart-card chart-wide">
      <header className="section-title"><div><h2>Incident Workflow Status</h2><p>Open reports through verified repair</p></div></header>
      {statusRows.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusRows} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}><CartesianGrid stroke="#e8f0f5" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6f879b' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6f879b' }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="reports" fill="#0b91c6" radius={[6,6,0,0]} maxBarSize={58} /></BarChart></ResponsiveContainer></div> : <EmptyChart title="No workflow data" detail="Status analytics appear when reports are available." />}
    </section>
  </div>
}
