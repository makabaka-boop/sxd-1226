import request from '@/utils/request'

export function getVerificationList(params) {
  return request({
    url: '/verifications',
    method: 'get',
    params
  })
}

export function verifyAppointment(id, data) {
  return request({
    url: `/verifications/${id}`,
    method: 'post',
    data
  })
}

export function rescheduleAppointment(id, data) {
  return request({
    url: `/verifications/${id}/reschedule`,
    method: 'post',
    data
  })
}
