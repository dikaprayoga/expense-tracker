import React, { useState, useEffect } from 'react'
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  TrendingUp,
  PieChart,
  Filter,
  X,
  Calendar,
  FileText,
  RefreshCw
} from 'lucide-react'

// Color map for categories
const CATEGORY_COLORS = {
  // Expense
  Food: '#f43f5e',
  Rent: '#3b82f6',
  Utilities: '#f59e0b',
  Entertainment: '#a855f7',
  Transportation: '#06b6d4',
  Healthcare: '#10b981',
  Shopping: '#ec4899',
  
  // Income
  Salary: '#10b981',
  Freelance: '#3b82f6',
  Investments: '#8b5cf6',
  Gift: '#e11d48',
  
  // Shared / General
  Other: '#6b7280',
}

const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Utilities', 'Entertainment', 'Transportation', 'Healthcare', 'Shopping', 'Other']
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other']

function App() {
  // API Core State
  const [transactions, setTransactions] = useState([])
  const [metrics, setMetrics] = useState({ total_income: 0, total_expense: 0, balance: 0 })
  const [categories, setCategories] = useState([])
  const [trends, setTrends] = useState([])
  
  // App UI State
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  
  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editId, setEditId] = useState(null)
  
  const [formTitle, setFormTitle] = useState('')
  const [formAmount, setFormAmount] = useState('')
  const [formType, setFormType] = useState('expense')
  const [formCategory, setFormCategory] = useState('Food')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formNotes, setFormNotes] = useState('')

  // Format currency in Rupiah (IDR)
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  // Format Date to local display
  const formatDate = (dateString) => {
    if (!dateString) return ''
    const options = { year: 'numeric', month: 'short', day: 'numeric' }
    return new Date(dateString).toLocaleDateString('id-ID', options)
  }

  // Fetch all transactions (with filters) and summary dashboard metrics
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Build query string
      const params = new URLSearchParams()
      if (selectedType !== 'all') params.append('type', selectedType)
      if (selectedCategory) params.append('category', selectedCategory)
      if (searchQuery) params.append('search', searchQuery)

      // 1. Fetch transactions
      const txRes = await fetch(`/api/transactions?${params.toString()}`)
      const txData = await txRes.json()
      setTransactions(txData)

      // 2. Fetch summary metrics
      const summaryRes = await fetch('/api/transactions/summary')
      const summaryData = await summaryRes.json()
      setMetrics(summaryData.metrics)
      setCategories(summaryData.categories)
      setTrends(summaryData.trends)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch data on mount and filter changes
  useEffect(() => {
    fetchData()
  }, [selectedType, selectedCategory, searchQuery])

  // Open Modal to Add
  const openAddModal = () => {
    setFormTitle('')
    setFormAmount('')
    setFormType('expense')
    setFormCategory('Food')
    setFormDate(new Date().toISOString().split('T')[0])
    setFormNotes('')
    setIsEditing(false)
    setEditId(null)
    setIsModalOpen(true)
  }

  // Open Modal to Edit
  const openEditModal = (tx) => {
    setFormTitle(tx.title)
    setFormAmount(tx.amount.toString())
    setFormType(tx.type)
    setFormCategory(tx.category)
    // format date as YYYY-MM-DD for date input
    const parsedDate = tx.date ? new Date(tx.date).toISOString().split('T')[0] : ''
    setFormDate(parsedDate)
    setFormNotes(tx.notes || '')
    setIsEditing(true)
    setEditId(tx.id)
    setIsModalOpen(true)
  }

  // Handle Form Submission (Add or Edit)
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formTitle || !formAmount || !formDate || !formCategory) {
      alert('Mohon isi kolom yang wajib diisi.')
      return
    }

    const payload = {
      title: formTitle,
      amount: parseFloat(formAmount),
      type: formType,
      category: formCategory,
      date: formDate,
      notes: formNotes
    }

    try {
      let response
      if (isEditing) {
        response = await fetch(`/api/transactions/${editId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      } else {
        response = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      }

      if (response.ok) {
        setIsModalOpen(false)
        fetchData()
      } else {
        const errorData = await response.json()
        alert('Gagal menyimpan transaksi: ' + JSON.stringify(errorData.errors))
      }
    } catch (error) {
      console.error('Error submitting form:', error)
      alert('Terjadi kesalahan koneksi.')
    }
  }

  // Handle Delete
  const handleDelete = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) return

    try {
      const response = await fetch(`/api/transactions/${id}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        fetchData()
      } else {
        alert('Gagal menghapus transaksi.')
      }
    } catch (error) {
      console.error('Error deleting transaction:', error)
    }
  }

  // Helper: Update category when switching type in form
  const handleFormTypeChange = (type) => {
    setFormType(type)
    setFormCategory(type === 'expense' ? 'Food' : 'Salary')
  }

  // Donut Chart SVG Path Calculations
  const renderDonutChart = () => {
    if (categories.length === 0) {
      return (
        <div className="empty-state" style={{ padding: '24px 0' }}>
          <PieChart size={32} className="empty-state-icon" />
          <p>Belum ada data pengeluaran</p>
        </div>
      )
    }

    const radius = 50
    const strokeWidth = 10
    const circumference = 2 * Math.PI * radius
    let currentOffset = 0

    return (
      <div className="chart-container">
        <svg width="180" height="180" viewBox="0 0 140 140" className="donut-chart-svg">
          {categories.map((cat, idx) => {
            const percentage = cat.percentage
            const strokeDashArray = `${(percentage / 100) * circumference} ${circumference}`
            const strokeDashOffset = currentOffset
            currentOffset -= (percentage / 100) * circumference
            
            const color = CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.Other

            return (
              <circle
                key={idx}
                className="donut-segment"
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDashArray}
                strokeDashoffset={strokeDashOffset}
              />
            )
          })}
          <circle cx="70" cy="70" r="40" fill="#0d121f" />
          <text x="70" y="70" className="donut-center-text" style={{ fontSize: '10px', fontWeight: 'bold' }}>
            Breakdown
          </text>
        </svg>

        {/* Legend */}
        <div className="donut-legend">
          {categories.slice(0, 5).map((cat, idx) => {
            const color = CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.Other
            return (
              <div className="donut-legend-item" key={idx}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <div className="legend-color-box" style={{ backgroundColor: color }} />
                  <span style={{ fontWeight: '500' }}>{cat.category}</span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {cat.percentage}%
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Trend Bar Chart Scaling Calculations
  const renderTrendChart = () => {
    // Find the max value in trends to scale heights
    const maxVal = Math.max(...trends.map(t => Math.max(t.income, t.expense)), 100000)

    return (
      <div className="bar-chart-container">
        <div className="bar-chart-bars">
          {trends.map((item, idx) => {
            const incHeight = (item.income / maxVal) * 100
            const expHeight = (item.expense / maxVal) * 100

            return (
              <div className="bar-pair" key={idx}>
                <div 
                  className="bar income" 
                  style={{ height: `${Math.max(incHeight, 2)}%` }} 
                />
                <div 
                  className="bar expense" 
                  style={{ height: `${Math.max(expHeight, 2)}%` }} 
                />
                
                {/* Tooltip on hover */}
                <div className="tooltip">
                  <strong>{item.label}</strong>
                  <div style={{ color: 'var(--color-income)', margin: '4px 0 2px' }}>
                    Pemasukan: {formatCurrency(item.income)}
                  </div>
                  <div style={{ color: 'var(--color-expense)' }}>
                    Pengeluaran: {formatCurrency(item.expense)}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="bar-labels">
          {trends.map((item, idx) => (
            <div className="bar-pair-label" key={idx}>{item.label.split(' ')[0]}</div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Top Header */}
      <header className="glass-panel app-header">
        <div className="brand">
          <div className="logo-icon">
            <TrendingUp size={24} />
          </div>
          <div>
            <h1>Expense Tracker</h1>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Dashboard Finansial Pribadi</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={fetchData} title="Refresh Data">
            <RefreshCw size={16} />
          </button>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} /> Transaksi Baru
          </button>
        </div>
      </header>

      {/* Main Metrics */}
      <section className="metrics-grid">
        <div className="glass-panel metric-card balance">
          <div className="metric-header">
            <span>Saldo Bersih</span>
            <div className="metric-icon">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ color: metrics.balance >= 0 ? 'var(--text-primary)' : 'var(--color-expense)' }}>
            {formatCurrency(metrics.balance)}
          </div>
          <div className="metric-footer">Total akumulasi finansial</div>
        </div>

        <div className="glass-panel metric-card income">
          <div className="metric-header">
            <span>Pemasukan</span>
            <div className="metric-icon">
              <ArrowUpRight size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ color: 'var(--color-income)' }}>
            {formatCurrency(metrics.total_income)}
          </div>
          <div className="metric-footer">Semua dana yang masuk</div>
        </div>

        <div className="glass-panel metric-card expense">
          <div className="metric-header">
            <span>Pengeluaran</span>
            <div className="metric-icon">
              <ArrowDownRight size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ color: 'var(--color-expense)' }}>
            {formatCurrency(metrics.total_expense)}
          </div>
          <div className="metric-footer">Semua dana yang dibelanjakan</div>
        </div>
      </section>

      {/* Charts Section */}
      <section className="charts-grid">
        <div className="glass-panel">
          <div className="chart-header">
            <h3 className="chart-title">Breakdown Pengeluaran</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Berdasarkan Kategori</span>
          </div>
          {renderDonutChart()}
        </div>

        <div className="glass-panel">
          <div className="chart-header">
            <h3 className="chart-title">Tren Bulanan</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>6 Bulan Terakhir</span>
          </div>
          {renderTrendChart()}
        </div>
      </section>

      {/* Filters and List */}
      <section className="glass-panel" style={{ marginTop: '24px' }}>
        <div className="filters-bar">
          <div className="search-input-wrapper">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              placeholder="Cari transaksi..."
              className="input-field"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <select
              className="input-field select-field"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: '160px' }}
            >
              <option value="">Semua Kategori</option>
              {/* Combine both income and expense categories for filter options */}
              {Array.from(new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <div className="type-filter-group">
              <button
                className={`filter-tab ${selectedType === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedType('all')}
              >
                Semua
              </button>
              <button
                className={`filter-tab ${selectedType === 'income' ? 'active' : ''}`}
                onClick={() => setSelectedType('income')}
              >
                Pemasukan
              </button>
              <button
                className={`filter-tab ${selectedType === 'expense' ? 'active' : ''}`}
                onClick={() => setSelectedType('expense')}
              >
                Pengeluaran
              </button>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
            <RefreshCw size={24} className="empty-state-icon" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ marginTop: '10px' }}>Memuat data transaksi...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <FileText size={48} className="empty-state-icon" />
            <h4>Tidak Ada Transaksi</h4>
            <p>Mulai catat pengeluaran atau pemasukan baru Anda sekarang.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="transaction-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Keterangan</th>
                  <th>Kategori</th>
                  <th>Tipe</th>
                  <th style={{ textAlignment: 'right' }}>Jumlah</th>
                  <th style={{ width: '100px', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="transaction-row">
                    <td>{formatDate(tx.date)}</td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{tx.title}</div>
                      {tx.notes && <div className="notes-text" title={tx.notes}>{tx.notes}</div>}
                    </td>
                    <td>
                      <span className="badge badge-category">{tx.category}</span>
                    </td>
                    <td>
                      <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                        {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className={`amount-text ${tx.type}`} style={{ whiteSpace: 'nowrap' }}>
                      {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button className="btn-icon-only edit" onClick={() => openEditModal(tx)} title="Edit">
                          <Edit3 size={14} />
                        </button>
                        <button className="btn-icon-only delete" onClick={() => handleDelete(tx.id)} title="Hapus">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Transaction Modal Overlay (Slide up) */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{isEditing ? 'Ubah Transaksi' : 'Tambah Transaksi Baru'}</h3>
              <button className="btn-icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Type Selection */}
                <div className="form-group">
                  <span className="form-label">Tipe Transaksi</span>
                  <div className="type-filter-group" style={{ width: '100%' }}>
                    <button
                      type="button"
                      className={`filter-tab ${formType === 'expense' ? 'active' : ''}`}
                      onClick={() => handleFormTypeChange('expense')}
                      style={{ flex: 1, padding: '10px' }}
                    >
                      Pengeluaran
                    </button>
                    <button
                      type="button"
                      className={`filter-tab ${formType === 'income' ? 'active' : ''}`}
                      onClick={() => handleFormTypeChange('income')}
                      style={{ flex: 1, padding: '10px' }}
                    >
                      Pemasukan
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div className="form-group">
                  <label className="form-label" htmlFor="title">Keterangan / Nama *</label>
                  <input
                    type="text"
                    id="title"
                    className="input-field"
                    placeholder="Contoh: Gaji Bulanan, Starbucks, Token Listrik"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                  />
                </div>

                {/* Amount & Date */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="amount">Jumlah (Rupiah) *</label>
                    <input
                      type="number"
                      id="amount"
                      min="1"
                      step="any"
                      className="input-field"
                      placeholder="Rp"
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="date">Tanggal *</label>
                    <input
                      type="date"
                      id="date"
                      className="input-field"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Category Selection */}
                <div className="form-group">
                  <label className="form-label" htmlFor="category">Kategori *</label>
                  <select
                    id="category"
                    className="input-field select-field"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    required
                  >
                    {formType === 'expense' ? (
                      EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))
                    ) : (
                      INCOME_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))
                    )}
                  </select>
                </div>

                {/* Notes */}
                <div className="form-group">
                  <label className="form-label" htmlFor="notes">Catatan Tambahan (Opsional)</label>
                  <textarea
                    id="notes"
                    className="input-field"
                    placeholder="Masukkan info tambahan seperti lokasi atau metode pembayaran..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    rows={3}
                    style={{ resize: 'none', fontFamily: 'inherit' }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dynamic Keyframe Injection for spin */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}

export default App
