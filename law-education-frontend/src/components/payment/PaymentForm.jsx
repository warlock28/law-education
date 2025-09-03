import React, { useState, useEffect, useContext } from 'react'
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { createPaymentIntent, confirmPayment } from '../../services/payments'
import { AuthContext } from '../../context/AuthContext'
import Loading from '../common/Loading'

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#32325d',
      fontFamily: 'Roboto, sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '16px',
      '::placeholder': { color: '#a0aec0' }
    },
    invalid: {
      color: '#fa755a',
      iconColor: '#fa755a'
    },
  },
}

const PaymentForm = ({ amount, currency, paymentType, courseId, sessionId, onSuccess }) => {
  const stripe = useStripe()
  const elements = useElements()
  const { token } = useContext(AuthContext)
  const [clientSecret, setClientSecret] = useState('')
  const [error, setError] = useState(null)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    const createIntent = async () => {
      try {
        const data = await createPaymentIntent(
          { amount, currency, paymentType, courseId, sessionId },
          token
        )
        setClientSecret(data.gateway.clientSecret)
      } catch (err) {
        setError(err.message || 'Failed to initiate payment.')
      }
    }
    createIntent()
  }, [amount, currency, paymentType, courseId, sessionId, token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!stripe || !elements) return
    setProcessing(true)
    setError(null)

    const cardElement = elements.getElement(CardElement)

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: cardElement }
      })

      if (stripeError) {
        setError(stripeError.message)
        setProcessing(false)
        return
      }

      await confirmPayment(
        { paymentId: paymentIntent.metadata.paymentId, paymentIntentId: paymentIntent.id, paymentMethod: 'stripe' },
        token
      )
      onSuccess(paymentIntent.id)
    } catch (err) {
      setError(err.message || 'Payment failed.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto bg-white p-6 rounded shadow space-y-6">
      <h3 className="text-lg font-semibold">
        Pay {currency} {amount.toFixed(2)}
      </h3>

      {error && <div className="bg-red-100 text-red-700 p-2 rounded">{error}</div>}

      <div className="border border-gray-300 rounded p-3">
        <CardElement options={CARD_ELEMENT_OPTIONS} />
      </div>

      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full bg-primary-600 text-white py-2 rounded disabled:opacity-60 hover:bg-primary-700 transition"
      >
        {processing ? 'Processing…' : 'Pay Now'}
      </button>
    </form>
  )
}

export default PaymentForm
