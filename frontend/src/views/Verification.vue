<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">前台核验</h2>
      <div>
        <el-input
          v-model="searchKeyword"
          placeholder="输入访客姓名/手机号/预约号搜索"
          style="width: 300px"
          clearable
          :prefix-icon="Search"
        />
      </div>
    </div>

    <div class="filter-bar">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="核验状态">
          <el-radio-group v-model="filterForm.status">
            <el-radio-button label="all">全部</el-radio-button>
            <el-radio-button label="pending">待核验</el-radio-button>
            <el-radio-button label="verified">已核验</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="预约日期">
          <el-date-picker
            v-model="filterForm.date"
            type="date"
            placeholder="选择日期"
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
        <el-table-column prop="id" label="预约号" width="90" />
        <el-table-column prop="visitorName" label="访客姓名" width="100" />
        <el-table-column prop="visitorPhone" label="手机号" width="130" />
        <el-table-column prop="visitorType" label="访客类型" width="110">
          <template #default="{ row }">
            <el-tag size="small">{{ row.visitorType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="hostName" label="接待人" width="100" />
        <el-table-column prop="department" label="部门" width="100" />
        <el-table-column prop="appointmentTime" label="预约时间" width="160" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'pending' ? 'warning' : 'success'" size="small">
              {{ row.status === 'pending' ? '待核验' : '已核验' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="success" link v-if="row.status === 'pending'" @click="openVerifyDialog(row, true)">
              核验通过
            </el-button>
            <el-button type="danger" link v-if="row.status === 'pending'" @click="openVerifyDialog(row, false)">
              核验不通过
            </el-button>
            <el-button type="primary" link v-if="row.status === 'pending'" @click="openRescheduleDialog(row)">
              改期
            </el-button>
            <el-button type="primary" link @click="viewDetail(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="verifyDialogVisible" :title="verifyPass ? '核验通过' : '核验不通过'" width="500px">
      <el-form :model="verifyForm" label-width="100px">
        <el-form-item label="访客姓名">
          <span>{{ currentRow?.visitorName }}</span>
        </el-form-item>
        <el-form-item label="预约时间">
          <span>{{ currentRow?.appointmentTime }}</span>
        </el-form-item>
        <el-form-item v-if="!verifyPass" label="异常说明" required>
          <el-input
            v-model="verifyForm.exceptionReason"
            type="textarea"
            :rows="4"
            placeholder="请输入异常原因说明"
          />
        </el-form-item>
        <el-form-item v-if="!verifyPass" label="异常等级">
          <el-select v-model="verifyForm.exceptionLevel" placeholder="请选择异常等级">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="verifyDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitVerify">确认</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="rescheduleDialogVisible" title="改期" width="500px">
      <el-form :model="rescheduleForm" label-width="100px">
        <el-form-item label="访客姓名">
          <span>{{ currentRow?.visitorName }}</span>
        </el-form-item>
        <el-form-item label="原预约时间">
          <span>{{ currentRow?.appointmentTime }}</span>
        </el-form-item>
        <el-form-item label="新预约时间" required>
          <el-date-picker
            v-model="rescheduleForm.newTime"
            type="datetime"
            placeholder="选择新的预约时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="改期原因">
          <el-input v-model="rescheduleForm.reason" type="textarea" :rows="3" placeholder="请输入改期原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rescheduleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReschedule">确认改期</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'

const router = useRouter()

const searchKeyword = ref('')

const filterForm = reactive({
  status: 'pending',
  date: ''
})

const tableData = ref([
  { id: 1001, visitorName: '张三', visitorPhone: '138****1234', visitorType: '商务拜访', hostName: '李工', department: '技术部', appointmentTime: '2024-01-15 10:00:00', status: 'pending' },
  { id: 1002, visitorName: '李四', visitorPhone: '139****5678', visitorType: '面试', hostName: '王经理', department: '人事部', appointmentTime: '2024-01-15 10:30:00', status: 'pending' },
  { id: 1003, visitorName: '王五', visitorPhone: '137****9012', visitorType: '商务拜访', hostName: '赵总', department: '市场部', appointmentTime: '2024-01-15 11:00:00', status: 'verified' },
  { id: 1004, visitorName: '赵六', visitorPhone: '136****3456', visitorType: '快递', hostName: '孙助理', department: '行政部', appointmentTime: '2024-01-15 14:00:00', status: 'pending' },
  { id: 1005, visitorName: '钱七', visitorPhone: '135****7890', visitorType: '其他', hostName: '周主管', department: '财务部', appointmentTime: '2024-01-15 15:00:00', status: 'verified' }
])

const verifyDialogVisible = ref(false)
const rescheduleDialogVisible = ref(false)
const verifyPass = ref(true)
const currentRow = ref(null)

const verifyForm = reactive({
  exceptionReason: '',
  exceptionLevel: ''
})

const rescheduleForm = reactive({
  newTime: '',
  reason: ''
})

const loadData = () => {
  console.log('加载数据', filterForm, searchKeyword.value)
}

const resetFilter = () => {
  filterForm.status = 'pending'
  filterForm.date = ''
  searchKeyword.value = ''
  loadData()
}

const openVerifyDialog = (row, pass) => {
  currentRow.value = row
  verifyPass.value = pass
  verifyForm.exceptionReason = ''
  verifyForm.exceptionLevel = ''
  verifyDialogVisible.value = true
}

const submitVerify = () => {
  if (!verifyPass.value && !verifyForm.exceptionReason) {
    ElMessage.warning('请输入异常说明')
    return
  }
  if (!verifyPass.value && !verifyForm.exceptionLevel) {
    ElMessage.warning('请选择异常等级')
    return
  }
  ElMessage.success(verifyPass.value ? '核验通过' : '已标记异常')
  verifyDialogVisible.value = false
  loadData()
}

const openRescheduleDialog = (row) => {
  currentRow.value = row
  rescheduleForm.newTime = ''
  rescheduleForm.reason = ''
  rescheduleDialogVisible.value = true
}

const submitReschedule = () => {
  if (!rescheduleForm.newTime) {
    ElMessage.warning('请选择新的预约时间')
    return
  }
  ElMessage.success('改期成功')
  rescheduleDialogVisible.value = false
  loadData()
}

const viewDetail = (row) => {
  router.push(`/appointments/${row.id}`)
}
</script>

<style scoped>
</style>
