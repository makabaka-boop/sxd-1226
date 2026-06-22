<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">管理端设置</h2>
    </div>

    <div class="card-container">
      <el-tabs v-model="activeTab" type="border-card">
        <el-tab-pane label="楼宇管理" name="building">
          <div class="tab-toolbar">
            <el-button type="primary" @click="openBuildingDialog()">
              <el-icon><Plus /></el-icon>新增楼宇
            </el-button>
          </div>
          <el-table :data="buildingList" stripe style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="name" label="楼宇名称" />
            <el-table-column prop="address" label="地址" />
            <el-table-column prop="floors" label="楼层数" width="100" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status ? 'success' : 'danger'" size="small">
                  {{ row.status ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180">
              <template #default="{ row }">
                <el-button type="primary" link @click="openBuildingDialog(row)">编辑</el-button>
                <el-button type="danger" link @click="deleteBuilding(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="部门管理" name="department">
          <div class="tab-toolbar">
            <el-button type="primary" @click="openDeptDialog()">
              <el-icon><Plus /></el-icon>新增部门
            </el-button>
          </div>
          <el-table :data="deptList" stripe style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="name" label="部门名称" />
            <el-table-column prop="code" label="部门编码" width="150" />
            <el-table-column prop="manager" label="负责人" width="120" />
            <el-table-column prop="phone" label="联系电话" width="150" />
            <el-table-column label="操作" width="180">
              <template #default="{ row }">
                <el-button type="primary" link @click="openDeptDialog(row)">编辑</el-button>
                <el-button type="danger" link @click="deleteDept(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="访客类型" name="visitorType">
          <div class="tab-toolbar">
            <el-button type="primary" @click="openVisitorTypeDialog()">
              <el-icon><Plus /></el-icon>新增类型
            </el-button>
          </div>
          <el-table :data="visitorTypeList" stripe style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="name" label="类型名称" />
            <el-table-column prop="code" label="类型编码" width="150" />
            <el-table-column prop="needIdCard" label="需身份证" width="120">
              <template #default="{ row }">
                <el-tag :type="row.needIdCard ? 'warning' : 'info'" size="small">
                  {{ row.needIdCard ? '是' : '否' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" />
            <el-table-column label="操作" width="180">
              <template #default="{ row }">
                <el-button type="primary" link @click="openVisitorTypeDialog(row)">编辑</el-button>
                <el-button type="danger" link @click="deleteVisitorType(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="可预约时段" name="timeSlot">
          <div class="tab-toolbar">
            <el-button type="primary" @click="openTimeSlotDialog()">
              <el-icon><Plus /></el-icon>新增时段
            </el-button>
          </div>
          <el-table :data="timeSlotList" stripe style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="name" label="时段名称" />
            <el-table-column prop="startTime" label="开始时间" width="150" />
            <el-table-column prop="endTime" label="结束时间" width="150" />
            <el-table-column prop="maxCount" label="最大预约数" width="130" />
            <el-table-column prop="weekdays" label="适用星期" />
            <el-table-column label="操作" width="180">
              <template #default="{ row }">
                <el-button type="primary" link @click="openTimeSlotDialog(row)">编辑</el-button>
                <el-button type="danger" link @click="deleteTimeSlot(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="核验规则" name="verificationRule">
          <el-form :model="verifyRules" label-width="180px" style="max-width: 700px">
            <el-form-item label="核验迟到阈值(分钟)">
              <el-input-number v-model="verifyRules.lateThreshold" :min="0" :max="120" />
            </el-form-item>
            <el-form-item label="核验早到阈值(分钟)">
              <el-input-number v-model="verifyRules.earlyThreshold" :min="0" :max="120" />
            </el-form-item>
            <el-form-item label="是否需要身份证核验">
              <el-switch v-model="verifyRules.requireIdCard" />
            </el-form-item>
            <el-form-item label="是否需要人脸核验">
              <el-switch v-model="verifyRules.requireFace" />
            </el-form-item>
            <el-form-item label="自动标记异常">
              <el-switch v-model="verifyRules.autoMarkException" />
            </el-form-item>
            <el-form-item label="异常通知方式">
              <el-checkbox-group v-model="verifyRules.notificationMethods">
                <el-checkbox label="sms">短信</el-checkbox>
                <el-checkbox label="email">邮件</el-checkbox>
                <el-checkbox label="app">APP推送</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveVerifyRules">保存规则</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="通知模板" name="notificationTemplate">
          <el-table :data="templateList" stripe style="width: 100%">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="name" label="模板名称" width="180" />
            <el-table-column prop="type" label="类型" width="120">
              <template #default="{ row }">
                <el-tag size="small">{{ getTemplateTypeLabel(row.type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="subject" label="标题" />
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button type="primary" link @click="openTemplateDialog(row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="buildingDialogVisible" :title="editingBuilding ? '编辑楼宇' : '新增楼宇'" width="500px">
      <el-form :model="buildingForm" label-width="100px">
        <el-form-item label="楼宇名称">
          <el-input v-model="buildingForm.name" placeholder="请输入楼宇名称" />
        </el-form-item>
        <el-form-item label="地址">
          <el-input v-model="buildingForm.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item label="楼层数">
          <el-input-number v-model="buildingForm.floors" :min="1" :max="100" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="buildingForm.status" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="buildingDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveBuilding">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deptDialogVisible" :title="editingDept ? '编辑部门' : '新增部门'" width="500px">
      <el-form :model="deptForm" label-width="100px">
        <el-form-item label="部门名称">
          <el-input v-model="deptForm.name" placeholder="请输入部门名称" />
        </el-form-item>
        <el-form-item label="部门编码">
          <el-input v-model="deptForm.code" placeholder="请输入部门编码" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="deptForm.manager" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="deptForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deptDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDept">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="visitorTypeDialogVisible" :title="editingVisitorType ? '编辑类型' : '新增类型'" width="500px">
      <el-form :model="visitorTypeForm" label-width="100px">
        <el-form-item label="类型名称">
          <el-input v-model="visitorTypeForm.name" placeholder="请输入类型名称" />
        </el-form-item>
        <el-form-item label="类型编码">
          <el-input v-model="visitorTypeForm.code" placeholder="请输入类型编码" />
        </el-form-item>
        <el-form-item label="需身份证">
          <el-switch v-model="visitorTypeForm.needIdCard" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="visitorTypeForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visitorTypeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveVisitorType">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="timeSlotDialogVisible" :title="editingTimeSlot ? '编辑时段' : '新增时段'" width="550px">
      <el-form :model="timeSlotForm" label-width="100px">
        <el-form-item label="时段名称">
          <el-input v-model="timeSlotForm.name" placeholder="如：上午时段" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-time-picker v-model="timeSlotForm.startTime" placeholder="选择开始时间" format="HH:mm" value-format="HH:mm" />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-time-picker v-model="timeSlotForm.endTime" placeholder="选择结束时间" format="HH:mm" value-format="HH:mm" />
        </el-form-item>
        <el-form-item label="最大预约数">
          <el-input-number v-model="timeSlotForm.maxCount" :min="1" :max="100" />
        </el-form-item>
        <el-form-item label="适用星期">
          <el-checkbox-group v-model="timeSlotForm.weekdays">
            <el-checkbox :label="1">周一</el-checkbox>
            <el-checkbox :label="2">周二</el-checkbox>
            <el-checkbox :label="3">周三</el-checkbox>
            <el-checkbox :label="4">周四</el-checkbox>
            <el-checkbox :label="5">周五</el-checkbox>
            <el-checkbox :label="6">周六</el-checkbox>
            <el-checkbox :label="7">周日</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="timeSlotDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveTimeSlot">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="templateDialogVisible" title="编辑通知模板" width="600px">
      <el-form :model="templateForm" label-width="100px">
        <el-form-item label="模板名称">
          <el-input v-model="templateForm.name" disabled />
        </el-form-item>
        <el-form-item label="标题">
          <el-input v-model="templateForm.subject" />
        </el-form-item>
        <el-form-item label="模板内容">
          <el-input v-model="templateForm.content" type="textarea" :rows="6" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="templateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveTemplate">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const activeTab = ref('building')

const buildingList = ref([
  { id: 1, name: 'A座办公楼', address: '中关村大街1号', floors: 20, status: true },
  { id: 2, name: 'B座研发楼', address: '中关村大街3号', floors: 15, status: true }
])
const buildingDialogVisible = ref(false)
const editingBuilding = ref(null)
const buildingForm = reactive({ name: '', address: '', floors: 1, status: true })
const openBuildingDialog = (row = null) => {
  editingBuilding.value = row
  if (row) {
    Object.assign(buildingForm, row)
  } else {
    Object.assign(buildingForm, { name: '', address: '', floors: 1, status: true })
  }
  buildingDialogVisible.value = true
}
const saveBuilding = () => {
  ElMessage.success('保存成功')
  buildingDialogVisible.value = false
}
const deleteBuilding = (row) => {
  ElMessageBox.confirm(`确定删除楼宇"${row.name}"？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  }).catch(() => {})
}

const deptList = ref([
  { id: 1, name: '技术部', code: 'TECH', manager: '张工', phone: '010-12345678' },
  { id: 2, name: '市场部', code: 'MARKET', manager: '李经理', phone: '010-87654321' },
  { id: 3, name: '人事部', code: 'HR', manager: '王主管', phone: '010-11112222' },
  { id: 4, name: '财务部', code: 'FINANCE', manager: '赵会计', phone: '010-33334444' },
  { id: 5, name: '行政部', code: 'ADMIN', manager: '孙助理', phone: '010-55556666' }
])
const deptDialogVisible = ref(false)
const editingDept = ref(null)
const deptForm = reactive({ name: '', code: '', manager: '', phone: '' })
const openDeptDialog = (row = null) => {
  editingDept.value = row
  if (row) {
    Object.assign(deptForm, row)
  } else {
    Object.assign(deptForm, { name: '', code: '', manager: '', phone: '' })
  }
  deptDialogVisible.value = true
}
const saveDept = () => {
  ElMessage.success('保存成功')
  deptDialogVisible.value = false
}
const deleteDept = (row) => {
  ElMessageBox.confirm(`确定删除部门"${row.name}"？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  }).catch(() => {})
}

const visitorTypeList = ref([
  { id: 1, name: '商务拜访', code: 'business', needIdCard: true, description: '商务合作、业务洽谈等' },
  { id: 2, name: '面试', code: 'interview', needIdCard: true, description: '招聘面试' },
  { id: 3, name: '快递', code: 'delivery', needIdCard: false, description: '快递、外卖等' },
  { id: 4, name: '其他', code: 'other', needIdCard: true, description: '其他来访事由' }
])
const visitorTypeDialogVisible = ref(false)
const editingVisitorType = ref(null)
const visitorTypeForm = reactive({ name: '', code: '', needIdCard: false, description: '' })
const openVisitorTypeDialog = (row = null) => {
  editingVisitorType.value = row
  if (row) {
    Object.assign(visitorTypeForm, row)
  } else {
    Object.assign(visitorTypeForm, { name: '', code: '', needIdCard: false, description: '' })
  }
  visitorTypeDialogVisible.value = true
}
const saveVisitorType = () => {
  ElMessage.success('保存成功')
  visitorTypeDialogVisible.value = false
}
const deleteVisitorType = (row) => {
  ElMessageBox.confirm(`确定删除类型"${row.name}"？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  }).catch(() => {})
}

const timeSlotList = ref([
  { id: 1, name: '上午时段', startTime: '09:00', endTime: '12:00', maxCount: 20, weekdays: [1, 2, 3, 4, 5] },
  { id: 2, name: '下午时段', startTime: '14:00', endTime: '17:30', maxCount: 20, weekdays: [1, 2, 3, 4, 5] }
])
const timeSlotDialogVisible = ref(false)
const editingTimeSlot = ref(null)
const timeSlotForm = reactive({ name: '', startTime: '', endTime: '', maxCount: 10, weekdays: [] })
const openTimeSlotDialog = (row = null) => {
  editingTimeSlot.value = row
  if (row) {
    Object.assign(timeSlotForm, row)
  } else {
    Object.assign(timeSlotForm, { name: '', startTime: '', endTime: '', maxCount: 10, weekdays: [] })
  }
  timeSlotDialogVisible.value = true
}
const saveTimeSlot = () => {
  ElMessage.success('保存成功')
  timeSlotDialogVisible.value = false
}
const deleteTimeSlot = (row) => {
  ElMessageBox.confirm(`确定删除时段"${row.name}"？`, '提示', { type: 'warning' }).then(() => {
    ElMessage.success('删除成功')
  }).catch(() => {})
}

const verifyRules = reactive({
  lateThreshold: 30,
  earlyThreshold: 30,
  requireIdCard: true,
  requireFace: false,
  autoMarkException: true,
  notificationMethods: ['sms', 'app']
})
const saveVerifyRules = () => {
  ElMessage.success('核验规则已保存')
}

const getTemplateTypeLabel = (type) => {
  const map = {
    appointment_success: '预约成功',
    appointment_cancel: '预约取消',
    verify_success: '核验通过',
    verify_fail: '核验异常',
    exception_alert: '异常告警'
  }
  return map[type] || type
}

const templateList = ref([
  { id: 1, name: '预约成功通知', type: 'appointment_success', subject: '【访客系统】预约成功', content: '尊敬的{visitorName}，您的预约已成功。预约时间：{time}，接待人：{host}。' },
  { id: 2, name: '预约取消通知', type: 'appointment_cancel', subject: '【访客系统】预约已取消', content: '尊敬的{visitorName}，您的预约已取消。' },
  { id: 3, name: '核验通过通知', type: 'verify_success', subject: '【访客系统】核验通过', content: '{host}，您的访客{visitorName}已核验通过。' },
  { id: 4, name: '核验异常通知', type: 'verify_fail', subject: '【访客系统】核验异常', content: '前台注意：访客{visitorName}核验异常，请及时处理。' },
  { id: 5, name: '异常告警通知', type: 'exception_alert', subject: '【访客系统】异常告警', content: '系统检测到异常：{description}，请管理员及时处理。' }
])
const templateDialogVisible = ref(false)
const templateForm = reactive({ id: '', name: '', type: '', subject: '', content: '' })
const openTemplateDialog = (row) => {
  Object.assign(templateForm, row)
  templateDialogVisible.value = true
}
const saveTemplate = () => {
  ElMessage.success('模板已保存')
  templateDialogVisible.value = false
}
</script>

<style scoped>
.tab-toolbar {
  margin-bottom: 16px;
}
</style>
