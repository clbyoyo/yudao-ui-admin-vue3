<template>
  <div class="tr-page wb" v-loading="loading">
    <div class="tr-head">
      <div>
        <div class="tr-title">退税工作台</div>
        <div class="tr-sub">一票一档 × 齐套 SLA × 责任追溯 · 报关单 → 清单 → 齐套 → 申报 → 归档 全链路总览</div>
      </div>
      <div class="tr-tools">
        <el-button :loading="scanning" @click="handleScan">扫描逾期（生成 SLA 违约）</el-button>
        <el-button type="primary" :loading="loading" @click="load">
          <Icon icon="ep:refresh" class="mr-4px" />刷新
        </el-button>
      </div>
    </div>

    <!-- 核心指标 -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">报关单（一票）</div>
        <div class="stat-value">{{ ov.declarationTotal || 0 }}</div>
        <div class="stat-foot">已申报 {{ ov.refundSubmitted || 0 }} 票</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">齐套率</div>
        <div class="stat-value" :class="(ov.kitRate || 0) >= 100 ? 'ok' : ''">{{ ov.kitRate ?? 0 }}%</div>
        <div class="stat-foot">可申报 {{ ov.kitReady || 0 }} · 阻断 {{ ov.kitBlocked || 0 }} · 待齐套 {{ ov.kitWaiting || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">清单任务</div>
        <div class="stat-value">{{ ov.itemTotal || 0 }}</div>
        <div class="stat-foot">待提交 {{ ov.itemPending || 0 }} · 已提交 {{ ov.itemSubmitted || 0 }}</div>
      </div>
      <div class="stat-card danger" :class="{ active: (ov.itemOverdue || 0) > 0 }">
        <div class="stat-label">逾期清单项</div>
        <div class="stat-value">{{ ov.itemOverdue || 0 }}</div>
        <div class="stat-foot">SLA 违约 {{ ov.breachTotal || 0 }} 条 · 待整改 {{ ov.breachPending || 0 }} 条</div>
      </div>
      <div class="stat-card" :class="{ active: (ov.expenseBad || 0) > 0 }">
        <div class="stat-label">费用发票不合规</div>
        <div class="stat-value">{{ ov.expenseBad || 0 }}</div>
        <div class="stat-foot">装运不一致 {{ ov.shipmentBad || 0 }} 条</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">一票一档</div>
        <div class="stat-value">{{ ov.archiveDone || 0 }} / {{ ov.archiveTotal || 0 }}</div>
        <div class="stat-foot">已归档 {{ ov.archiveDone || 0 }} · 待归档 {{ ov.archivePending || 0 }}</div>
      </div>
    </div>

    <div class="wb-grid">
      <!-- 逾期 / 缺料清单项 -->
      <div class="tr-card">
        <div class="tr-card-title">
          <span>逾期 / 缺料清单项（TOP10）</span>
          <el-button link type="primary" @click="go('/tax-refund/checklist')">查看全部</el-button>
        </div>
        <el-table :data="ov.overdueItems || []" size="small" stripe>
          <el-table-column prop="declarationNo" label="报关单号" min-width="130" show-overflow-tooltip />
          <el-table-column prop="itemName" label="清单项" min-width="160" show-overflow-tooltip />
          <el-table-column prop="deptName" label="责任部门" width="90" />
          <el-table-column prop="deadlineDate" label="截止日" width="100" />
          <el-table-column label="逾期" width="76" align="center">
            <template #default="{ row }">
              <span class="tr-bad-text">{{ row.delayDays || 0 }} 天</span>
            </template>
          </el-table-column>
          <template #empty><el-empty description="暂无逾期" :image-size="54" /></template>
        </el-table>
      </div>

      <!-- 缺料阻断 -->
      <div class="tr-card">
        <div class="tr-card-title">
          <span>缺料阻断申报的报关单</span>
          <el-button link type="primary" @click="go('/tax-refund/declaration')">报关单管理</el-button>
        </div>
        <div v-if="(ov.blockedDeclarations || []).length" class="block-list">
          <div v-for="d in ov.blockedDeclarations" :key="d.id" class="block-item">
            <div class="block-no">{{ d.declarationNo }} <span class="tr-muted">{{ d.customerName }}</span></div>
            <div class="block-sum">{{ d.kitSummary }}</div>
          </div>
        </div>
        <el-empty v-else description="暂无阻断票" :image-size="54" />
      </div>

      <!-- 部门待办统计 -->
      <div class="tr-card">
        <div class="tr-card-title">
          <span>部门待办 / 逾期统计（责任追溯）</span>
          <el-button link type="primary" @click="go('/tax-refund/sla')">SLA 违约追溯</el-button>
        </div>
        <el-table :data="ov.deptStats || []" size="small" stripe>
          <el-table-column prop="deptName" label="责任部门" min-width="110" />
          <el-table-column prop="pending" label="待办" width="80" align="center" />
          <el-table-column label="逾期" width="80" align="center">
            <template #default="{ row }">
              <span :class="row.overdue > 0 ? 'tr-bad-text' : ''">{{ row.overdue }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="badName" label="命名不合规" width="100" align="center" />
          <template #empty><el-empty description="暂无待办" :image-size="54" /></template>
        </el-table>
      </div>

      <!-- 基础资料到期提醒 -->
      <div class="tr-card">
        <div class="tr-card-title">
          <span>基础资料到期 / 年审提醒</span>
          <el-button link type="primary" @click="go('/tax-refund/base')">基础配置</el-button>
        </div>
        <div v-if="(ov.expiringBasicInfo || []).length" class="expire-list">
          <div v-for="(m, i) in ov.expiringBasicInfo" :key="i" class="expire-item">
            <el-tag size="small" type="warning" effect="light">{{ m.type }}</el-tag>
            <span class="expire-name">{{ m.name }}</span>
            <span class="tr-muted">{{ m.dueDate || '无固定有效期' }} · {{ m.status }}</span>
          </div>
        </div>
        <el-empty v-else description="暂无到期提醒" :image-size="54" />
      </div>

      <!-- 合规异常 -->
      <div class="tr-card">
        <div class="tr-card-title"><span>费用发票不合规 / 装运不一致</span></div>
        <div v-if="(ov.nonCompliantExpenses || []).length" class="alert-list">
          <div v-for="e in ov.nonCompliantExpenses" :key="'e' + e.id" class="alert-item">
            <div class="alert-head">
              <el-tag size="small" type="danger" effect="light">发票不合规</el-tag>
              <span>{{ e.declarationNo }} · {{ e.invoiceNo }}</span>
            </div>
            <div class="alert-body">{{ e.checkResult }}</div>
          </div>
        </div>
        <div v-if="(ov.inconsistentShipments || []).length" class="alert-list">
          <div v-for="s in ov.inconsistentShipments" :key="'s' + s.id" class="alert-item">
            <div class="alert-head">
              <el-tag size="small" type="warning" effect="light">装运不一致</el-tag>
              <span>{{ s.declarationNo }}</span>
            </div>
            <div class="alert-body">{{ s.diffDetail }}</div>
          </div>
        </div>
        <el-empty
          v-if="!(ov.nonCompliantExpenses || []).length && !(ov.inconsistentShipments || []).length"
          description="暂无异常"
          :image-size="54"
        />
      </div>

      <!-- 最近报关单 -->
      <div class="tr-card">
        <div class="tr-card-title">
          <span>最近报关单</span>
          <el-button link type="primary" @click="go('/tax-refund/refund')">退税申报</el-button>
        </div>
        <el-table :data="ov.recentDeclarations || []" size="small" stripe>
          <el-table-column prop="declarationNo" label="报关单号" min-width="130" show-overflow-tooltip />
          <el-table-column prop="customerName" label="客户" min-width="110" show-overflow-tooltip />
          <el-table-column prop="salesperson" label="业务员" width="80" />
          <el-table-column label="金额" width="110" align="right">
            <template #default="{ row }">{{ row.currency }} {{ row.amount ?? '-' }}</template>
          </el-table-column>
          <el-table-column label="齐套" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="(optionType(KIT_STATUS_OPTIONS, row.kitStatus) as any)" effect="light">
                {{ optionLabel(KIT_STATUS_OPTIONS, row.kitStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <template #empty><el-empty description="暂无报关单" :image-size="54" /></template>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { TaxRefundApi } from '@/api/taxrefund'
import { KIT_STATUS_OPTIONS, optionLabel, optionType } from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundWorkbench' })

const router = useRouter()
const loading = ref(false)
const scanning = ref(false)
const ov = reactive<Record<string, any>>({})

async function load() {
  loading.value = true
  try {
    const data: any = await TaxRefundApi.overview()
    Object.keys(ov).forEach((k) => delete ov[k])
    Object.assign(ov, data || {})
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

async function handleScan() {
  scanning.value = true
  try {
    const res: any = await TaxRefundApi.scanSla()
    ElMessage.success(`扫描 ${res?.scanned || 0} 条逾期清单，新增违约 ${res?.created || 0} 条，更新 ${res?.updated || 0} 条`)
    load()
  } catch (e) {
    // ignore
  } finally {
    scanning.value = false
  }
}

function go(path: string) {
  router.push(path)
}

onMounted(load)
</script>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.stat-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 12px 14px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.stat-card.active {
  border-color: var(--el-color-danger-light-5);
}

.stat-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.stat-value.ok {
  color: var(--el-color-success);
}

.stat-card.danger .stat-value {
  color: var(--el-color-danger);
}

.stat-foot {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}

.wb-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.wb-grid .tr-card + .tr-card {
  margin-top: 0;
}

.block-list,
.expire-list,
.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 280px;
  overflow: auto;
}

.block-item,
.alert-item {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 8px 10px;
  background: var(--el-fill-color-lighter);
}

.block-no {
  font-size: 13px;
  font-weight: 600;
}

.block-sum,
.alert-body {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}

.expire-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  flex-wrap: wrap;
}

.expire-name {
  font-weight: 600;
}

.alert-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

@media (max-width: 1400px) {
  .stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .wb-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
