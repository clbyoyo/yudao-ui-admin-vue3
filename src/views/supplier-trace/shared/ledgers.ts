// 由《电商退税供应商溯源管理系统 详细设计说明书》表30（37 类台账总览）与表51（台账字段全量清单）生成
export interface LedgerField { name: string; control: 'text' | 'number' | 'date'; required: boolean; example: string; enabled?: boolean }
export interface LedgerDef { name: string; kind: string; freq: string; owner: string; note: string; fields: LedgerField[] }

export const LEDGERS: Record<string, LedgerDef[]> = {
  '9810': [
    {
      name: "海外仓订仓单", kind: "该方式特有", freq: "每批次", owner: "出口企业",
      note: "无出口合同时以订仓单替代备案；与FBA货件、报关单数据一致",
      fields: [
        {"name": "订仓单号", "control": "text", "required": true, "example": "DPC-2601-088"},
        {"name": "海外仓名称/所有权", "control": "text", "required": false, "example": "亚马逊FBA 美西ONT8"},
        {"name": "货件编号", "control": "text", "required": false, "example": "FBA17Q8…"},
        {"name": "SKU", "control": "text", "required": false, "example": "X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12,000"},
        {"name": "入仓日期", "control": "date", "required": false, "example": "2026-01-12"},
      ]
    },
    {
      name: "销售佐证资料", kind: "该方式特有", freq: "每月/销售后15日内", owner: "出口企业",
      note: "预退税后须在销售实现15日内留存；作为备案单证核查",
      fields: [
        {"name": "销售订单号", "control": "text", "required": true, "example": "SO-2601-0091"},
        {"name": "平台", "control": "text", "required": false, "example": "Amazon US"},
        {"name": "销售日期", "control": "date", "required": false, "example": "2026-02-18"},
        {"name": "销售数量", "control": "number", "required": false, "example": "7,200"},
        {"name": "销售明细账凭证号", "control": "text", "required": false, "example": "记账凭证-0226"},
        {"name": "累计销售占比", "control": "number", "required": false, "example": "60%"},
      ]
    },
    {
      name: "原料采购", kind: "常规", freq: "每批次", owner: "工厂填报，采购核",
      note: "按BOM展开，与出口货物逐票比对（函调抗辩基础）",
      fields: [
        {"name": "发票号码", "control": "text", "required": true, "example": "043002600111"},
        {"name": "品名规格", "control": "text", "required": false, "example": "锂电池3.7V"},
        {"name": "数量", "control": "number", "required": false, "example": "12000 PCS"},
        {"name": "供应商税号", "control": "text", "required": false, "example": "91440300…"},
        {"name": "入库单号", "control": "text", "required": false, "example": "RK-2601-088"},
        {"name": "开票日期", "control": "date", "required": false, "example": "2026-01-08"},
      ]
    },
    {
      name: "生产记录", kind: "常规", freq: "每批次", owner: "工厂填报",
      note: "投入产出比与能耗、原料发票交叉验证",
      fields: [
        {"name": "工单号", "control": "text", "required": true, "example": "WO-2601-088"},
        {"name": "投入数量", "control": "number", "required": false, "example": "12000"},
        {"name": "产出数量", "control": "number", "required": false, "example": "11760"},
        {"name": "良品率", "control": "text", "required": false, "example": "98.0%"},
        {"name": "班组人数", "control": "number", "required": false, "example": "36"},
        {"name": "工时", "control": "number", "required": false, "example": "1,920h"},
      ]
    },
    {
      name: "能耗", kind: "常规", freq: "每月", owner: "工厂，采购抽查",
      note: "单位耗电异常是产能造假的常见突破口",
      fields: [
        {"name": "电费发票号", "control": "text", "required": true, "example": "026002600088"},
        {"name": "用电量(kWh)", "control": "number", "required": false, "example": "86,400"},
        {"name": "电表读数照片", "control": "text", "required": false, "example": "已上传"},
        {"name": "抄表日期", "control": "date", "required": false, "example": "2026-01-31"},
        {"name": "单位耗电", "control": "text", "required": false, "example": "7.2 kWh/PCS"},
      ]
    },
    {
      name: "物流", kind: "常规", freq: "每车", owner: "采购或物流",
      note: "承运人系统实时核验，防套打运单",
      fields: [
        {"name": "运单号", "control": "text", "required": true, "example": "YD8823091765"},
        {"name": "车牌", "control": "text", "required": false, "example": "粤B·9F231"},
        {"name": "装车时间", "control": "date", "required": false, "example": "2026-01-11 08:20"},
        {"name": "毛重", "control": "text", "required": false, "example": "1,240KG"},
        {"name": "签收人", "control": "text", "required": false, "example": "海外仓集货点"},
        {"name": "轨迹/系统核验", "control": "text", "required": false, "example": "✓ 一致"},
      ]
    },
    {
      name: "收汇", kind: "常规", freq: "每票", owner: "退税专员",
      note: "预退税次年4月30日前完成核算",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "310120260100087654"},
        {"name": "收汇金额", "control": "number", "required": false, "example": "USD 84,600"},
        {"name": "收汇日期", "control": "date", "required": false, "example": "2026-03-02"},
        {"name": "银行水单号", "control": "text", "required": false, "example": "SL-2603-0188"},
        {"name": "核算状态", "control": "text", "required": false, "example": "已核算"},
      ]
    },
  ],
  '0110': [
    {
      name: "购销合同", kind: "该方式特有", freq: "每单", owner: "出口企业",
      note: "合同须含品名、规格、数量、单价、交货期、双方签章，不能只写\"要采购合同\"",
      fields: [
        {"name": "合同号", "control": "text", "required": true, "example": "HT-2601-018"},
        {"name": "品名", "control": "text", "required": false, "example": "开关电源适配器X20"},
        {"name": "规格", "control": "text", "required": false, "example": "5V/2A"},
        {"name": "数量", "control": "number", "required": false, "example": "12000 PCS"},
        {"name": "单价", "control": "number", "required": false, "example": "7.05 USD"},
        {"name": "交货期", "control": "text", "required": false, "example": "2026-01-10"},
        {"name": "双方签章", "control": "text", "required": false, "example": "已签章"},
      ]
    },
    {
      name: "进项增值税专票", kind: "该方式特有", freq: "每票", owner: "出口企业/财务",
      note: "与报关单品名、数量、金额一致；开票日期早于出口日期",
      fields: [
        {"name": "发票号码", "control": "text", "required": true, "example": "043002600088"},
        {"name": "销方税号", "control": "text", "required": false, "example": "91440300…"},
        {"name": "品名", "control": "text", "required": false, "example": "开关电源适配器X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12000"},
        {"name": "金额", "control": "number", "required": false, "example": "¥84,600"},
        {"name": "开票日期", "control": "date", "required": false, "example": "2026-01-08"},
        {"name": "认证状态", "control": "text", "required": false, "example": "✓ 已勾选"},
      ]
    },
    {
      name: "出口报关单", kind: "常规", freq: "每票", owner: "报关行",
      note: "退税联；监管方式须为0110；金额与收汇一致",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "310120260100087654"},
        {"name": "HS编码", "control": "text", "required": false, "example": "8504.40.90"},
        {"name": "品名", "control": "text", "required": false, "example": "开关电源适配器X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12,000 PCS"},
        {"name": "金额", "control": "number", "required": false, "example": "USD 84,600"},
        {"name": "出口日期", "control": "date", "required": false, "example": "2026-01-12"},
        {"name": "退税率", "control": "text", "required": false, "example": "13%"},
      ]
    },
    {
      name: "收汇凭证", kind: "常规", freq: "每票", owner: "财务",
      note: "次年4月30日前收汇；视同收汇须留存《出口业务收汇情况表》及举证",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "310120260100087654"},
        {"name": "收汇金额", "control": "number", "required": false, "example": "USD 84,600"},
        {"name": "收汇日期", "control": "date", "required": false, "example": "2026-03-02"},
        {"name": "银行水单号", "control": "text", "required": false, "example": "SL-2603-0188"},
        {"name": "视同收汇举证", "control": "text", "required": false, "example": "—"},
      ]
    },
    {
      name: "物流/提单", kind: "常规", freq: "每票", owner: "物流",
      note: "海运提单/航空运单/铁路运单等承运人单据",
      fields: [
        {"name": "提单号", "control": "text", "required": true, "example": "B/L-2601-088"},
        {"name": "承运人", "control": "text", "required": false, "example": "MAERSK"},
        {"name": "装货单", "control": "text", "required": false, "example": "SN-2601-088"},
        {"name": "装车时间", "control": "date", "required": false, "example": "2026-01-11"},
        {"name": "毛重", "control": "text", "required": false, "example": "1,240KG"},
        {"name": "运费发票", "control": "text", "required": false, "example": "已取得"},
      ]
    },
    {
      name: "生产记录", kind: "常规", freq: "每批次", owner: "工厂填报",
      note: "函调时证明\"这家厂做的\"；投入产出与能耗交叉",
      fields: [
        {"name": "工单号", "control": "text", "required": true, "example": "WO-2601-088"},
        {"name": "投入数量", "control": "number", "required": false, "example": "12000"},
        {"name": "产出数量", "control": "number", "required": false, "example": "11760"},
        {"name": "良品率", "control": "text", "required": false, "example": "98.0%"},
        {"name": "班组人数", "control": "number", "required": false, "example": "36"},
        {"name": "能耗", "control": "text", "required": false, "example": "86,400 kWh"},
      ]
    },
    {
      name: "设备/人员", kind: "常规", freq: "每年/每季", owner: "工厂，我方复核",
      note: "铭牌与发票对应；人数与产能交叉；应对函调现场核查",
      fields: [
        {"name": "设备台数", "control": "number", "required": true, "example": "贴片机4台"},
        {"name": "发票号", "control": "text", "required": false, "example": "043001998231"},
        {"name": "个税人数", "control": "number", "required": false, "example": "38"},
        {"name": "社保人数", "control": "number", "required": false, "example": "36"},
        {"name": "厂房面积", "control": "number", "required": false, "example": "3,200㎡"},
      ]
    },
  ],
  '9610': [
    {
      name: "三单信息-商品", kind: "该方式特有", freq: "每单", owner: "出口企业/平台",
      note: "商品信息须推送单一窗口，与清单一致",
      fields: [
        {"name": "订单号", "control": "text", "required": true, "example": "SO-9610-2201"},
        {"name": "平台店铺", "control": "text", "required": false, "example": "Amazon US Store"},
        {"name": "商品编码", "control": "text", "required": false, "example": "8517.62.00"},
        {"name": "品名", "control": "text", "required": false, "example": "无线路由器R5"},
        {"name": "数量", "control": "number", "required": false, "example": "2"},
        {"name": "金额", "control": "number", "required": false, "example": "USD 38.20"},
      ]
    },
    {
      name: "三单信息-支付", kind: "该方式特有", freq: "每单", owner: "支付机构/企业",
      note: "支付信息与商品、物流三单匹配",
      fields: [
        {"name": "支付流水号", "control": "text", "required": true, "example": "PAY-88231"},
        {"name": "关联订单号", "control": "text", "required": false, "example": "SO-9610-2201"},
        {"name": "支付金额", "control": "number", "required": false, "example": "USD 38.20"},
        {"name": "支付时间", "control": "date", "required": false, "example": "2026-01-12 09:21"},
        {"name": "支付方式", "control": "text", "required": false, "example": "信用卡"},
      ]
    },
    {
      name: "三单信息-物流", kind: "该方式特有", freq: "每单", owner: "物流商",
      note: "物流信息与订单、支付三单匹配",
      fields: [
        {"name": "运单号", "control": "text", "required": true, "example": "YD961088231"},
        {"name": "关联订单号", "control": "text", "required": false, "example": "SO-9610-2201"},
        {"name": "收件人国家", "control": "text", "required": false, "example": "美国"},
        {"name": "妥投时间", "control": "date", "required": false, "example": "2026-01-19"},
        {"name": "物流商", "control": "text", "required": false, "example": "云途物流"},
      ]
    },
    {
      name: "清单汇总报关", kind: "常规", freq: "每月", owner: "出口企业",
      note: "清单核放后定期汇总形成报关单；每月15日前申报上月",
      fields: [
        {"name": "清单号", "control": "text", "required": true, "example": "QN-2601-001"},
        {"name": "汇总报关单号", "control": "text", "required": false, "example": "3101202602000112"},
        {"name": "清单笔数", "control": "number", "required": false, "example": "3,280"},
        {"name": "总金额", "control": "number", "required": false, "example": "USD 96,420"},
        {"name": "汇总日期", "control": "date", "required": false, "example": "2026-02-14"},
      ]
    },
    {
      name: "综试区平台登记", kind: "该方式特有", freq: "每批", owner: "出口企业",
      note: "无票免税路径必采；未登记不得享受无票免税",
      fields: [
        {"name": "登记编号", "control": "text", "required": true, "example": "ZS-2601-088"},
        {"name": "平台名称", "control": "text", "required": false, "example": "深圳综试区服务平台"},
        {"name": "出口日期", "control": "date", "required": false, "example": "2026-01-12"},
        {"name": "商品清单", "control": "text", "required": false, "example": "8517.62.00 等"},
        {"name": "登记状态", "control": "text", "required": false, "example": "✓ 已登记"},
      ]
    },
    {
      name: "进项专票（有票路径）", kind: "路径分支", freq: "每票", owner: "出口企业",
      note: "仅\"有票退税\"路径初始化；无票免税路径不建此台账",
      fields: [
        {"name": "发票号码", "control": "text", "required": true, "example": "043002600088"},
        {"name": "销方税号", "control": "text", "required": false, "example": "91440300…"},
        {"name": "品名", "control": "text", "required": false, "example": "适配器X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12000"},
        {"name": "金额", "control": "number", "required": false, "example": "¥84,600"},
        {"name": "勾选状态", "control": "text", "required": false, "example": "✓ 已勾选"},
      ]
    },
  ],
  '9710': [
    {
      name: "平台电子订单", kind: "该方式特有", freq: "每单", owner: "出口企业",
      note: "替代传统交易合同；海关与税务交叉核查交易真实性",
      fields: [
        {"name": "订单号", "control": "text", "required": true, "example": "PO-9710-8821"},
        {"name": "平台", "control": "text", "required": false, "example": "阿里国际站"},
        {"name": "境外买方", "control": "text", "required": false, "example": "US Buyer LLC"},
        {"name": "品名", "control": "text", "required": false, "example": "路由器R5"},
        {"name": "数量", "control": "number", "required": false, "example": "8000"},
        {"name": "金额", "control": "number", "required": false, "example": "USD 61,200"},
        {"name": "下单时间", "control": "date", "required": false, "example": "2026-02-01"},
      ]
    },
    {
      name: "支付记录", kind: "该方式特有", freq: "每单", owner: "平台/企业",
      note: "留存平台线上支付记录，证明交易真实性",
      fields: [
        {"name": "支付流水号", "control": "text", "required": true, "example": "PAY-88221"},
        {"name": "关联订单号", "control": "text", "required": false, "example": "PO-9710-8821"},
        {"name": "支付金额", "control": "number", "required": false, "example": "USD 61,200"},
        {"name": "支付时间", "control": "date", "required": false, "example": "2026-02-02"},
        {"name": "支付主体", "control": "text", "required": false, "example": "US Buyer LLC"},
      ]
    },
    {
      name: "进项增值税专票", kind: "常规", freq: "每票", owner: "出口企业",
      note: "与报关单品名、数量、金额一致",
      fields: [
        {"name": "发票号码", "control": "text", "required": true, "example": "043002600205"},
        {"name": "销方税号", "control": "text", "required": false, "example": "91440600…"},
        {"name": "品名", "control": "text", "required": false, "example": "路由器R5"},
        {"name": "数量", "control": "number", "required": false, "example": "8000"},
        {"name": "金额", "control": "number", "required": false, "example": "¥61,200"},
        {"name": "开票日期", "control": "date", "required": false, "example": "2026-02-01"},
      ]
    },
    {
      name: "出口报关单", kind: "常规", freq: "每票", owner: "报关行",
      note: "监管方式须为9710；与订单一致",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "310120260100087655"},
        {"name": "监管方式", "control": "text", "required": false, "example": "9710"},
        {"name": "品名", "control": "text", "required": false, "example": "路由器R5"},
        {"name": "数量", "control": "number", "required": false, "example": "8,000 PCS"},
        {"name": "金额", "control": "number", "required": false, "example": "USD 61,200"},
        {"name": "出口日期", "control": "date", "required": false, "example": "2026-02-04"},
      ]
    },
    {
      name: "物流", kind: "常规", freq: "每车", owner: "物流",
      note: "承运人系统核验运单号",
      fields: [
        {"name": "运单号", "control": "text", "required": true, "example": "YD8823091812"},
        {"name": "承运人", "control": "text", "required": false, "example": "顺丰国际"},
        {"name": "装车时间", "control": "date", "required": false, "example": "2026-02-03 09:40"},
        {"name": "毛重", "control": "text", "required": false, "example": "980KG"},
        {"name": "签收", "control": "text", "required": false, "example": "境外买方"},
        {"name": "轨迹核验", "control": "text", "required": false, "example": "✓ 一致"},
      ]
    },
    {
      name: "收汇凭证", kind: "常规", freq: "每票", owner: "财务",
      note: "次年4月30日前收汇",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "310120260100087655"},
        {"name": "收汇金额", "control": "number", "required": false, "example": "USD 61,200"},
        {"name": "收汇日期", "control": "date", "required": false, "example": "2026-03-18"},
        {"name": "水单号", "control": "text", "required": false, "example": "SL-2603-0221"},
      ]
    },
  ],
  '1039': [
    {
      name: "经营者备案", kind: "该方式特有", freq: "一次性/年审", owner: "经营主体",
      note: "须在试点市场所在地商务主管部门与海关完成备案",
      fields: [
        {"name": "备案号", "control": "text", "required": true, "example": "SC-1039-0882"},
        {"name": "经营主体", "control": "text", "required": false, "example": "泉州石狮服装城商户"},
        {"name": "市场集聚区", "control": "text", "required": false, "example": "石狮服装城"},
        {"name": "备案日期", "control": "date", "required": false, "example": "2025-03-12"},
        {"name": "经营场所证明", "control": "text", "required": false, "example": "租赁协议已留存"},
      ]
    },
    {
      name: "商品备案", kind: "该方式特有", freq: "每品类", owner: "经营主体",
      note: "经市场采购商品认定体系确认，与海关数据联网共享",
      fields: [
        {"name": "商品编码", "control": "text", "required": true, "example": "6109.10"},
        {"name": "品名", "control": "text", "required": false, "example": "针织T恤"},
        {"name": "规格型号", "control": "text", "required": false, "example": "S-XXL"},
        {"name": "计量单位", "control": "text", "required": false, "example": "件"},
        {"name": "目录类别", "control": "text", "required": false, "example": "服装类"},
        {"name": "认定状态", "control": "text", "required": false, "example": "✓ 已认定"},
      ]
    },
    {
      name: "市场采购交易清单", kind: "该方式特有", freq: "每单", owner: "经营主体",
      note: "通过市场采购贸易信息平台录入，生成可用于报关的交易清单",
      fields: [
        {"name": "交易单号", "control": "text", "required": true, "example": "JY-1039-2201"},
        {"name": "采购商户", "control": "text", "required": false, "example": "石狮商户A"},
        {"name": "品名", "control": "text", "required": false, "example": "针织T恤"},
        {"name": "数量", "control": "number", "required": false, "example": "12,000件"},
        {"name": "金额", "control": "number", "required": false, "example": "USD 42,000"},
        {"name": "关联报关单", "control": "text", "required": false, "example": "3101202601000901"},
      ]
    },
    {
      name: "出口报关单", kind: "常规", freq: "每票", owner: "报关行",
      note: "单票货值≤15万美元；5种以上商品可按\"章\"归并简化申报",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "3101202601000901"},
        {"name": "货值", "control": "number", "required": false, "example": "USD 142,000"},
        {"name": "商品项数", "control": "text", "required": false, "example": "7项"},
        {"name": "简化申报", "control": "text", "required": false, "example": "按章归并"},
        {"name": "出口日期", "control": "date", "required": false, "example": "2026-01-15"},
      ]
    },
    {
      name: "收结汇", kind: "常规", freq: "每票", owner: "经营主体",
      note: "允许多主体收汇、境内外个人外汇账户、人民币结算",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "3101202601000901"},
        {"name": "收汇主体", "control": "text", "required": false, "example": "经营主体自身"},
        {"name": "收汇金额", "control": "number", "required": false, "example": "USD 142,000"},
        {"name": "结算方式", "control": "text", "required": false, "example": "跨境人民币"},
        {"name": "收汇日期", "control": "date", "required": false, "example": "2026-02-20"},
      ]
    },
    {
      name: "免税申报", kind: "该方式特有", freq: "每月", owner: "经营主体",
      note: "报关出口次月增值税纳税申报期内办理免税申报",
      fields: [
        {"name": "报关单号", "control": "text", "required": true, "example": "3101202601000901"},
        {"name": "申报期", "control": "text", "required": false, "example": "2026-02期"},
        {"name": "免税销售额", "control": "text", "required": false, "example": "¥1,016,000"},
        {"name": "申报状态", "control": "text", "required": false, "example": "✓ 已申报"},
      ]
    },
  ],
  '1210': [
    {
      name: "入区报关单", kind: "该方式特有", freq: "每批", owner: "出口企业",
      note: "入区即退税的依据；监管方式须为1210",
      fields: [
        {"name": "入区单号", "control": "text", "required": true, "example": "RQ-2601-088"},
        {"name": "品名", "control": "text", "required": false, "example": "适配器X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12,000 PCS"},
        {"name": "货值", "control": "number", "required": false, "example": "USD 84,600"},
        {"name": "监管区域", "control": "text", "required": false, "example": "深圳前海综保区"},
        {"name": "入区日期", "control": "date", "required": false, "example": "2026-01-10"},
      ]
    },
    {
      name: "保税仓入库", kind: "该方式特有", freq: "每批", owner: "保税仓",
      note: "入库数量与入区报关单一致",
      fields: [
        {"name": "仓单号", "control": "text", "required": true, "example": "CANG-2601-088"},
        {"name": "仓库名称", "control": "text", "required": false, "example": "前海保税仓"},
        {"name": "SKU", "control": "text", "required": false, "example": "X20"},
        {"name": "数量", "control": "number", "required": false, "example": "12,000"},
        {"name": "入库日期", "control": "date", "required": false, "example": "2026-01-11"},
        {"name": "关联入区单", "control": "text", "required": false, "example": "RQ-2601-088"},
      ]
    },
    {
      name: "平台订单", kind: "常规", freq: "每单", owner: "平台企业",
      note: "消费者下单后触发出区分包",
      fields: [
        {"name": "订单号", "control": "text", "required": true, "example": "SO-1210-3321"},
        {"name": "平台", "control": "text", "required": false, "example": "天猫国际"},
        {"name": "SKU", "control": "text", "required": false, "example": "X20"},
        {"name": "数量", "control": "number", "required": false, "example": "2"},
        {"name": "下单时间", "control": "date", "required": false, "example": "2026-01-18"},
        {"name": "支付状态", "control": "text", "required": false, "example": "已支付"},
      ]
    },
    {
      name: "出区分包清单", kind: "该方式特有", freq: "每单", owner: "保税仓",
      note: "按订单分包出区，与订单一致",
      fields: [
        {"name": "出区清单号", "control": "text", "required": true, "example": "CQ-2601-3321"},
        {"name": "关联订单号", "control": "text", "required": false, "example": "SO-1210-3321"},
        {"name": "SKU", "control": "text", "required": false, "example": "X20"},
        {"name": "数量", "control": "number", "required": false, "example": "2"},
        {"name": "出区日期", "control": "date", "required": false, "example": "2026-01-19"},
        {"name": "物流单号", "control": "text", "required": false, "example": "YD121088231"},
      ]
    },
    {
      name: "退货返区", kind: "该方式特有", freq: "每笔", owner: "保税仓",
      note: "退货可返区，须留存返区与质检记录",
      fields: [
        {"name": "退货单号", "control": "text", "required": true, "example": "TH-2601-021"},
        {"name": "关联订单", "control": "text", "required": false, "example": "SO-1210-3321"},
        {"name": "SKU", "control": "text", "required": false, "example": "X20"},
        {"name": "数量", "control": "number", "required": false, "example": "1"},
        {"name": "返区日期", "control": "date", "required": false, "example": "2026-02-05"},
        {"name": "质检状态", "control": "text", "required": false, "example": "合格入库"},
      ]
    },
  ],
}

export const ALL_LEDGERS: LedgerDef[] = Object.values(LEDGERS).flat()