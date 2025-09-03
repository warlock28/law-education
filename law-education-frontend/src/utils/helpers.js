export const formatDate = (isoString) => {
  const d = new Date(isoString)
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export const formatTime = (isoString) => {
  const d = new Date(isoString)
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export const formatCurrency = (amount, currency = 'USD') =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency
  }).format(amount)

export const sleep = (ms) => new Promise(r => setTimeout(r, ms))
