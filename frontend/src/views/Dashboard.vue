<template>
  <div class="page-container">
    <div class="filter-bar">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="部门">
          <el-select v-model="filterForm.department" placeholder="全部" clearable style="width: 160px">
            <el-option v-for="d in departments" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="访客类型">
          <el-select v-model="filterForm.visitorType" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="t in visitorTypes" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="s in statusList" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="异常等级">
          <el-select v-model="filterForm.exceptionLevel" placeholder="全部" clearable style="width: 140px">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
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

    <el-row :gutter="20" class="stat-row">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-label">今日到访</div>
          <div class="stat-value" style="color: #409EFF">{{ stats.todayVisits }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-label">待核验</div>
          <div class="stat-value" style="color: #E6A23C">{{ stats.pendingVerification }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-label">异常待处理</div>
          <div class="stat-value" style="color: #F56C6C">{{ stats.exceptions }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-label">本月累计</div>
          <div class="stat-value" style="color: #67C23A">{{ stats.monthlyTotal }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="14">
        <div class="card-container">
          <div class="chart-title">到访趋势（最近7天）</div>
          <v-chart class="chart" :option="trendOption" autoresize />
        </div>
      </el-col>
      <el-col :span="10">
        <div class="card-container">
          <div class="chart-title">异常原因统计</div>
          <v-chart class="chart" :option="exceptionOption" autoresize />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="14">
        <div class="card-container">
          <div class="chart-title">部门接待负载</div>
          <v-chart class="chart" :option="deptLoadOption" autoresize />
        </div>
      </el-col>
      <el-col :span="10">
        <div class="card-container">
          <div class="chart-title">待核验清单</div>
          <el-table :data="pendingList" stripe style="width: 100%">
            <el-table-column prop="visitorName" label="访客姓名" width="100" />
            <el-table-column prop="visitorType" label="类型" width="80" />
            <el-table-column prop="department" label="受访部门" width="100" />
            <el-table-column prop="appointmentTime" label="预约时间" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button type="primary" link @click="goDetail(row.id)">查看</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart, BarChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent
} from 'echarts/components'
import dayjs from 'dayjs'

use([CanvasRenderer, LineChart, PieChart, BarChart, TitleComponent, TooltipComponent, LegendComponent, GridComponent])

const router = useRouter()

const filterForm = reactive({
  department: '',
  visitorType: '',
  status: '',
  exceptionLevel: '',
  dateRange: [dayjs().subtract(7, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')]
})

const departments = [
  { label: '技术部', value: 'tech' },
  { label: '市场部', value: 'marketing' },
  { label: '人事部', value: 'hr' },
  { label: '财务部', value: 'finance' },
  { label: '行政部', value: 'admin' }
]

const visitorTypes = [
  { label: '商务拜访', value: 'business' },
  { label: '面试', value: 'interview' },
  { label: '快递', value: 'delivery' },
  { label: '其他', value: 'other' }
]

const statusList = [
  { label: '待确认', value: 'pending' },
  { label: '已确认', value: 'confirmed' },
  { label: '待到访', value: 'to_visit' },
  { label: '已到访', value: 'visited' },
  { label: '已离场', value: 'left' },
  { label: '异常待处理', value: 'exception' },
  { label: '已取消', value: 'cancelled' }
]

const stats = reactive({
  todayVisits: 28,
  pendingVerification: 15,
  exceptions: 3,
  monthlyTotal: 456
})

const pendingList = ref([
  { id: 1, visitorName: '张三', visitorType: '商务', department: '技术部', appointmentTime: '2024-01-15 10:00' },
  { id: 2, visitorName: '李四', visitorType: '面试', department: '人事部', appointmentTime: '2024-01-15 10:30' },
  { id: 3, visitorName: '王五', visitorType: '商务', department: '市场部', appointmentTime: '2024-01-15 11:00' },
  { id: 4, visitorName: '赵六', visitorType: '快递', department: '行政部', appointmentTime: '2024-01-15 14:00' },
  { id: 5, visitorName: '钱七', visitorType: '其他', department: '财务部', appointmentTime: '2024-01-15 15:00' }
])

const trendOption = ref({
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: ['1/9', '1/10', '1/11', '1/12', '1/13', '1/14', '1/15']
  },
  yAxis: { type: 'value' },
  series: [
    {
      name: '到访人数',
      type: 'line',
      smooth: true,
      data: [20, 25, 30, 22, 28, 35, 28],
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
          ]
        }
      },
      lineStyle: { color: '#409EFF', width: 3 },
      itemStyle: { color: '#409EFF' }
    }
  ]
})

const exceptionOption = ref({
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  series: [
    {
      name: '异常原因',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      label: { show: true, formatter: '{b}: {c}' },
      data: [
        { value: 5, name: '未按时到访', itemStyle: { color: '#F56C6C' } },
        { value: 3, name: '信息不符', itemStyle: { color: '#E6A23C' } },
        { value: 2, name: '证件问题', itemStyle: { color: '#67C23A' } },
        { value: 1, name: '其他', itemStyle: { color: '#909399' } }
      ]
    }
  ]
})

const deptLoadOption = ref({
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: ['技术部', '市场部', '人事部', '财务部', '行政部']
  },
  yAxis: { type: 'value' },
  series: [
    {
      name: '接待人数',
      type: 'bar',
      data: [120, 95, 80, 65, 96],
      barWidth: '50%',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#83bff6' },
            { offset: 1, color: '#409EFF' }
          ]
        },
        borderRadius: [4, 4, 0, 0]
      }
    }
  ]
})

const loadData = () => {
  console.log('加载数据', filterForm)
}

const resetFilter = () => {
  filterForm.department = ''
  filterForm.visitorType = ''
  filterForm.status = ''
  filterForm.exceptionLevel = ''
  filterForm.dateRange = [dayjs().subtract(7, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')]
  loadData()
}

const goDetail = (id) => {
  router.push(`/appointments/${id}`)
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.stat-row {
  margin-bottom: 0;
}
.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}
.chart {
  height: 300px;
  width: 100%;
}
</style>
