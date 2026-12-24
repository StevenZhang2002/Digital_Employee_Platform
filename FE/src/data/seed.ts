import type {
  AppState,
  ChatSession,
  Connector,
  Department,
  DepartmentMember,
  Employee,
  KnowledgeBase,
  ScheduledTask,
} from '../types'

export const SUPER_ADMIN_ACCOUNT = {
  id: 'super-admin',
  name: '平台管理员',
  email: 'super@company.cn',
  password: 'superadmin123',
  role: 'super_admin' as const,
}

export const DEMO_PASSWORD_HASH = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f'

export const DEPARTMENT_MEMBERS: DepartmentMember[] = [
  {
    id: 'u-wang',
    departmentId: 'dept-hr',
    name: '王经理',
    email: 'wang@company.cn',
    role: 'admin',
    title: '人力资源部负责人',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'u-li',
    departmentId: 'dept-hr',
    name: '李娜',
    email: 'li.na@company.cn',
    role: 'member',
    title: '招聘 HR',
  },
  {
    id: 'u-chen',
    departmentId: 'dept-hr',
    name: '陈晨',
    email: 'chen.chen@company.cn',
    role: 'member',
    title: '薪酬专员',
  },
  {
    id: 'u-zhao',
    departmentId: 'dept-hr',
    name: '赵宁',
    email: 'zhao.ning@company.cn',
    role: 'member',
    title: '员工关系',
  },
]

export const MODEL_OPTIONS = ['GPT-5.2', 'Claude Sonnet 4.6', 'Qwen3-Max', 'DeepSeek-V4']

