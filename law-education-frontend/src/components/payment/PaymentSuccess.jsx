import React from 'react'
import { Link } from 'react-router-dom'

const PaymentSuccess = ({ reference, next }) => (
  <div className="max-w-md mx-auto bg-white p-6 rounded shadow text-center">
    <h2 className="text-2xl font-semibold mb-4 text-green-600">Payment Successful!</h2>
    <p className="mb-6">
      Your payment reference: <strong>{reference}</strong>
    </p>
    <div className="flex justify-center gap-4">
      <Link to={next} className="bg-primary-600 text-white py-2 px-6 rounded hover:bg-primary-700 transition">
        Continue
      </Link>
      <Link to="/dashboard" className="border border-primary-600 text-primary-600 py-2 px-6 rounded hover:bg-primary-100 transition">
        Go to Dashboard
      </Link>
    </div>
  </div>
)

export default PaymentSuccess
