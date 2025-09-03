import React from 'react'

const PricingPlans = ({ plans, onSelect }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
    {plans.map(plan => (
      <div key={plan.id} className="border rounded-lg p-6 shadow hover:shadow-md cursor-pointer">
        <h3 className="text-xl font-semibold mb-3">{plan.name}</h3>
        <p className="text-gray-600 mb-3">
          {plan.priceType === 'free' ? 'Free' : `$${plan.amount.toFixed(2)}`}
        </p>
        <ul className="list-disc list-inside mb-4 text-gray-700">
          {plan.features.map((feature, idx) => (
            <li key={idx}>{feature}</li>
          ))}
        </ul>
        <button
          onClick={() => onSelect(plan)}
          className="w-full bg-primary-600 text-white py-2 rounded hover:bg-primary-700 transition"
        >
          {plan.priceType === 'free' ? 'Enroll Free' : 'Select Plan'}
        </button>
      </div>
    ))}
  </div>
)

export default PricingPlans
