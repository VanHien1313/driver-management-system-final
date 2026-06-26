import { api } from './driverApi'

export const getTrainingCourses = (params = {}) =>
  api.get('/training/courses', { params })

export const getTrainingCourse = (id) =>
  api.get(`/training/courses/${id}`)

export const createTrainingCourse = (data) =>
  api.post('/training/courses', data)

export const updateTrainingCourse = (id, data) =>
  api.put(`/training/courses/${id}`, data)

export const deleteTrainingCourse = (id) =>
  api.delete(`/training/courses/${id}`)

export const getTrainingResults = (params = {}) =>
  api.get('/training/results', { params })

export const getTrainingResult = (id) =>
  api.get(`/training/results/${id}`)

export const createTrainingResult = (data) =>
  api.post('/training/results', data)

export const updateTrainingResult = (id, data) =>
  api.put(`/training/results/${id}`, data)

export const deleteTrainingResult = (id) =>
  api.delete(`/training/results/${id}`)

export const getTrainingEvaluations = (params = {}) =>
  api.get('/training/evaluations', { params })

export const getTrainingEvaluation = (id) =>
  api.get(`/training/evaluations/${id}`)

export const createTrainingEvaluation = (data) =>
  api.post('/training/evaluations', data)

export const updateTrainingEvaluation = (id, data) =>
  api.put(`/training/evaluations/${id}`, data)

export const deleteTrainingEvaluation = (id) =>
  api.delete(`/training/evaluations/${id}`)
