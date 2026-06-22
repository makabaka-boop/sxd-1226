import request from '@/utils/request'

export function getDashboardStats() {
  return request({
    url: '/dashboard/stats',
    method: 'get'
  })
}

export function getVisitTrend(params) {
  return request({
    url: '/dashboard/visit-trend',
    method: 'get',
    params
  })
}

export function getPendingVerificationList(params) {
  return request({
    url: '/dashboard/pending-verification',
    method: 'get',
    params
  })
}

export function getExceptionStats(params) {
  return request({
    url: '/dashboard/exception-stats',
    method: 'get',
    params
  })
}

export function getDeptLoadStats(params) {
  return request({
    url: '/dashboard/dept-load',
    method: 'get',
    params
  })
}
