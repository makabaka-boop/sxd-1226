import request from '@/utils/request'

export function getBuildingList() {
  return request({ url: '/settings/buildings', method: 'get' })
}
export function createBuilding(data) {
  return request({ url: '/settings/buildings', method: 'post', data })
}
export function updateBuilding(id, data) {
  return request({ url: `/settings/buildings/${id}`, method: 'put', data })
}
export function deleteBuilding(id) {
  return request({ url: `/settings/buildings/${id}`, method: 'delete' })
}

export function getDepartmentList() {
  return request({ url: '/settings/departments', method: 'get' })
}
export function createDepartment(data) {
  return request({ url: '/settings/departments', method: 'post', data })
}
export function updateDepartment(id, data) {
  return request({ url: `/settings/departments/${id}`, method: 'put', data })
}
export function deleteDepartment(id) {
  return request({ url: `/settings/departments/${id}`, method: 'delete' })
}

export function getVisitorTypeList() {
  return request({ url: '/settings/visitor-types', method: 'get' })
}
export function createVisitorType(data) {
  return request({ url: '/settings/visitor-types', method: 'post', data })
}
export function updateVisitorType(id, data) {
  return request({ url: `/settings/visitor-types/${id}`, method: 'put', data })
}
export function deleteVisitorType(id) {
  return request({ url: `/settings/visitor-types/${id}`, method: 'delete' })
}

export function getTimeSlotList() {
  return request({ url: '/settings/time-slots', method: 'get' })
}
export function createTimeSlot(data) {
  return request({ url: '/settings/time-slots', method: 'post', data })
}
export function updateTimeSlot(id, data) {
  return request({ url: `/settings/time-slots/${id}`, method: 'put', data })
}
export function deleteTimeSlot(id) {
  return request({ url: `/settings/time-slots/${id}`, method: 'delete' })
}

export function getVerificationRules() {
  return request({ url: '/settings/verification-rules', method: 'get' })
}
export function updateVerificationRules(data) {
  return request({ url: '/settings/verification-rules', method: 'put', data })
}

export function getNotificationTemplates() {
  return request({ url: '/settings/notification-templates', method: 'get' })
}
export function updateNotificationTemplate(id, data) {
  return request({ url: `/settings/notification-templates/${id}`, method: 'put', data })
}
