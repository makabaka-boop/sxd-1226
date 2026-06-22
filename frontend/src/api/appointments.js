import request from '@/utils/request'

export function getAppointmentList(params) {
  return request({
    url: '/appointments',
    method: 'get',
    params
  })
}

export function getAppointmentDetail(id) {
  return request({
    url: `/appointments/${id}`,
    method: 'get'
  })
}

export function createAppointment(data) {
  return request({
    url: '/appointments',
    method: 'post',
    data
  })
}

export function updateAppointment(id, data) {
  return request({
    url: `/appointments/${id}`,
    method: 'put',
    data
  })
}

export function deleteAppointment(id) {
  return request({
    url: `/appointments/${id}`,
    method: 'delete'
  })
}

export function getVisitorHistory(visitorId) {
  return request({
    url: `/visitors/${visitorId}/history`,
    method: 'get'
  })
}