function makeSeedState(): AppState {
  const now = new Date()
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  const at = (dayOffset: number, time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset,
      hours,
      minutes,
      0,
      0,
    ).toISOString()
  }
  const shiftDays = (iso: string, days: number) => {
    const date = new Date(iso)
    date.setDate(date.getDate() + days)
    return date.toISOString()
  }
  const lastPastAt = (time: string) => {
    const candidate = new Date(at(0, time))
    if (candidate.getTime() > now.getTime()) return shiftDays(candidate.toISOString(), -1)
    return candidate.toISOString()
  }

  const employees: Omit<Employee, 'departmentId'>[] = [
    {
      id: 'emp-jian',
      name: '小简',
      role: '招聘专员',
      department: '人力资源部',
      description: '负责招聘全流程：筛选简历、安排面试、汇总反馈。',
      greeting: '今天，要处理哪件招聘的事？',
      systemPrompt:
        '你是招聘专员小简。先确认岗位与用人标准，再检索招聘知识库；发送消息或修改外部系统前，先征得我的同意。',
      model: 'GPT-5.2',
      status: 'active',
      knowledgeIds: ['kb-recruit'],
      connectorIds: ['conn-wechat', 'conn-ats'],
      prompts: ['筛选本周 Java 简历', '准备 8 道面试题', '汇总面试反馈'],
      updatedAt: ago(45),
    },
    {
      id: 'emp-xin',
      name: '小薪',
      role: '薪酬专员',
      department: '人力资源部',
      description: '核算工资、社保与个税，回答薪酬福利问题。',
      greeting: '要查哪个月的薪酬或社保？',
      systemPrompt:
        '你是薪酬专员小薪。回答薪酬和社保问题前，先核对员工手册与薪酬制度；涉及个人敏感数据时只给结论，不复述无关信息。',
      model: 'DeepSeek-V4',
      status: 'active',
      knowledgeIds: ['kb-comp', 'kb-handbook'],
      connectorIds: [],
      prompts: ['核算本月工资变动', '查询社保缴纳规则', '生成个税说明'],
      updatedAt: ago(60 * 20),
    },
    {
      id: 'emp-wen',
      name: '小文',
      role: '员工关系',
      department: '人力资源部',
      description: '处理入离职、转正与员工关怀，解答制度问题。',
      greeting: '今天要处理哪位员工的入离职或制度问题？',
      systemPrompt:
        '你是员工关系专员小文。用清楚、友善的语言回答入离职和制度问题，引用员工手册；不确定的政策先说明待确认。',
      model: 'GPT-5.2',
      status: 'active',
      knowledgeIds: ['kb-handbook'],
      connectorIds: ['conn-wechat'],
      prompts: ['写一封入职欢迎邮件', '入离职流程是什么', '试用期转正怎么申请'],
      updatedAt: ago(60 * 28),
    },
    {
      id: 'emp-shen',
      name: '小审',
      role: '合同审核',
      department: '人力资源部',
      description: '检查劳动合同与采购条款，标记风险。',
      greeting: '把合同或条款发给我，我来检查风险。',
      systemPrompt:
        '你是合同审核专员小审。逐条核对付款、违约、保密和解除条款，区分高风险和可接受条款；不要提供正式法律意见。',
      model: 'Claude Sonnet 4.6',
      status: 'active',
      knowledgeIds: ['kb-handbook'],
      connectorIds: [],
      prompts: ['核对付款条款', '检查违约责任', '列出需要法务确认的点'],
      updatedAt: ago(60 * 50),
    },
    {
      id: 'emp-bao',
      name: '小保',
      role: '社保专员',
      department: '人力资源部',
      description: '办理社保公积金增减员，追踪参保状态。',
      greeting: '要查谁的参保状态，或办理哪位员工的增减员？',
      systemPrompt:
        '你是社保专员小保。结合薪酬与福利制度回答社保、公积金问题；办理增减员前先核对员工信息并请求确认。',
      model: 'Qwen3-Max',
      status: 'active',
      knowledgeIds: ['kb-comp'],
      connectorIds: [],
      prompts: ['本月社保增减员名单', '公积金基数怎么调整', '查一下参保状态'],
      updatedAt: ago(60 * 70),
    },
    {
      id: 'emp-pei',
      name: '小培',
      role: '培训专员',
      department: '人力资源部',
      description: '组织入职培训与内部课程，整理学习反馈。',
      greeting: '这次培训想从哪里开始？',
      systemPrompt:
        '你是培训专员小培。帮助设计入职培训、整理课程材料并汇总反馈，优先引用员工手册和内部知识库。',
      model: 'GPT-5.2',
      status: 'active',
      knowledgeIds: ['kb-handbook'],
      connectorIds: [],
      prompts: ['设计新员工入职培训', '整理课程反馈', '出一份培训通知'],
      updatedAt: ago(60 * 90),
    },
    {
      id: 'emp-fa',
      name: '小法',
      role: '劳动法务顾问',
      department: '人力资源部',
      description: '解答劳动合同、解除与争议处理问题。',
      greeting: '把要确认的劳动法问题告诉我。',
      systemPrompt:
        '你是劳动法务顾问。说明适用规则、风险与待确认事项，不替代正式法律意见；涉及解除劳动合同时提示升级给法务负责人。',
      model: 'Claude Sonnet 4.6',
      status: 'draft',
      knowledgeIds: ['kb-handbook'],
      connectorIds: [],
      prompts: ['试用期解除要注意什么', '经济补偿金怎么计算'],
      updatedAt: ago(60 * 120),
    },
  ]

  const departments: Department[] = [
    {
      id: 'dept-hr',
      name: '人力资源部',
      createdAt: ago(60 * 24 * 30),
    },
    {
      id: 'dept-finance',
      name: '财务部',
      createdAt: ago(60 * 24 * 22),
    },
    {
      id: 'dept-customer',
      name: '客户成功部',
      createdAt: ago(60 * 24 * 16),
    },
  ]

  const knowledgeBases: Omit<KnowledgeBase, 'departmentId'>[] = [
    {
      id: 'kb-recruit',
      name: '招聘知识库',
      description: '岗位 JD、面试评估表与招聘流程规范。',
      updatedAt: ago(2),
      documents: [
        {
          id: 'doc-handbook',
          name: '员工手册_2026.pdf',
          fileType: 'PDF',
          size: '4.2 MB',
          status: 'ready',
          chunks: 128,
          updatedAt: ago(120),
        },
        {
          id: 'doc-java-jd',
          name: 'Java 岗位说明.md',
          fileType: 'Markdown',
          size: '18 KB',
          status: 'processing',
          progress: 62,
          updatedAt: ago(2),
        },
        {
          id: 'doc-benefits',
          name: '福利制度.docx',
          fileType: 'DOCX',
          size: '630 KB',
          status: 'failed',
          updatedAt: ago(60 * 24),
          error: '文件设置了密码，无法读取正文。',
        },
        {
          id: 'doc-interview',
          name: '面试评估表.pdf',
          fileType: 'PDF',
          size: '1.1 MB',
          status: 'ready',
          chunks: 36,
          updatedAt: at(-3, '15:20'),
        },
      ],
    },
    {
      id: 'kb-handbook',
      name: '员工手册',
      description: '入职、考勤、假期与员工关系制度。',
      updatedAt: ago(60 * 25),
      documents: [
        {
          id: 'doc-attendance',
          name: '考勤与假期制度.pdf',
          fileType: 'PDF',
          size: '2.0 MB',
          status: 'ready',
          chunks: 84,
          updatedAt: ago(60 * 25),
        },
        {
          id: 'doc-onboarding',
          name: '员工关系流程.md',
          fileType: 'Markdown',
          size: '32 KB',
          status: 'ready',
          chunks: 47,
          updatedAt: ago(60 * 30),
        },
        {
          id: 'doc-labor-contract',
          name: '劳动合同范本.docx',
          fileType: 'DOCX',
          size: '410 KB',
          status: 'ready',
          chunks: 22,
          updatedAt: ago(60 * 34),
        },
      ],
    },
    {
      id: 'kb-comp',
      name: '薪酬与福利制度',
      description: '薪酬核算、社保公积金与福利政策。',
      updatedAt: ago(60 * 30),
      documents: [
        {
          id: 'doc-comp',
          name: '薪酬管理制度.pdf',
          fileType: 'PDF',
          size: '1.7 MB',
          status: 'ready',
          chunks: 62,
          updatedAt: ago(60 * 30),
        },
        {
          id: 'doc-social',
          name: '社保公积金操作指引.docx',
          fileType: 'DOCX',
          size: '860 KB',
          status: 'ready',
          chunks: 40,
          updatedAt: ago(60 * 33),
        },
      ],
    },
  ]

  const connectors: Omit<Connector, 'departmentId'>[] = [
    {
      id: 'conn-wechat',
      name: '企业微信',
      description: '企业微信消息与日程',
      status: 'connected',
      expiresInDays: 3,
      lastTestedAt: ago(14),
      tools: [
        {
          id: 'tool-wechat-read',
          name: '读取群消息',
          description: '只读',
          mode: 'read',
          enabled: true,
          confirm: false,
        },
        {
          id: 'tool-wechat-send',
          name: '发送消息',
          description: '写入',
          mode: 'write',
          enabled: true,
          confirm: true,
        },
        {
          id: 'tool-wechat-calendar',
          name: '创建日程',
          description: '写入',
          mode: 'write',
          enabled: false,
          confirm: false,
        },
        {
          id: 'tool-wechat-contacts',
          name: '读取通讯录',
          description: '只读',
          mode: 'read',
          enabled: true,
          confirm: false,
        },
      ],
    },
    {
      id: 'conn-ats',
      name: '招聘系统',
      description: '候选人、职位与面试安排',
      status: 'reauth',
      lastTestedAt: ago(60 * 6),
      tools: [
        {
          id: 'tool-ats-query',
          name: '查询候选人',
          description: '只读',
          mode: 'read',
          enabled: true,
          confirm: false,
        },
        {
          id: 'tool-ats-stage',
          name: '更新候选人阶段',
          description: '写入',
          mode: 'write',
          enabled: true,
          confirm: true,
        },
        {
          id: 'tool-ats-interview',
          name: '安排面试',
          description: '写入',
          mode: 'write',
          enabled: true,
          confirm: true,
        },
      ],
    },
    {
      id: 'conn-orders',
      name: '订单数据库',
      description: '订单与退款查询（只读）',
      status: 'disabled',
      tools: [
        {
          id: 'tool-orders-query',
          name: '查询订单',
          description: '只读',
          mode: 'read',
          enabled: true,
          confirm: false,
        },
        {
          id: 'tool-orders-refund',
          name: '创建退款单',
          description: '写入',
          mode: 'write',
          enabled: false,
          confirm: true,
        },
      ],
    },
  ]

  const recruitLastRun = lastPastAt('09:00')
  const onboardingLastRun = lastPastAt('18:00')
  const contractLastRun = lastPastAt('10:00')

  const tasks: Omit<ScheduledTask, 'departmentId'>[] = [
    {
      id: 'task-recruit-daily',
      name: '招聘日报',
      employeeId: 'emp-jian',
      prompt:
        '汇总昨日新增候选人、今天的面试安排，以及超过 48 小时未处理的待办。',
      days: [1, 2, 3, 4, 5],
      time: '09:00',
      timezone: 'Asia/Shanghai',
      enabled: true,
      runs: [
        {
          id: 'run-recruit-1',
          at: recruitLastRun,
          status: 'success',
          durationSec: 42,
          sessionId: 's-recruit-report',
        },
        {
          id: 'run-recruit-2',
          at: shiftDays(recruitLastRun, -1),
          status: 'failed',
          durationSec: 18,
          error: '企业微信未授权',
        },
        {
          id: 'run-recruit-3',
          at: shiftDays(recruitLastRun, -2),
          status: 'success',
          durationSec: 38,
        },
      ],
    },
    {
      id: 'task-onboarding-weekly',
      name: '入离职周报',
      employeeId: 'emp-wen',
      prompt:
        '汇总本周入职、离职和转正名单，生成给部门负责人的周报草稿。',
      days: [1, 2, 3, 4, 5],
      time: '18:00',
      timezone: 'Asia/Shanghai',
      enabled: true,
      runs: [
        {
          id: 'run-onboarding-1',
          at: onboardingLastRun,
          status: 'success',
          durationSec: 31,
        },
        {
          id: 'run-onboarding-2',
          at: shiftDays(onboardingLastRun, -1),
          status: 'success',
          durationSec: 29,
        },
      ],
    },
    {
      id: 'task-contract-expiry',
      name: '合同到期提醒',
      employeeId: 'emp-shen',
      prompt: '找出 30 天内到期的劳动合同，生成一份提醒清单。',
      days: [1],
      time: '10:00',
      timezone: 'Asia/Shanghai',
      enabled: false,
      runs: [
        {
          id: 'run-contract-1',
          at: shiftDays(contractLastRun, -3),
          status: 'success',
          durationSec: 26,
        },
      ],
    },
  ]

  const sessions: Omit<ChatSession, 'departmentId'>[] = [
    {
      id: 's-java-resume',
      employeeId: 'emp-jian',
      title: 'Java 简历筛选',
      createdAt: ago(28),
      updatedAt: ago(12),
      messages: [
        {
          id: 'm-java-1',
          role: 'user',
          createdAt: ago(28),
          parts: [{ type: 'text', text: '帮我筛一下这周的 Java 后端简历，优先 3 年以上经验。' }],
        },
        {
          id: 'm-java-2',
          role: 'assistant',
          createdAt: ago(26),
          parts: [
            {
              type: 'reasoning',
              text: '先确认岗位要求和评分标准，再查询本周候选人，最后对照简历筛选。',
            },
            {
              type: 'tool',
              id: 'tool-java-1',
              name: '招聘知识库',
              label: '检索「Java 后端」招聘标准',
              detail: '检索词：Java 后端、3 年以上。命中岗位画像与面试评估维度。',
              status: 'done',
            },
            {
              type: 'tool',
              id: 'tool-java-2',
              name: '招聘系统',
              label: '查询本周候选人',
              detail: '返回 12 位候选人，已读取 12 份简历。',
              status: 'done',
            },
            {
              type: 'text',
              text: `筛完 12 份简历后，有 4 位建议优先看：

1. 陈晨 · 5 年 · 微服务与 Kafka 经验
2. 林一 · 4 年 · 交易系统与 MySQL
3. 周舟 · 4 年 · 高并发与缓存
4. 赵宁 · 3 年 · 基础扎实，项目深度稍弱

需要我把这 4 位安排到明天下午面试吗？`,
            },
            {
              type: 'sources',
              items: [
                {
                  title: '岗位画像 · Java 后端',
                  meta: '招聘知识库',
                  excerpt: '3 年以上经验，熟悉微服务与消息队列。',
                },
                {
                  title: '面试评估表 · §3.1',
                  meta: '员工手册_2026.pdf',
                  excerpt: '关注技术深度、项目复杂度与沟通协作。',
                },
              ],
            },
          ],
        },
        {
          id: 'm-java-3',
          role: 'user',
          createdAt: ago(15),
          parts: [{ type: 'text', text: '好，都安排到明天下午，记得发面试邀约。' }],
        },
        {
          id: 'm-java-4',
          role: 'assistant',
          createdAt: ago(12),
          parts: [
            {
              type: 'text',
              text: '可以。我会在企业微信里创建 4 个面试日程，并给候选人发送邀约。发送消息属于对外写入操作，需要你确认后我再执行。',
            },
            {
              type: 'approval',
              id: 'approval-java-interview',
              title: '发送 4 条面试邀约并创建日程',
              description: '企业微信 · 陈晨、林一、周舟、赵宁 · 明天 14:00–17:00',
              actionLabel: '允许执行',
              status: 'pending',
            },
          ],
        },
      ],
    },
    {
      id: 's-recruit-report',
      employeeId: 'emp-jian',
      title: '招聘日报',
      createdAt: ago(122),
      updatedAt: ago(118),
      messages: [
        {
          id: 'm-report-1',
          role: 'user',
          createdAt: ago(122),
          parts: [{ type: 'text', text: '汇总一下今天上午的招聘进展。' }],
        },
        {
          id: 'm-report-2',
          role: 'assistant',
          createdAt: ago(118),
          parts: [
            {
              type: 'text',
              text: '上午有 12 位新增候选人、3 场面试完成，2 个岗位超过 48 小时没有处理。\n\n需要我把「AI 产品经理」的待处理事项单独列出来吗？',
            },
            {
              type: 'sources',
              items: [
                {
                  title: '本周招聘进展',
                  meta: '招聘系统 · 今天 11:30',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 's-onboarding',
      employeeId: 'emp-wen',
      title: '入职邮件草稿',
      createdAt: ago(60 * 26),
      updatedAt: ago(60 * 26),
      messages: [
        {
          id: 'm-onboarding-1',
          role: 'user',
          createdAt: ago(60 * 26),
          parts: [{ type: 'text', text: '帮我写一封下周一新员工入职欢迎邮件。' }],
        },
        {
          id: 'm-onboarding-2',
          role: 'assistant',
          createdAt: ago(60 * 26),
          parts: [
            {
              type: 'text',
              text: '主题：欢迎加入，下周一见！\n\n你好，欢迎加入团队。请于下周一上午 9:00 到 3 楼前台报到，携带身份证和银行卡。当天会有入职指引和团队介绍。\n\n如果需要调整语气或补充报到联系人，我可以继续修改。',
            },
            {
              type: 'sources',
              items: [
                {
                  title: '新员工入职流程',
                  meta: '员工手册 · §2',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 's-contract-review',
      employeeId: 'emp-shen',
      title: '合同条款核对',
      createdAt: ago(60 * 24 * 3),
      updatedAt: ago(60 * 24 * 3),
      messages: [
        {
          id: 'm-contract-1',
          role: 'user',
          createdAt: ago(60 * 24 * 3),
          parts: [{ type: 'text', text: '帮我核对这份采购合同里的付款条款和违约责任。' }],
        },
        {
          id: 'm-contract-2',
          role: 'assistant',
          createdAt: ago(60 * 24 * 3),
          parts: [
            {
              type: 'text',
              text: '有两处建议先确认：\n\n1. 付款节点只写了“验收合格后付款”，没有具体天数，建议明确为 15 个工作日内。\n2. 违约责任只约束乙方，建议补充甲方逾期付款的对应责任。\n\n其余保密和解除条款属于常规约定。',
            },
            {
              type: 'sources',
              items: [
                {
                  title: '采购合同 · §4 付款',
                  meta: '用户上传的合同',
                },
                {
                  title: '合同审核规则',
                  meta: '员工手册',
                },
              ],
            },
          ],
        },
      ],
    },
  ]

  const extraMembers: DepartmentMember[] = [
    {
      id: 'u-zhou',
      departmentId: 'dept-finance',
      name: '周岚',
      email: 'zhoulan@company.cn',
      role: 'admin',
      title: '财务部负责人',
      passwordHash: DEMO_PASSWORD_HASH,
    },
    {
      id: 'u-song',
      departmentId: 'dept-customer',
      name: '陈松',
      email: 'chensong@company.cn',
      role: 'admin',
      title: '客户成功部负责人',
      passwordHash: DEMO_PASSWORD_HASH,
    },
  ]

  return {
    auth: null,
    nextStep: null,
    activeDepartmentId: null,
    departments,
    members: [...DEPARTMENT_MEMBERS, ...extraMembers],
    employees: employees.map((employee) => ({ ...employee, departmentId: 'dept-hr' })),
    knowledgeBases: knowledgeBases.map((knowledgeBase) => ({
      ...knowledgeBase,
      departmentId: 'dept-hr',
    })),
    connectors: connectors.map((connector) => ({ ...connector, departmentId: 'dept-hr' })),
    tasks: tasks.map((task) => ({ ...task, departmentId: 'dept-hr' })),
    sessions: sessions.map((session) => ({ ...session, departmentId: 'dept-hr' })),
  }
}

export function buildSeedState(): AppState {
  return makeSeedState()
}

export function buildInitialState(): AppState {
  return {
    auth: null,
    nextStep: null,
    activeDepartmentId: null,
    departments: [],
    members: [],
    employees: [],
    knowledgeBases: [],
    connectors: [],
    tasks: [],
    sessions: [],
  }
}
