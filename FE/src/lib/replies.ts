import type { ChatMessage, Employee, MessagePart, SourceItem } from '../types'
import { newId } from './utils'

export function createUserMessage(text: string): ChatMessage {
  return {
    id: newId('msg'),
    role: 'user',
    createdAt: new Date().toISOString(),
    parts: [{ type: 'text', text }],
  }
}

export function createAssistantReply(
  prompt: string,
  employee: Employee,
  knowledgeNames: string[],
): ChatMessage {
  const normalized = prompt.toLowerCase()
  const knowledgeName = knowledgeNames[0] ?? '知识库'
  const parts: MessagePart[] = []
  const sources: SourceItem[] = []

  if (/(你好|您好|hi|hello)/i.test(prompt) && prompt.trim().length < 16) {
    parts.push({
      type: 'text',
      text: `你好，我是${employee.role}${employee.name}。${employee.description}\n\n你可以直接告诉我任务、目标或需要整理的材料。涉及外部系统写入前，我会先请你确认。`,
    })
  } else if (/(面试题|面试题目|出题|题目)/.test(normalized)) {
    parts.push(
      {
        type: 'reasoning',
        text: '先确认岗位要求和评分维度，再按由浅到深的方式出题。',
      },
      {
        type: 'tool',
        id: newId('tool'),
        name: knowledgeName,
        label: '检索岗位要求与面试评估维度',
        detail: '命中岗位画像、面试评估表和技术能力维度。',
        status: 'done',
      },
      {
        type: 'text',
        text: `按岗位要求，可以先准备这 8 道题：

1. 介绍一下你做过的最复杂的后端项目，以及你的职责。
2. 你们为什么选择微服务？服务边界是怎么划分的？
3. 遇到消息重复消费时，你怎么保证幂等？
4. 慢 SQL 排查通常从哪里开始？
5. 你如何设计一个高并发的缓存方案？
6. 描述一次线上故障，以及你如何复盘。
7. 如果让你重新设计一个旧系统，你会先改什么？
8. 你最近在技术上投入最多的一件事是什么？

需要我按初级 / 中级 / 高级再拆成三套，并附评分参考吗？`,
      },
    )
    sources.push(
      {
        title: '岗位画像 · Java 后端',
        meta: knowledgeName,
        excerpt: '3 年以上经验，熟悉微服务与消息队列。',
      },
      {
        title: '面试评估表 · §3.1',
        meta: '员工手册_2026.pdf',
        excerpt: '关注技术深度、项目复杂度与沟通协作。',
      },
    )
  } else if (/(简历|候选人|筛[选一]|筛选)/.test(normalized)) {
    parts.push(
      {
        type: 'reasoning',
        text: '先确认岗位要求与评分标准，再查询候选人列表并对照简历筛选。',
      },
      {
        type: 'tool',
        id: newId('tool'),
        name: knowledgeName,
        label: '检索岗位画像与评分标准',
        detail: '命中岗位画像、技术能力和面试评估维度。',
        status: 'done',
      },
      {
        type: 'tool',
        id: newId('tool'),
        name: '招聘系统',
        label: '查询本周候选人',
        detail: '已读取候选人列表与对应简历。',
        status: 'done',
      },
      {
        type: 'text',
        text: `我先按你的条件筛了一轮，建议优先看这 4 位：

1. 陈晨 · 5 年 · 微服务与 Kafka 经验
2. 林一 · 4 年 · 交易系统与 MySQL
3. 周舟 · 4 年 · 高并发与缓存
4. 赵宁 · 3 年 · 基础扎实，项目深度稍弱

如果你愿意，我可以继续把这 4 位的亮点和风险点逐条列出来。`,
      },
    )
    sources.push(
      {
        title: '岗位画像 · Java 后端',
        meta: knowledgeName,
        excerpt: '3 年以上经验，熟悉微服务与消息队列。',
      },
      {
        title: '面试评估表 · §3.1',
        meta: '员工手册_2026.pdf',
        excerpt: '关注技术深度、项目复杂度与沟通协作。',
      },
    )
  } else if (/(汇总|周报|日报|报告|反馈)/.test(normalized)) {
    parts.push(
      {
        type: 'reasoning',
        text: '先确定统计范围，再把结果整理成可以直接阅读的摘要。',
      },
      {
        type: 'tool',
        id: newId('tool'),
        name: '招聘系统',
        label: '读取本周新增与面试记录',
        detail: '已汇总新增候选人、面试安排和超时未处理事项。',
        status: 'done',
      },
      {
        type: 'text',
        text: `已按本周范围汇总：

- 新增候选人：12 位
- 完成面试：3 场
- 待安排面试：5 位
- 超过 48 小时未处理：2 个岗位

其中有 2 个岗位需要今天跟进。如果你告诉我收件人和语气，我可以继续整理成周报。`,
      },
    )
    sources.push({
      title: '本周招聘进展',
      meta: '招聘系统',
    })
  } else {
    parts.push({
      type: 'text',
      text: `收到。我会按「${employee.role}」的职责来处理这件事。

如果方便，请补充对象、时间范围或期望的输出格式。涉及外部系统写入时，我会先发给你确认。`,
    })
  }

  if (
    /(发送|发消息|发邮件|邀约|安排.*面试|创建.*日程|修改.*系统|更新.*系统|写入|提交)/.test(
      normalized,
    ) &&
    !/(怎么|如何|为什么|是否|吗[？?]?$)/.test(normalized)
  ) {
    parts.push({
      type: 'approval',
      id: newId('approval'),
      title: '确认执行外部操作',
      description: `将根据你的要求操作：${prompt.trim().slice(0, 78)}${prompt.trim().length > 78 ? '…' : ''}`,
      actionLabel: '允许执行',
      status: 'pending',
    })
  }

  if (sources.length > 0) parts.push({ type: 'sources', items: sources })

  return {
    id: newId('msg'),
    role: 'assistant',
    createdAt: new Date().toISOString(),
    parts,
  }
}
