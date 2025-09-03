export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export const stages = [
  { label: 'LSAT Preparation', value: 1 },
  { label: 'Law School Support', value: 2 },
  { label: 'Bar Exam Preparation', value: 3 }
]

export const categories = [
  'Logical Reasoning',
  'Logic Games',
  'Reading Comprehension',
  'Contracts',
  'Torts',
  'Civil Procedure',
  'Property',
  'Criminal Law',
  'Constitutional Law',
  'Evidence',
  'Bar Review'
]
