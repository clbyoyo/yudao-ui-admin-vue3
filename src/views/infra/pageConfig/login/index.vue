<template>
  <div class="page-config">
    <el-form :model="formData" label-width="120px" v-loading="loading">
      <el-form-item label="登录方式">
        <el-radio-group v-model="formData.loginMode">
          <el-radio value="plugin">登录页插件</el-radio>
          <el-radio value="web">设置登录网页</el-radio>
        </el-radio-group>
        <el-input
          v-if="formData.loginMode === 'web'"
          v-model="formData.loginUrl"
          placeholder="请输入自定义登录网页地址"
          class="ml-10px w-300px"
        />
      </el-form-item>

      <el-form-item label="登录标题">
        <el-input v-model="formData.title" placeholder="请输入登录标题" class="w-340px" />
      </el-form-item>

      <el-form-item label="显示品牌信息">
        <el-switch v-model="formData.showBrand" />
        <span class="ml-10px text-12px text-gray-500">控制登录页底部是否显示品牌信息</span>
      </el-form-item>

      <el-form-item label="显示备案信息">
        <el-switch v-model="formData.showIcp" />
        <span class="ml-10px text-12px text-gray-500">控制登录页底部是否显示备案信息</span>
      </el-form-item>

      <el-form-item label="登录风格">
        <div class="flex gap-16px">
          <div
            class="style-card"
            :class="{ active: formData.style === 'default' }"
            @click="formData.style = 'default'"
          >
            <div class="style-thumb style-thumb--default">
              <div class="mini-login-box"><i></i><i></i><b></b></div>
            </div>
            <div class="style-card-name">默认</div>
          </div>
          <div
            class="style-card"
            :class="{ active: formData.style === 'blue' }"
            @click="formData.style = 'blue'"
          >
            <div class="style-thumb style-thumb--blue">
              <div class="mini-login-box"><i></i><i></i><b></b></div>
            </div>
            <div class="style-card-name">FR蔚蓝主题</div>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="登录Logo">
        <UploadImg v-model="formData.logoUrl" :limit="1" />
        <span class="ml-10px text-12px text-gray-500">建议尺寸不小于 100*100，支持 PNG、JPG</span>
      </el-form-item>

      <el-form-item label="登录主题色">
        <el-color-picker v-model="formData.themeColor" />
        <span class="ml-10px text-12px text-gray-500">用于按钮等组件颜色</span>
      </el-form-item>

      <el-form-item label="背景图片">
        <UploadImg v-model="formData.backgroundUrl" :limit="1" />
        <span class="ml-10px text-12px text-gray-500">建议尺寸不小于 1920*1080，支持 PNG、JPG</span>
      </el-form-item>
    </el-form>

    <div class="page-actions">
      <el-button type="primary" :loading="saving" @click="handleSave">保存配置</el-button>
      <el-button @click="handleReset">重置</el-button>
      <el-button @click="handlePreview">预览登录页</el-button>
      <span class="ml-12px text-12px text-gray-400">保存后重新登录即可生效</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadImg } from '@/components/UploadFile'
import * as PageConfigApi from '@/api/infra/pageConfig'

defineOptions({ name: 'PageConfigLogin' })

const loading = ref(false)
const saving = ref(false)
const formData = reactive<PageConfigApi.LoginPageConfigVO>({
  loginMode: 'plugin',
  loginUrl: '',
  title: '',
  showBrand: false,
  showIcp: false,
  style: 'default',
  logoUrl: '',
  themeColor: '#1e88e5',
  backgroundUrl: ''
})

const loadConfig = async () => {
  loading.value = true
  try {
    const data = await PageConfigApi.getPageConfig()
    Object.assign(formData, data.login || {})
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  saving.value = true
  try {
    await PageConfigApi.saveLoginConfig(formData)
    ElMessage.success('登录页配置已保存，重新登录即可生效')
  } finally {
    saving.value = false
  }
}

const handleReset = () => {
  loadConfig()
}

const handlePreview = () => {
  // 新标签打开登录页预览（退出登录后查看效果）
  ElMessage.info('请在浏览器无痕窗口打开登录页查看效果，或退出登录后查看')
  window.open('/login', '_blank')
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
.style-card {
  width: 200px;
  border: 2px solid var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.2s;
}
.style-card:hover {
  border-color: var(--el-color-primary);
}
.style-card.active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary);
}
.style-thumb {
  position: relative;
  height: 116px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.style-thumb--default {
  background: linear-gradient(135deg, #eaf0f8, #c8d7ea);
}
.style-thumb--blue {
  background: linear-gradient(135deg, #1666d8, #2aa8e8);
}
.mini-login-box {
  width: 104px;
  height: 74px;
  padding: 11px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 6px 16px rgb(0 0 0 / 18%);
}
.mini-login-box i {
  display: block;
  height: 5px;
  margin-bottom: 7px;
  background: #e4e7ed;
  border-radius: 2px;
}
.mini-login-box i:nth-child(2) {
  width: 60%;
}
.mini-login-box b {
  display: block;
  height: 10px;
  margin-top: 9px;
  background: var(--el-color-primary);
  border-radius: 2px;
}
.style-card-name {
  padding: 10px 12px;
  font-size: 13px;
  text-align: center;
}
.style-card.active .style-card-name {
  color: var(--el-color-primary);
  font-weight: 600;
}
</style>
