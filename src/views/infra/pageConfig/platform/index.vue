<template>
  <div class="page-config">
    <el-form :model="formData" label-width="120px" v-loading="loading">
      <el-form-item label="平台标题">
        <el-input v-model="formData.title" placeholder="请输入平台标题" class="w-340px" />
      </el-form-item>

      <el-form-item label="平台Logo">
        <UploadImg v-model="formData.logoUrl" :limit="1" />
        <span class="ml-10px text-12px text-gray-500">建议尺寸不小于 60*60，支持 PNG、JPG</span>
      </el-form-item>

      <el-form-item label="配色">
        <div class="flex gap-16px">
          <div
            class="color-card"
            :class="{ active: formData.colorScheme === 'light' }"
            @click="formData.colorScheme = 'light'"
          >
            <div class="color-thumb color-thumb--light">
              <div class="thumb-side"></div>
              <div class="thumb-main"><div class="thumb-bar"></div><div class="thumb-chart"><i></i><i></i><i></i></div></div>
            </div>
            <div class="color-card-name">浅色</div>
          </div>
          <div
            class="color-card"
            :class="{ active: formData.colorScheme === 'dark' }"
            @click="formData.colorScheme = 'dark'"
          >
            <div class="color-thumb color-thumb--dark">
              <div class="thumb-side"></div>
              <div class="thumb-main"><div class="thumb-bar"></div><div class="thumb-chart"><i></i><i></i><i></i></div></div>
            </div>
            <div class="color-card-name">深色</div>
          </div>
          <div
            class="color-card"
            :class="{ active: formData.colorScheme === 'custom' }"
            @click="formData.colorScheme = 'custom'"
          >
            <div class="color-thumb color-thumb--custom">
              <div class="custom-art">✦</div>
            </div>
            <div class="color-card-name">自定义</div>
          </div>
        </div>
      </el-form-item>

      <el-form-item v-if="formData.colorScheme === 'custom'" label="自定义主色">
        <el-color-picker v-model="formData.primaryColor" />
        <span class="ml-10px text-12px text-gray-500">自定义配色方案的主色调</span>
      </el-form-item>
    </el-form>

    <div class="page-actions">
      <el-button type="primary" :loading="saving" @click="handleSave">保存配置</el-button>
      <el-button @click="handleReset">重置</el-button>
      <span class="ml-12px text-12px text-gray-400">保存后重新登录即可生效</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadImg } from '@/components/UploadFile'
import * as PageConfigApi from '@/api/infra/pageConfig'

defineOptions({ name: 'PageConfigPlatform' })

const loading = ref(false)
const saving = ref(false)
const formData = reactive<PageConfigApi.PlatformStyleConfigVO>({
  title: '',
  logoUrl: '',
  colorScheme: 'light',
  primaryColor: '#409eff'
})

const loadConfig = async () => {
  loading.value = true
  try {
    const data = await PageConfigApi.getPageConfig()
    Object.assign(formData, data.platform || {})
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  saving.value = true
  try {
    await PageConfigApi.savePlatformConfig(formData)
    ElMessage.success('平台样式配置已保存，重新登录即可生效')
  } finally {
    saving.value = false
  }
}

const handleReset = () => {
  loadConfig()
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.page-config {
  padding: 20px;
  background: var(--el-bg-color);
  border-radius: 8px;
}
.page-actions {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--el-border-color-light);
}
.color-card {
  width: 200px;
  border: 2px solid var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.2s;
}
.color-card:hover {
  border-color: var(--el-color-primary);
}
.color-card.active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary);
}
.color-thumb {
  position: relative;
  height: 116px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.color-thumb--light {
  background: #f7f9fc;
}
.color-thumb--dark {
  background: #232c3b;
}
.color-thumb--custom {
  background: linear-gradient(135deg, #5b8ff9, #2f6bd8);
}
.thumb-side {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 32px;
  background: #eef1f6;
}
.color-thumb--dark .thumb-side {
  background: #1b2432;
}
.thumb-main {
  position: absolute;
  left: 32px;
  right: 0;
  top: 0;
  bottom: 0;
  padding: 8px;
}
.thumb-bar {
  height: 8px;
  background: #e4eaf2;
  border-radius: 1px;
  margin-bottom: 7px;
}
.color-thumb--dark .thumb-bar {
  background: #344058;
}
.thumb-chart {
  height: 46px;
  display: flex;
  align-items: flex-end;
  gap: 5px;
  padding: 6px 8px;
  background: #fff;
  border: 1px solid #e4eaf2;
}
.color-thumb--dark .thumb-chart {
  background: #2c374b;
  border-color: #3a4760;
}
.thumb-chart i {
  flex: 1;
  background: #5b8ff9;
  border-radius: 1px 1px 0 0;
  height: 55%;
}
.thumb-chart i:nth-child(2) {
  height: 80%;
  background: #61ddaa;
}
.thumb-chart i:nth-child(3) {
  height: 40%;
}
.custom-art {
  font-size: 42px;
  color: #fff;
}
.color-card-name {
  padding: 10px 12px;
  font-size: 13px;
  text-align: center;
}
.color-card.active .color-card-name {
  color: var(--el-color-primary);
  font-weight: 600;
}
</style>
