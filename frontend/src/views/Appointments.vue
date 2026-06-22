<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">预约列表</h2>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>新建预约
      </el-button>
    </div>

    <div class="filter-bar">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="访客姓名">
          <el-input v-model="filterForm.visitorName" placeholder="请输入" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item label="部门">
          <el-select v-model="filterForm.department" placeholder="全部" clearable style="width: 140px">
            <el-option label="技术部" value="tech" />
            <el-option label="市场部" value="marketing" />
            <el-option label="人事部" value="hr" />
            <el-option label="财务部" value="finance" />
            <el-option label="行政部" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item label="访客类型">
          <el-select v-model="filterForm.visitorType" placeholder="全部" clearable style="width: 140px">
            <el-option label="商务拜访" value="business" />
            <el-option label="面试" value="interview" />
            <el-option label="快递" value="delivery" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="预约日期">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="card-container">
      <el-table :data="tableData" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="visitorName" label="访客姓名" width="100" />
        <el-table-column prop="visitorPhone" label="联系电话" width="130" />
        <el-table-column prop="visitorType" label="访客类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getVisitorTypeTag(row.visitorType)">{{ getVisitorTypeLabel(row.visitorType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="hostName" label="接待人" width="100" />
        <el-table-column prop="department" label="受访部门" width="110" />
        <el-table-column prop="appointmentTime" label="预约时间" width="160" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusTag(row.status)">{{ getStatusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="goDetail(row.id)">查看详情</el-button>
            <el-button type="primary" link v-if="row.status === 'pending'">确认</el-button>
            <el-button type="danger" link v-if="row.status === 'pending' || row.status === 'confirmed'">取消</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadData"
          @current-change="loadData"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" title="新建预约" width="600px">
      <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-width="100px">
        <el-form-item label="访客姓名" prop="visitorName">
          <el-input v-model="createForm.visitorName" placeholder="请输入访客姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="visitorPhone">
          <el-input v-model="createForm.visitorPhone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="身份证号" prop="visitorIdCard">
          <el-input v-model="createForm.visitorIdCard" placeholder="请输入身份证号" />
        </el-form-item>
        <el-form-item label="访客类型" prop="visitorType">
          <el-select v-model="createForm.visitorType" placeholder="请选择访客类型" style="width: 100%">
            <el-option label="商务拜访" value="business" />
            <el-option label="面试" value="interview" />
            <el-option label="快递" value="delivery" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="接待人" prop="hostName">
          <el-input v-model="createForm.hostName" placeholder="请输入接待人姓名" />
        </el-form-item>
        <el-form-item label="受访部门" prop="department">
          <el-select v-model="createForm.department" placeholder="请选择部门" style="width: 100%">
            <el-option label="技术部" value="tech" />
            <el-option label="市场部" value="marketing" />
            <el-option label="人事部" value="hr" />
            <el-option label="财务部" value="finance" />
            <el-option label="行政部" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item label="预约时间" prop="appointmentTime">
          <el-date-picker
            v-model="createForm.appointmentTime"
            type="datetime"
            placeholder="选择预约时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="来访事由">
          <el-input v-model="createForm.purpose" type="textarea" :rows="3" placeholder="请输入来访事由" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">确定</el-button>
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
  visitorName: '',
  department: '',
  visitorType: '',
  status: '',
  dateRange: []
})

const statusOptions = [
  { label: '待确认', value: 'pending' },
  { label: '已确认', value: 'confirmed' },
  { label: '待到访', value: 'to_visit' },
  { label: '已到访', value: 'visited' },
  { label: '已离场', value: 'left' },
  { label: '异常待处理', value: 'exception' },
  { label: '已取消', value: 'cancelled' }
]

const getStatusLabel = (status) => {
  const map = {
    pending: '待确认',
    confirmed: '已确认',
    to_visit: '待到访',
    visited: '已到访',
    left: '已离场',
    exception: '异常待处理',
    cancelled: '已取消'
  }
  return map[status] || status
}

const getStatusTag = (status) => {
  const map = {
    pending: 'warning',
    confirmed: 'primary',
    to_visit: 'info',
    visited: 'success',
    left: '',
    exception: 'danger',
    cancelled: 'info'
  }
  return map[status] || ''
}

const getVisitorTypeLabel = (type) => {
  const map = {
    business: '商务拜访',
    interview: '面试',
    delivery: '快递',
    other: '其他'
  }
  return map[type] || type
}

const getVisitorTypeTag = (type) => {
  const map = {
    business: 'primary',
    interview: 'success',
    delivery: 'warning',
    other: 'info'
  }
  return map[type] || ''
}

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 35
})

