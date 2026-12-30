<template>
  <el-card shadow="never" class="audit-card">
    <div class="audit-detail-head">
      <div class="audit-detail-head-l">
        <el-button link type="primary" @click="goBack">
          <Icon icon="ep:arrow-left" class="mr-3px" />返回
        </el-button>
        <span class="audit-detail-title">{{ title }}</span>
        <el-tag v-if="status" :type="statusTagType(status)" effect="light" size="small">{{ status }}</el-tag>
        <slot name="meta" />
      </div>
      <div class="audit-detail-head-r">
        <slot />
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { statusTagType } from './auditStore'

const props = defineProps<{
  title: string
  status?: string
  backTo?: string
}>()

const router = useRouter()

const goBack = () => {
  if (props.backTo) router.push(props.backTo)
  else if (window.history.length > 1) router.back()
  else router.push('/audit/demand/demand-task')
}
</script>
