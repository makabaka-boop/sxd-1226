<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">异常处理</h2>
    </div>

    <div class="filter-bar">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="处理状态">
          <el-radio-group v-model="filterForm.status">
            <el-radio-button label="all">全部</el-radio-button>
            <el-radio-button label="pending">待处理</el-radio-button>
            <el-radio-button label="handled">已处理</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="异常等级">
          <el-select v-model="filterForm.level" placeholder="全部" clearable style="width: 140px">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
          </el-select>
        </el-form-item>
        <el-form-item label="异常类型">
          <el-select v-model="filterForm.type" placeholder="全部" clearable style="width: 160px">
            <el-option label="未按时到访" value="late" />
            <el-option label="信息不符" value="mismatch" />
            <el-option label="证件问题" value="id_issue" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="card-container">
      <el-table :data="tableData" stripe style="width: 100%">
        <el-table-column prop="id" label="异常ID" width="90" />
        <el-table-column prop="appointmentId" label="预约号" width="90" />
        <el-table-column prop="visitorName" label="访客姓名" width="100" />
        <el-table-column prop="type" label="异常类型" width="120">
          <template #default="{ row }">
            <el-tag size="small">{{ getTypeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="level" label="异常等级" width="100">
          <template #default="{ row }">
            <el-tag :type="getLevelTag(row.level)" size="small">{{ getLevelLabel(row.level) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="异常说明" min-width="200" show-overflow-tooltip />
        <el-table-column prop="reportTime" label="上报时间" width="170" />
        <el-table-column prop="status" label="处理状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'pending' ? 'danger' : 'success'" size="small">
              {{ row.status === 'pending' ? '待处理' : '已处理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="handler" label="处理人" width="100" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="viewAppointment(row.appointmentId)">查看预约</el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="success"
              link
              @click="openHandleDialog(row)"
            >处理</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
        />
      </div>
    </div>

    <el-dialog v-model="handleDialogVisible" title="处理异常" width="500px">
      <el-form :model="handleForm" label-width="100px">
        <el-form-item label="异常ID">
          <span>#{{ currentRow?.id }}</span>
        </el-form-item>
        <el-form-item label="异常说明">
          <span>{{ currentRow?.description }}</span>
        </el-form-item>
        <el-form-item label="处理结果" required>
          <el-radio-group v-model="handleForm.result">
            <el-radio label="resolved">已解决</el-radio>
            <el-radio label="ignored">忽略</el-radio>
            <el-radio label="escalated">升级处理</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理说明" required>
          <el-input v-model="handleForm.remark" type="textarea" :rows="4" placeholder="请输入处理说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitHandle">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()

const filterForm = reactive({
  status: 'pending',
  level: '',
  type: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 8
})

const tableData = ref([
  { id: 2001, appointmentId: 1005, visitorName: '钱七', type: 'late', level: 'high', description: '预约时间15:00，现已16:30访客仍未到达，联系电话无人接听', reportTime: '2024-01-15 16:30:00', status: 'pending', handler: '' },
  { id: 2002, appointmentId: 1008, visitorName: '吴十', type: 'mismatch', level: 'medium', description: '访客身份证信息与预约信息不符，姓名拼写存在差异', reportTime: '2024-01-15 14:20:00', status: 'handled', handler: '前台小王' },
  { id: 2003, appointmentId: 1010, visitorName: '郑十一', type: 'id_issue', level: 'high', description: '访客身份证已过期，无法正常核验身份', reportTime: '2024-01-15 13:00:00', status: 'pending', handler: '' },
  { id: 2004, appointmentId: 1012, visitorName: '王十二', type: 'other', level: 'low', description: '访客表示忘记预约，需重新确认来访目的', reportTime: '2024-01-15 11:45:00', status: 'handled', handler: '前台小李' }
])

const handleDialogVisible = ref(false)
const currentRow = ref(null)
const handleForm = reactive({
  result: 'resolved',
  remark: ''
})

const getTypeLabel = (type) => {
  const map = { late: '未按时到访', mismatch: '信息不符', id_issue: '证件问题', other: '其他' }
  return map[type] || type
}

const getLevelLabel = (level) => {
  const map = { low: '低', medium: '中', high: '高' }
  return map[level] || level
}

const getLevelTag = (level) => {
  const map = { low: 'success', medium: 'warning', high: 'danger' }
  return map[level] || ''
}

const loadData = () => {
  console.log('加载数据', filterForm)
}

const resetFilter = () => {
  filterForm.status = 'pending'
  filterForm.level = ''
  filterForm.type = ''
  loadData()
}

const viewAppointment = (id) => {
  router.push(`/appointments/${id}`)
}

const openHandleDialog = (row) => {
  currentRow.value = row
  handleForm.result = 'resolved'
  handleForm.remark = ''
  handleDialogVisible.value = true
}

const submitHandle = () => {
  if (!handleForm.remark) {
    ElMessage.warning('请输入处理说明')
    return
  }
  ElMessage.success('处理成功')
  handleDialogVisible.value = false
  loadData()
}
</script>

<style scoped>
.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
