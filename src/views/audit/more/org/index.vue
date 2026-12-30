<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <span class="audit-title">审计机构</span>
          <span class="audit-sub">共 {{ total }} 家</span>
        </div>
        <div class="audit-toolbar-r">
          <el-input v-model="keyword" placeholder="搜索名称、曾用名或别名" clearable style="width: 250px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
          <el-button circle title="刷新" @click="refresh"><Icon icon="ep:refresh" /></el-button>
        </div>
      </div>

      <div class="audit-section-title">机构列表</div>
      <el-table
        v-if="filteredOrgs.length"
        :data="filteredOrgs"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        size="small"
        style="width: 100%"
      >
        <el-table-column label="机构名称" min-width="240">
          <template #default="{ row }">
            <el-link
              type="primary"
              :underline="false"
              :class="{ 'org-root-name': !!row.children }"
              @click="goDetail(row.id)"
            >{{ row.name }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="机构类型" width="130">
          <template #default="{ row }">
            <el-tag type="info" effect="plain" size="small" round>{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="formerName" label="曾用名" width="110" />
        <el-table-column prop="alias" label="别名" width="110" />
        <el-table-column prop="belongUnit" label="所属单位" min-width="160" />
        <el-table-column prop="parentOrg" label="上级机构" min-width="160" />
      </el-table>
      <el-empty v-else description="暂无符合条件的机构" :image-size="70" />
    </el-card>
    <div class="audit-version">版本</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { AUDIT_ORGS, flattenOrgs, type AuditOrg } from '../seed'

defineOptions({ name: 'AuditOrgList' })

const router = useRouter()
const keyword = ref('')

const total = computed(() => flattenOrgs().length)

const matchOrg = (o: AuditOrg, kw: string) =>
  !kw || o.name.includes(kw) || o.formerName.includes(kw) || o.alias.includes(kw) || o.code.includes(kw)

const filteredOrgs = computed<AuditOrg[]>(() => {
  const kw = keyword.value.trim()
  if (!kw) return AUDIT_ORGS
  const pick = (list: AuditOrg[]): AuditOrg[] =>
    list.reduce<AuditOrg[]>((acc, o) => {
      const children = o.children ? pick(o.children) : undefined
      if (matchOrg(o, kw) || (children && children.length)) {
        acc.push({ ...o, children })
      }
      return acc
    }, [])
  return pick(AUDIT_ORGS)
})

const refresh = () => {
  keyword.value = ''
  ElMessage.success('已刷新审计机构')
}

const goDetail = (id: string) => {
  router.push({ path: '/audit/org/org-detail', query: { id } })
}
</script>

<style scoped>
.org-root-name {
  font-size: 13px;
  font-weight: 600;
}
</style>
