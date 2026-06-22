<template>
  <div class="sidebar">
    <div class="logo">
      <el-icon :size="28" color="#fff"><OfficeBuilding /></el-icon>
      <h2 v-if="!appStore.sidebarCollapsed" class="logo-title">访客管理系统</h2>
    </div>
    <el-menu
      :default-active="activeMenu"
      :collapse="appStore.sidebarCollapsed"
      :collapse-transition="false"
      background-color="#001529"
      text-color="#bfcbd9"
      active-text-color="#409EFF"
      router
      class="menu"
    >
      <template v-for="item in menuList" :key="item.path">
        <el-menu-item :index="item.path">
          <el-icon>
            <component :is="item.icon" />
          </el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </template>
    </el-menu>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import {
  OfficeBuilding,
  HomeFilled,
  Calendar,
  SuccessFilled,
  WarningFilled,
  Setting
} from '@element-plus/icons-vue'

const route = useRoute()
const appStore = useAppStore()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)

const allMenus = [
  { path: '/dashboard', title: '首页', icon: HomeFilled, roles: ['admin', 'reception', 'host'] },
  { path: '/appointments', title: '预约列表', icon: Calendar, roles: ['admin', 'reception', 'host'] },
  { path: '/verification', title: '前台核验', icon: SuccessFilled, roles: ['reception'] },
  { path: '/exceptions', title: '异常处理', icon: WarningFilled, roles: ['reception', 'admin'] },
  { path: '/settings', title: '管理端设置', icon: Setting, roles: ['admin'] }
]

const menuList = computed(() => {
  return allMenus.filter((item) => item.roles.includes(userStore.role))
})
</script>

<style scoped>
.sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border-bottom: 1px solid #1f2d3d;
  gap: 10px;
}
.logo-title {
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  margin: 0;
}
.menu {
  flex: 1;
  border-right: none;
}
:deep(.el-menu) {
  border-right: none;
}
</style>
