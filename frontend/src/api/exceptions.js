import request from '@/utils/request'

export function getExceptionList(params) {
  return request({
    url: '/exceptions',
    method: 'get',
    params
  })
}

export function handleException(id, data) {
  return request({
    url: `/exceptions/${id}/handle`,
    method: 'post',
    data
  })
}
