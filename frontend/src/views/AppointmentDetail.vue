<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <el-button @click="goBack" style="margin-right: 12px">
          <el-icon><ArrowLeft /></el-icon>返回
        </el-button>
        <span class="page-title">访客详情</span>
      </div>
      <div>
        <el-button type="primary" v-if="detail?.status === 'pending'">确认预约</el-button>
        <el-button type="danger" v-if="detail?.status === 'pending' || detail?.status === 'confirmed'">取消预约</el-button>
      </div>
    </div>

    <el-row :gutter="20">
      <el-col :span="12">
        <div class="card-container" style="margin-bottom: 20px">
          <div class="section-title">访客信息</div>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="访客姓名">{{ detail?.visitorName }}</el-descriptions-item>
            <el-descriptions-item label="联系电话">{{ detail?.visitorPhone }}</el-descriptions-item>
            <el-descriptions-item label="身份证号">{{ detail?.visitorIdCard }}</el-descriptions-item>
            <el-descriptions-item label="访客类型">
              <el-tag>{{ detail?.visitorTypeLabel }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="所属公司">{{ detail?.company || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="card-container">
          <div class="section-title">预约信息</div>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="预约ID">#{{ detail?.id }}</el-descriptions-item>
            <el-descriptions-item label="接待人">{{ detail?.hostName }}</el-descriptions-item>
            <el-descriptions-item label="受访部门">{{ detail?.department }}</el-descriptions-item>
            <el-descriptions-item label="预约时间">{{ detail?.appointmentTime }}</el-descriptions-item>
            <el-descriptions-item label="实际到访时间">{{ detail?.actualArriveTime || '-' }}</el-descriptions-item>
            <el-descriptions-item label="实际离场时间">{{ detail?.actualLeaveTime || '-' }}</el-descriptions-item>
            <el-descriptions-item label="来访事由">{{ detail?.purpose }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="getStatusTag(detail?.status)">{{ getStatusLabel(detail?.status) }}</el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>

      <el-col :span="12">
        <div class="card-container" style="margin-bottom: 20px">
          <div class="section-title">异常记录</div>
          <el-timeline>
            <el-timeline-item
              v-for="(item, index) in exceptionRecords"
              :key="index"
              :timestamp="item.time"
              :type="item.type"
              :hollow="true"
            >
              <div class="timeline-content">
                <div class="timeline-title">{{ item.title }}</div>
                <div class="timeline-desc">{{ item.description }}</div>
                <div v-if="item.handler" class="timeline-handler">处理人: {{ item.handler }}</div>
              </div>
            </el-timeline-item>
            <el-timeline-item v-if="exceptionRecords.length === 0" type="success" :hollow="true">
              暂无异常记录
            </el-timeline-item>
          </el-timeline>
        </div>

        <div class="card-container">
          <div class="section-title">历史到访记录</div>
          <el-table :data="historyRecords" stripe style="width: 100%">
            <el-table-column prop="date" label="到访日期" width="120" />
            <el-table-column prop="purpose" label="事由" />
            <el-table-column prop="host" label="接待人" width="100" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag size="small" :type="getStatusTag(row.status)">{{ getStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const detail = ref({
  id: route.params.id,
  visitorName: '张三',
  visitorPhone: '138****1234',
  visitorIdCard: '110***********1234',
  visitorType: 'business',
  visitorTypeLabel: '商务拜访',
  company: 'ABC科技有限公司',
  hostName: '李工',
  department: '技术部',
  appointmentTime: '2024-01-15 10:00:00',
  actualArriveTime: '2024-01-15 09:55:00',
  actualLeaveTime: '-',
  purpose: '项目合作洽谈，讨论Q1合作方案',
  status: 'visited'
})

const exceptionRecords = ref([
  { time: '2024-01-15 09:55:00', type: 'success', title: '核验通过', description: '前台核验通过，信息一致', handler: '前台小王' }
])

const historyRecords = ref([
  { date: '2023-12-10', purpose: '技术方案讨论', host: '李工', status: 'left' },
  { date: '2023-11-20', purpose: '项目进度沟通', host: '王经理', status: 'left' },
  { date: '2023-10-08', purpose: '首次合作洽谈', host: '赵总', status: 'left' }
])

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

const goBack = () => {
  router.back()
}

onMounted(() => {
  console.log('加载访客详情', route.params.id)
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}
.timeline-content {
  font-size: 14px;
}
.timeline-title {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}
.timeline-desc {
  color: #606266;
  margin-bottom: 4px;
}
.timeline-handler {
  color: #909399;
  font-size: 12px;
}
</style>