const tableData = ref([
  { id: 1, visitorName: '张三', visitorPhone: '138****1234', visitorType: 'business', visitorIdCard: '110***********1234', hostName: '李工', department: '技术部', appointmentTime: '2024-01-15 10:00:00', status: 'to_visit', purpose: '项目合作洽谈' },
  { id: 2, visitorName: '李四', visitorPhone: '139****5678', visitorType: 'interview', visitorIdCard: '110***********5678', hostName: '王经理', department: '人事部', appointmentTime: '2024-01-15 10:30:00', status: 'confirmed', purpose: '前端开发岗位面试' },
  { id: 3, visitorName: '王五', visitorPhone: '137****9012', visitorType: 'business', visitorIdCard: '110***********9012', hostName: '赵总', department: '市场部', appointmentTime: '2024-01-15 11:00:00', status: 'visited', purpose: '商务合同签订' },
  { id: 4, visitorName: '赵六', visitorPhone: '136****3456', visitorType: 'delivery', visitorIdCard: '110***********3456', hostName: '孙助理', department: '行政部', appointmentTime: '2024-01-15 14:00:00', status: 'left', purpose: '快递送达' },
  { id: 5, visitorName: '钱七', visitorPhone: '135****7890', visitorType: 'other', visitorIdCard: '110***********7890', hostName: '周主管', department: '财务部', appointmentTime: '2024-01-15 15:00:00', status: 'exception', purpose: '财务对账' },
  { id: 6, visitorName: '孙八', visitorPhone: '134****1122', visitorType: 'business', visitorIdCard: '110***********1122', hostName: '李工', department: '技术部', appointmentTime: '2024-01-16 09:00:00', status: 'pending', purpose: '技术方案讨论' },
  { id: 7, visitorName: '周九', visitorPhone: '133****3344', visitorType: 'interview', visitorIdCard: '110***********3344', hostName: '王经理', department: '人事部', appointmentTime: '2024-01-16 10:00:00', status: 'cancelled', purpose: '产品经理岗位面试' }
])

const loadData = () => {
  console.log('加载数据', filterForm, pagination)
}

const resetFilter = () => {
  filterForm.visitorName = ''
  filterForm.department = ''
  filterForm.visitorType = ''
  filterForm.status = ''
  filterForm.dateRange = []
  loadData()
}

const goDetail = (id) => {
  router.push(`/appointments/${id}`)
}

const dialogVisible = ref(false)
const createFormRef = ref(null)
const createForm = reactive({
  visitorName: '',
  visitorPhone: '',
  visitorIdCard: '',
  visitorType: '',
  hostName: '',
  department: '',
  appointmentTime: '',
  purpose: ''
})

const createRules = {
  visitorName: [{ required: true, message: '请输入访客姓名', trigger: 'blur' }],
  visitorPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  visitorType: [{ required: true, message: '请选择访客类型', trigger: 'change' }],
  hostName: [{ required: true, message: '请输入接待人', trigger: 'blur' }],
  department: [{ required: true, message: '请选择部门', trigger: 'change' }],
  appointmentTime: [{ required: true, message: '请选择预约时间', trigger: 'change' }]
}

const openCreateDialog = () => {
  dialogVisible.value = true
}

const submitCreate = async () => {
  if (!createFormRef.value) return
  await createFormRef.value.validate((valid) => {
    if (valid) {
      ElMessage.success('创建成功')
      dialogVisible.value = false
      createFormRef.value.resetFields()
      loadData()
    }
  })
}
</script>

<style scoped>
.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
