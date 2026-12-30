<template>
  <el-dialog
    :model-value="modelValue"
    width="900px"
    top="6vh"
    :show-close="false"
    :close-on-click-modal="false"
    append-to-body
    class="start-project-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="project" class="start-wrap">
      <!-- 左侧插画区 -->
      <div class="start-art">
        <div class="start-art-title">启动项目</div>
        <div class="start-art-sub">执行审计作业流程</div>
        <div class="start-art-points">
          <span><i class="dot" />更加智慧的审计</span>
          <span><i class="dot" />更加协同的审计</span>
          <span><i class="dot" />更加高效的审计</span>
        </div>
        <div class="start-art-stage">
          <div class="art-card c1"><span class="art-tag red">项目C</span></div>
          <div class="art-card c2"><span class="art-tag blue">项目N+</span></div>
          <div class="art-card c3"><span class="art-tag green">项目A</span></div>
          <div class="art-card c4"><span class="art-tag orange">项目B</span></div>
          <div class="art-center"><Icon icon="ep:data-board" /></div>
          <div class="art-dots">
            <i class="active" /><i /><i /><i />
          </div>
        </div>
      </div>

      <!-- 右侧表单区 -->
      <div class="start-main">
        <div class="start-head">
          <span class="start-title">启动项目</span>
          <el-button circle title="关闭" @click="close"><Icon icon="ep:close" /></el-button>
        </div>
        <div class="start-body">
          <el-form label-position="top" size="small" class="start-form" @submit.prevent>
            <el-form-item label="审计项目名称">
              <el-input :model-value="project.name" disabled />
            </el-form-item>

            <!-- 通用启动信息（非工程委托类） -->
            <template v-if="showStartInfo">
              <div class="start-divider">
                <span>启动信息</span>
                <small>启动项目通用表单</small>
              </div>
              <div class="start-grid">
                <el-form-item label="预计开始时间">
                  <el-date-picker
                    v-model="form.planStart"
                    type="date"
                    value-format="YYYY-MM-DD"
                    placeholder="请选择预计开始时间"
                    style="width: 100%"
                  />
                </el-form-item>
                <el-form-item label="预计结束时间">
                  <el-date-picker
                    v-model="form.planEnd"
                    type="date"
                    value-format="YYYY-MM-DD"
                    placeholder="请选择预计结束时间"
                    style="width: 100%"
                  />
                </el-form-item>
              </div>
              <el-form-item label="组织形式" required>
                <el-select v-model="form.orgForm" style="width: 100%">
                  <el-option label="自主审计" value="自主审计" />
                  <el-option label="委托第三方审计" value="委托第三方审计" />
                </el-select>
              </el-form-item>
              <el-form-item label="项目描述">
                <el-input
                  v-model="form.description"
                  type="textarea"
                  :rows="3"
                  maxlength="500"
                  show-word-limit
                  placeholder="请输入项目描述"
                />
              </el-form-item>
            </template>
            <el-form-item v-else label="组织形式">
              <el-input :model-value="form.orgForm" disabled />
            </el-form-item>

            <div class="start-divider">
              <span>项目成员</span>
            </div>

            <!-- 自主审计：组长 / 主审 / 审计组员 / 分享可见角色 -->
            <template v-if="!isThirdParty">
              <el-form-item label="组长" required>
                <el-select v-model="form.leader" filterable placeholder="请选择组长" style="width: 100%">
                  <el-option v-for="u in userOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="success" size="small" effect="plain">单选</el-tag>
                  <span>至少 1 人 / 最多 1 人</span>
                  <el-button link type="primary" size="small" class="hint-link" @click="form.leader = 'superadmin'">已含本人</el-button>
                </div>
              </el-form-item>
              <el-form-item label="主审" required>
                <el-select v-model="form.chief" filterable placeholder="请选择主审" style="width: 100%">
                  <el-option v-for="u in userOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="success" size="small" effect="plain">单选</el-tag>
                  <span>至少 1 人 / 最多 1 人</span>
                  <el-button link type="primary" size="small" class="hint-link" @click="form.chief = 'superadmin'">设为本人</el-button>
                </div>
              </el-form-item>
              <el-form-item label="审计组员">
                <el-select v-model="form.members" multiple filterable placeholder="请选择审计组员" style="width: 100%">
                  <el-option v-for="u in userOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="info" size="small" effect="plain">多选</el-tag>
                  <span>可多选</span>
                  <el-button link type="primary" size="small" class="hint-link" @click="addSelfToMembers">已含本人</el-button>
                </div>
              </el-form-item>
            </template>

            <!-- 委托第三方审计：工程审计联络人 / 中介项目经理 / 中介组员 -->
            <template v-else>
              <el-form-item v-if="isEngineering" label="工程审计联络人" required>
                <el-select v-model="form.liaisons" multiple filterable placeholder="请选择工程审计联络人" style="width: 100%">
                  <el-option v-for="u in userOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="success" size="small" effect="plain">多选</el-tag>
                  <span>至少 1 人</span>
                  <el-button link type="primary" size="small" class="hint-link" @click="addSelfToLiaisons">已含本人</el-button>
                </div>
              </el-form-item>
              <el-form-item v-if="isEngineering" label="中介组员">
                <el-select v-model="form.agencyMembers" multiple filterable placeholder="请选择中介组员" style="width: 100%">
                  <el-option v-for="u in agencyMemberOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="info" size="small" effect="plain">多选</el-tag>
                  <span>可多选</span>
                </div>
              </el-form-item>
              <el-form-item label="中介项目经理" required>
                <el-select v-model="form.agencyManager" filterable placeholder="请选择中介项目经理" style="width: 100%">
                  <el-option v-for="u in agencyManagerOptions" :key="u" :label="u" :value="u" />
                </el-select>
                <div class="start-hint">
                  <el-tag type="warning" size="small" effect="plain">单选</el-tag>
                  <span>至少 1 人 / 最多 1 人</span>
                </div>
              </el-form-item>
            </template>

            <el-form-item label="分享可见角色">
              <el-select v-model="form.shareRoles" multiple filterable placeholder="请选择分享可见角色" style="width: 100%">
                <el-option v-for="r in shareRoleOptions" :key="r" :label="r" :value="r" />
              </el-select>
              <div class="start-hint">
                <el-tag type="info" size="small" effect="plain">多选</el-tag>
                <span>选择项目内可分享查看的角色</span>
              </div>
            </el-form-item>

            <div class="start-divider">
              <span>被审收件人</span>
            </div>
            <el-table :data="receiverRows" size="small" border style="width: 100%">
              <el-table-column prop="unit" label="被审单位" width="170" />
              <el-table-column label="被审收件人（被审单位的线上对接人）">
                <template #default="{ row }">
                  <el-select
                    v-model="form.receivers[row.unit]"
                    filterable
                    allow-create
                    default-first-option
                    placeholder="请选择被审收件人"
                    style="width: 100%"
                  >
                    <el-option v-for="c in receiverOptions" :key="c" :label="c" :value="c" />
                  </el-select>
                </template>
              </el-table-column>
            </el-table>
          </el-form>
        </div>
        <div class="start-footer">
          <el-button @click="close">关闭</el-button>
          <el-button type="primary" @click="submit">启动项目</el-button>
        </div>
      </div>
    </div>
    <el-empty v-else description="未找到审计项目" />
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { USERS } from './auditSeed'
import { findProject, startProject, today } from './auditStore'

