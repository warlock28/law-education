import * as Yup from 'yup'

export const loginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid email').required('Required'),
  password: Yup.string().min(6, 'Min 6 chars').required('Required')
})

export const registerSchema = Yup.object().shape({
  name: Yup.string().required('Required'),
  email: Yup.string().email('Invalid').required('Required'),
  password: Yup.string().min(6, 'Min 6 chars').required('Required'),
  currentStatus: Yup.string().required('Required'),
  examType: Yup.string().required('Required')
})

export const profileSchema = Yup.object().shape({
  name: Yup.string().required('Required'),
  phone: Yup.string().nullable(),
  currentStatus: Yup.string().required('Required'),
  examType: Yup.string().required('Required')
})

export const intakeSchema = Yup.object().shape({
  weakAreas: Yup.string().required('Required'),
  careerGoals: Yup.string(),
  targetLawSchools: Yup.string(),
  preferredTutoringSchedule: Yup.string(),
  preferredSessionLength: Yup.number().min(30),
  studyGoals: Yup.string()
})

export const passwordSchema = Yup.object().shape({
  currentPassword: Yup.string().required('Required'),
  newPassword: Yup.string().min(6, 'Min 6 chars').required('Required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword'), null], 'Passwords must match')
})