defineOptions({ name: 'ProjectStartDialog' })

const props = defineProps<{ modelValue: boolean; projectId: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'started', id: string): void }>()

const project = computed(() => findProject(props.projectId))

const userOptions = computed(() => {
  const set = new Set<string>(['superadmin', '周飞涛', ...USERS])
  return Array.from(set)
})
const shareRoleOptions = ['组长', '主审', '审计组员', '工程审计联络人', '中介项目经理', '中介组员', '审计实施单位']
const agencyManagerOptions = ['张建国（天成审计评估咨询有限公司）', '李文博（慎和工程咨询有限公司）', '王海峰（明策工程咨询有限公司）', '赵明远（衡序工程咨询有限公司）']
const agencyMemberOptions = ['陈工（天成审计评估咨询有限公司）', '刘工（慎和工程咨询有限公司）', '孙工（明策工程咨询有限公司）', '周工（衡序工程咨询有限公司）']
const receiverOptions = ['单位联络人', '财务负责人', '资产管理联络人', '被审单位办公室']

const isEngineering = computed(() => ['工程审计', '演示工程分类'].includes(project.value?.category || ''))

const form = reactive({
  planStart: '',
  planEnd: '',
  orgForm: '自主审计',
  description: '',
  leader: '',
  chief: '',
  members: [] as string[],
  liaisons: [] as string[],
  agencyManager: '',
  agencyMembers: [] as string[],
  shareRoles: [] as string[],
  receivers: {} as Record<string, string>
})

const isThirdParty = computed(() => form.orgForm === '委托第三方审计')
const showStartInfo = computed(() => !(isEngineering.value && isThirdParty.value))

const receiverRows = computed(() => {
  const p = project.value
  if (!p) return []
  const units = [p.auditedUnit || '被审计单位']
  const unitParts = String(p.auditedUnit || '').split('-')
  if (unitParts.length > 1 && unitParts[1] && !units.includes(unitParts[1])) units.push(unitParts[1])
  return units.map((u) => ({ unit: u }))
})

const resetForm = () => {
  const p = project.value
  if (!p) return
  form.planStart = p.planStart && p.planStart !== '—' ? p.planStart : today()
  form.planEnd = p.planEnd && p.planEnd !== '—' ? p.planEnd : today(90)
  form.orgForm = p.orgForm || '自主审计'
  form.description = p.description || ''
  form.leader = p.myRole === '组长' || !p.myRole ? 'superadmin' : ''
  form.chief = p.members.find((m) => m !== 'superadmin') || ''
  form.members = p.members.filter((m) => m !== form.leader && m !== form.chief)
  form.liaisons = isEngineering.value ? ['superadmin'] : []
  form.agencyManager = ''
  form.agencyMembers = []
  form.shareRoles = []
  form.receivers = {}
}

watch(
  () => [props.modelValue, props.projectId],
  ([visible]) => {
    if (visible) resetForm()
  },
  { immediate: true }
)

const addSelfToMembers = () => {
  if (!form.members.includes('superadmin')) form.members.push('superadmin')
}
const addSelfToLiaisons = () => {
  if (!form.liaisons.includes('superadmin')) form.liaisons.push('superadmin')
}

const close = () => emit('update:modelValue', false)

const submit = () => {
  const p = project.value
  if (!p) return
  if (!isThirdParty.value) {
    if (!form.leader) {
      ElMessage.warning('请选择组长')
      return
    }
    if (!form.chief) {
      ElMessage.warning('请选择主审')
      return
    }
    if (form.leader === form.chief) {
      ElMessage.warning('组长与主审不能为同一人')
      return
    }
  } else {
    if (isEngineering.value && !form.liaisons.length) {
      ElMessage.warning('请选择工程审计联络人（至少 1 人）')
      return
    }
    if (!form.agencyManager) {
      ElMessage.warning('请选择中介项目经理')
      return
    }
  }
  if (form.planStart && form.planEnd && form.planEnd < form.planStart) {
    ElMessage.warning('预计结束时间不能早于预计开始时间')
    return
  }
  startProject(p.id, {
    planStart: form.planStart,
    planEnd: form.planEnd,
    orgForm: form.orgForm,
    description: form.description,
    leader: form.leader,
    chief: form.chief,
    members: form.members,
    liaison: form.liaisons[0],
    liaisons: form.liaisons,
    agencyManager: form.agencyManager,
    agencyMembers: form.agencyMembers,
    shareRoles: form.shareRoles,
    receivers: form.receivers
  })
  ElMessage.success(`项目「${p.name}」已启动，进入准备阶段`)
  emit('started', p.id)
  close()
}
</script>

<style scoped>
.start-wrap {
  display: flex;
  min-height: 560px;
  max-height: 78vh;
  margin: -20px;
  border-radius: 6px;
  overflow: hidden;
}
.start-art {
  width: 300px;
  flex: 0 0 300px;
  padding: 34px 24px 0;
  background: linear-gradient(160deg, #eef3ff 0%, #e8f0ff 45%, #dfeaff 100%);
  position: relative;
  overflow: hidden;
}
.start-art-title {
  font-size: 22px;
  font-weight: 700;
  color: #1f2d4d;
}
.start-art-sub {
  margin-top: 6px;
  font-size: 13px;
  color: #6b7c9c;
}
.start-art-points {
  margin-top: 22px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  font-size: 12px;
  color: #44557a;
}
.start-art-points span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.72);
  padding: 4px 9px;
  border-radius: 12px;
}
.start-art-points .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4b7bf5;
  display: inline-block;
}
.start-art-stage {
  position: relative;
  height: 320px;
  margin-top: 26px;
}
.art-card {
  position: absolute;
  width: 96px;
  height: 54px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 6px 18px rgba(64, 106, 190, 0.12);
  padding: 8px;
  z-index: 2;
}
.art-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 3px;
  color: #fff;
}
.art-tag.red { background: #f56c6c; }
.art-tag.blue { background: #4b7bf5; }
.art-tag.green { background: #34c38f; }
.art-tag.orange { background: #f5a623; }
.art-card.c1 { left: 4px; top: 26px; transform: rotate(-4deg); }
.art-card.c2 { right: 4px; top: 6px; }
.art-card.c3 { left: 10px; top: 186px; }
.art-card.c4 { right: 6px; top: 176px; }
.art-center {
  position: absolute;
  left: 50%;
  top: 110px;
  transform: translateX(-50%);
  width: 60px;
  height: 60px;
  border-radius: 14px;
  background: linear-gradient(135deg, #6b9bff, #4b7bf5);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  box-shadow: 0 10px 24px rgba(75, 123, 245, 0.35);
  z-index: 3;
}
.art-dots {
  position: absolute;
  left: 50%;
  bottom: 36px;
  transform: translateX(-50%);
  display: flex;
  gap: 5px;
}
.art-dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #b9c9ea;
}
.art-dots i.active {
  width: 14px;
  border-radius: 3px;
  background: #4b7bf5;
}
.start-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
}
.start-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 8px;
}
.start-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.start-body {
  flex: 1;
  overflow-y: auto;
  padding: 0 20px 8px;
}
.start-divider {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 12px 0 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.start-divider small {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.start-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.start-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  width: 100%;
}
.start-hint .hint-link {
  margin-left: auto;
  font-size: 12px;
}
.start-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px 16px;
  border-top: 1px solid var(--el-border-color-lighter);
}
@media (max-width: 800px) {
  .start-art {
    display: none;
  }
}
</style>

<style>
.start-project-dialog .el-dialog__header {
  display: none;
}
.start-project-dialog .el-dialog__body {
  padding: 0;
}
</style>
