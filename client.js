window.__ModuleLoader__.load({
  id: 'dsh-ux-blueprinting',
  factory(require) {
    const { createElement: h, Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } = require('react')

    const id = 'ux-blueprinting'
    const endpoint = '/api/ux-blueprinting/workbench'
    const STORAGE_KEY = 'uxbp:workbench:v2'
    const NS = 'ux-blueprinting'
    const assistantIconPath = 'M12 2.5 14.6 9.4l6.9 2.6-6.9 2.6-2.6 6.9-2.6-6.9L2.5 12l6.9-2.6L12 2.5Z'
    const detailExtensions = {
      'problem-framing': {
        copy: [
          ['手上有明确的问题或证据，想决定先解决什么、选哪种方案时使用。', 'Use it when there is a concrete problem or evidence and you need to choose what to solve and how.'],
          ['提供问题现状、影响范围和业务约束。有正式分析或候选根因时，可以一并提供。', 'Provide the problem, its impact and business constraints. Include any formal analysis or candidate root causes.'],
          ['一份明确的问题定义和方案比较，包含推荐方向、选择依据和待验证事项。', 'Get a problem definition and compared options, with a recommended direction, rationale and open questions.'],
        ],
        before: [['root-cause-synthesis', '核对已放行的\n候选根因与依据。', 'Review the cleared candidate causes and their evidence.']],
        after: [
          ['stories', '把推荐方向\n拆成可验收的任务。', 'Break the direction into tasks with acceptance criteria.', 'skillFlowPrimary'],
          ['journey-analysis', '看清方向会影响\n哪些阶段和触点。', 'Identify the stages and touchpoints affected.'],
          ['uxs', '把策略细化成\n具体的交互方向。', 'Turn the strategy into an interaction direction.'],
        ],
      },
      stories: {
        copy: [
          ['已有方案方向，想把它拆成用户实际要做的一项项任务时使用。', 'Use it to break an agreed direction into concrete user tasks.'],
          ['提供已确认的策略或业务方案，以及目标角色、场景和约束。', 'Provide the confirmed strategy or business solution, plus roles, scenarios and constraints.'],
          ['一组用户故事，写清每个角色要做什么、为何要做，以及怎样算完成。', 'Get user stories with each role’s goals, motivation and acceptance criteria.'],
        ],
        before: [
          ['problem-framing', '先明确问题\n和推荐的业务方案。', 'Define the problem and choose a business solution.'],
          ['uxs', '先明确交互方向\n和优先解决的问题。', 'Clarify the interaction direction and its priorities.'],
        ],
        after: [
          ['journey-analysis', '把故事串到\n完整的任务旅程。', 'Place the stories in an end-to-end journey.', 'skillFlowPrimary'],
          ['page-spec', '把任务和验收条件\n转成页面与规则。', 'Turn tasks and acceptance criteria into pages and rules.'],
        ],
      },
      'journey-analysis': {
        copy: [
          ['想看清一个角色从开始到完成任务会经历什么、在哪些地方容易卡住时使用。', 'Use it to understand how a role completes a task and where they get stuck.'],
          ['提供目标角色、任务、起止点和已知触点。可附上用户故事、策略或观察记录。', 'Provide the role, task boundaries and known touchpoints. Include stories, strategy or observations if available.'],
          ['一份按阶段整理的旅程图，标出行动、触点、痛点、流失风险和改善机会。', 'Get a staged journey with actions, touchpoints, pain points, drop-off risks and opportunities.'],
        ],
        before: [
          ['stories', '先拆清角色\n要完成的任务。', 'Define the tasks each role needs to complete.'],
          ['uxs', '先对齐优先改善\n的体验方向。', 'Agree which experience outcomes to improve.'],
          ['problem-framing', '先明确问题\n和选定的业务方案。', 'Define the problem and chosen business solution.'],
        ],
        after: [['page-spec', '把关键触点\n落实为页面流转。', 'Turn key touchpoints into page flows.', 'skillFlowPrimary']],
      },
      'ux-proto-g': {
        copy: [
          ['已有设计说明，想把页面和关键操作做成可以点击演示的原型时使用。', 'Use it to turn a design specification into a clickable prototype.'],
          ['在当前任务登记正式页面规格，写清要生成的页面、流程和状态。', 'Register the formal page specification for the task, including its pages, flows and states.'],
          ['一份可交互的 React 原型，以及可打开的预览和构建结果。', 'Get an interactive React prototype, a preview and the build result.'],
        ],
        before: [['page-spec', '先登记本任务\n的正式页面规格。', 'Register this task’s formal page specification first.', 'skillFlowRequired']],
        after: [['experience-heuristic-analysis', '用原型走查\n关键操作与反馈。', 'Review key actions and feedback in the prototype.', 'skillFlowReview']],
      },
      'solution-swimlane': {
        copy: [
          ['要讲清不同角色各做什么、业务在哪一步交接时使用。', 'Use it to explain each role’s responsibilities and where handoffs happen.'],
          ['提供正式页面规格，写清角色、业务动作、系统处理和异常分支。', 'Provide the formal page specification with roles, actions, system behavior and exceptions.'],
          ['一张可单独打开的 HTML 泳道图，能看到角色职责、交接、异常与恢复。', 'Get a standalone HTML swimlane covering responsibilities, handoffs, exceptions and recovery.'],
        ],
        before: [['page-spec', '先准备页面规格\n里的角色和流程。', 'Prepare the roles and flows in the page specification.', 'skillFlowRequired']],
      },
      'objective-data-analysis': {
        copy: [
          ['想用真实行为数据看功能用了多少、用户在哪一步流失或报错时使用。', 'Use it to measure adoption, drop-off or errors from observed behavior.'],
          ['提供本次要分析的埋点、日志或任务明细，并说明时间范围、样本和指标口径。', 'Provide events, logs or task records, with the time range, sample and metric definitions.'],
          ['一份可追溯的客观分析报告，写清指标、漏斗或路径中的发现和数据限制。', 'Get a traceable report of metric, funnel or path findings and data limitations.'],
        ],
        before: [['journey-metrics', '先对齐埋点\n和指标怎么计算。', 'Align event and metric definitions first.']],
        after: [
          ['evidence-govern', '核对证据\n能支持哪些判断。', 'Check what the objective evidence can support.', 'skillFlowPrimary'],
          ['data-visualization', '把已确认的趋势\n或漏斗画出来。', 'Visualize confirmed trends or funnels.'],
          ['evidence-archive', '按授权保存\n有长期价值的证据。', 'Archive valuable evidence when authorized.'],
        ],
      },
      'subjective-feedback-analysis': {
        copy: [
          ['想从用户的工单、访谈或评论中找出反复提到的问题时使用。', 'Use it to find recurring issues in tickets, interviews or reviews.'],
          ['提供明确范围内的原始反馈，并注明来源、时间和可用的样本背景。', 'Provide feedback within a defined scope, with sources, dates and sample context.'],
          ['一份脱敏反馈报告，归纳主题、情绪、紧急程度和仍要验证的线索。', 'Get a de-identified report covering themes, sentiment, urgency and signals to verify.'],
        ],
        after: [
          ['evidence-govern', '把反馈线索\n与其他证据核对。', 'Reconcile feedback signals with other evidence.', 'skillFlowPrimary'],
          ['business-impact', '评估已确认问题\n影响哪些用户。', 'Assess who is affected by the confirmed issue.'],
          ['data-visualization', '展示反馈主题\n和样本内差异。', 'Present themes and differences within the sample.'],
        ],
      },
      'experience-heuristic-analysis': {
        copy: [
          ['想逐页或按流程找出体验风险，或检查改版是否还存在旧问题时使用。', 'Use it to find usability risks in screens or flows, or revisit them after a redesign.'],
          ['提供截图、原型、页面或流程，圈定走查范围和重点任务。', 'Provide screenshots, a prototype, pages or flows and identify the tasks to review.'],
          ['一份走查报告，写清风险所在、如何观察到，以及会影响哪一步操作。', 'Get a review report documenting the risks, evidence and affected actions.'],
        ],
        before: [['page-spec', '用设计说明\n对照目标流程。', 'Use the specification to compare against the intended flow.']],
        after: [
          ['evidence-govern', '把走查发现\n纳入证据核对。', 'Bring review findings into evidence governance.', 'skillFlowPrimary'],
          ['data-visualization', '图示风险集中\n在哪些页面。', 'Show which pages contain the most relevant risks.'],
        ],
      },
      'evidence-govern': {
        copy: [
          ['已经有分析或走查结论，需要核对证据能支持什么判断时使用。', 'Use it to check what existing analytical or usability evidence can support.'],
          ['提供客观分析、主观反馈或走查的正式结论。有回检变化或人工决定时也一并提供。', 'Provide formal evidence from behavior, feedback or usability reviews, plus recheck findings or review decisions if available.'],
          ['一份核对后的证据清单，说明来源、冲突、适用范围和允许交给谁继续用。', 'Get reconciled evidence, documented conflicts, scope and handoff decisions.'],
        ],
        before: [
          ['objective-data-analysis', '提供正式的\n行为数据发现。', 'Bring formal behavior findings.'],
          ['subjective-feedback-analysis', '提供已脱敏\n的反馈结论。', 'Bring de-identified feedback findings.'],
          ['experience-heuristic-analysis', '提供可追溯\n的走查发现。', 'Bring traceable usability findings.'],
        ],
        after: [
          ['root-cause-synthesis', '证据获准后\n再综合候选根因。', 'Synthesize candidate causes after clearance.', 'skillFlowPrimary'],
          ['business-impact', '用放行证据\n评估影响与损失。', 'Assess impact and loss using cleared evidence.'],
          ['evidence-archive', '把获准保留\n的证据长期保存。', 'Retain authorized evidence for future review.'],
        ],
      },
      'root-cause-synthesis': {
        copy: [
          ['证据已审核放行，想推断为什么会发生问题，以及接下来怎么验证时使用。', 'Use it after evidence clearance to infer candidate causes and how to test them.'],
          ['提供已放行给本技能的证据、适用情境和限制。', 'Provide evidence cleared for this skill, together with its context and limits.'],
          ['一份候选根因结论，说明发生机制、证据强度、反例和验证假设。', 'Get candidate causes with mechanisms, confidence, counterevidence and testable hypotheses.'],
        ],
        before: [['evidence-govern', '先确认这批证据\n已获准用于根因分析。', 'Confirm clearance for root-cause synthesis.', 'skillFlowRequired']],
        after: [
          ['problem-framing', '方向就绪后\n比较业务方案。', 'Compare business options once the direction is ready.', 'skillFlowPrimary'],
          ['outcome-validation-recheck', '方案批准后\n验证实际效果。', 'Validate outcomes after the intervention is approved.'],
          ['data-visualization', '把已确认的\n证据关系画出来。', 'Visualize the supported evidence relationships.'],
        ],
      },
      'business-impact': {
        copy: [
          ['想判断问题值不值得优先处理，或比较具体方案的收益和投入时使用。', 'Use it to prioritize an issue or compare a concrete option’s benefits and costs.'],
          ['提供可信的问题或根因结论。评估方案时再提供方案、投入和预计收益依据。', 'Provide supported problem or cause findings. For a solution, include its scope, cost and benefit assumptions.'],
          ['一份影响和价值评估，区分已知损失、预测收益和验证后能确认的收益。', 'Get an impact assessment that distinguishes known loss, forecast benefit and verified benefit.'],
        ],
        before: [
          ['evidence-govern', '先确认哪些证据\n可以支持业务判断。', 'Identify evidence suitable for assessing impact.'],
          ['root-cause-synthesis', '补充影响范围\n和原因假设。', 'Add scope and candidate cause hypotheses.'],
        ],
        after: [
          ['outcome-validation-recheck', '有上线数据后\n核对预估收益。', 'Check expected benefits against rollout data.'],
          ['data-visualization', '展示影响范围\n和收益估算。', 'Present the affected scope and benefit estimates.'],
        ],
      },
      'outcome-validation-recheck': {
        copy: [
          ['要上线前检查验证准备度，或上线后判断是否真的改善、有没有副作用时使用。', 'Use it to check validation readiness before launch or assess results and side effects afterwards.'],
          ['提供正式候选根因、已批准方案，并附上对应阶段的基线、试点或上线数据。', 'Provide formal candidate causes, the approved intervention and available baseline, pilot or rollout evidence.'],
          ['一份回检结论，区分实际改善、能否归因、潜在伤害和需要继续观察的指标。', 'Get findings on improvement, attribution, possible harm and follow-up measures.'],
        ],
        before: [['root-cause-synthesis', '先明确根因假设\n和验证目标。', 'Define the cause hypotheses and validation goals.', 'skillFlowRequired']],
        after: [
          ['evidence-govern', '带回新证据\n更新证据链。', 'Feed new findings back into evidence governance.', 'skillFlowPrimary'],
          ['business-impact', '使用获准结论\n重估实际价值。', 'Use cleared findings to reassess realized value.'],
          ['evidence-archive', '按授权保留\n本次回检结论。', 'Archive the recheck findings when authorized.'],
        ],
      },
      'evidence-archive': {
        copy: [
          ['需要长期留存一份正式证据或结论，方便之后查找和复核时使用。', 'Use it to preserve formal evidence for long-term lookup or review.'],
          ['提供明确要留存的材料，并说明留存授权、范围和脱敏要求。', 'Specify the material, retention approval, scope and redaction requirements.'],
          ['一份最小的不可变快照和可追溯记录，保留以后复核所需的信息。', 'Get a minimal immutable snapshot and a traceable record for future review.'],
        ],
        before: [
          ['evidence-govern', '先核对证据\n的归档范围。', 'Confirm what evidence is approved for retention.'],
          ['root-cause-synthesis', '归档获准留存\n的候选根因。', 'Identify candidate causes approved for retention.'],
          ['outcome-validation-recheck', '归档获准留存\n的回检结论。', 'Identify recheck findings approved for retention.'],
        ],
      },
      'knowledge-wiki': {
        copy: [
          ['需要查清业务规则、字段和权限，或希望把已有资料整理成团队知识时使用。', 'Use it to look up business rules, fields and permissions, or organize material into team knowledge.'],
          ['直接提问，或给出需要整理的需求、文档、会议记录和其他材料。涉及入库时说明保存意图。', 'Ask a question or provide requirements, documents, notes or other material. State if it should be saved.'],
          ['可以得到带出处的问答、待确认的知识候选，或按确认结果维护的知识条目。', 'Get sourced answers, knowledge candidates for review or maintained entries after confirmation.'],
        ],
        support: [
          ['需求与设计', 'Requirements and design', '查现有规则、字段、权限和设计规范。', 'Look up existing rules, fields, permissions and design standards.', ['prd-review', 'uxs', 'page-spec']],
          ['分析与证据', 'Analysis and evidence', '补业务背景，整理需要单独确认的知识线索。', 'Find business context and organize knowledge candidates for separate review.', ['subjective-feedback-analysis', 'evidence-govern']],
        ],
      },
      'data-visualization': {
        copy: [
          ['已经有可信结论或整理好的数据，想把趋势、差异或关系讲清楚时使用。', 'Use it to communicate trends, differences or relationships from trusted findings or prepared data.'],
          ['提供正式结论或本人整理的数据，并说明口径、对比范围和希望读者看懂什么。', 'Provide formal findings or prepared data, with definitions, comparison scope and the message to convey.'],
          ['一份图表规格、关系图说明或可视化报告，图中的信息可以追溯到原材料。', 'Get traceable chart specifications, relationship diagrams or a visual report.'],
        ],
        support: [
          ['分析发现', 'Analysis findings', '呈现指标、反馈主题和界面风险。', 'Show metrics, feedback themes and interface risks.', ['objective-data-analysis', 'subjective-feedback-analysis', 'experience-heuristic-analysis']],
          ['证据与方案', 'Evidence and options', '表达证据之间的关系及方案的影响范围。', 'Present evidence relationships and the scope of a solution’s impact.', ['evidence-govern', 'root-cause-synthesis', 'problem-framing', 'page-spec']],
          ['业务价值与效果', 'Value and outcomes', '展示影响、价值比较与回检变化。', 'Show impact, value comparisons and changes found during rechecks.', ['business-impact', 'outcome-validation-recheck']],
        ],
      },
    }
    const skillDetails = {
      'prd-review': ['prdWhen', 'prdInput', 'prdOutput'],
      'page-spec': ['pageSpecWhen', 'pageSpecInput', 'pageSpecOutput'],
      uxs: ['uxsWhen', 'uxsInput', 'uxsOutput'],
      ...Object.fromEntries(Object.entries(detailExtensions).map(([id, detail]) =>
        [id, detail.copy.map((_, index) => `${id}.detail.${index}`)])),
    }

    const en = {
      title: 'Design workbench',
      task: 'Tasks',
      skillsTab: 'Skills',
      workflowGuide: 'Workflow guide',
      backToWorkbench: 'Back to workbench',
      backToGuide: 'Back to workflow guide',
      guideLead: 'Start from the material you have and see what each route can hand off.',
      guideDesign: 'From requirements to design',
      guideDesignLead: 'Start here with a requirement you can work from.',
      guideEvidence: 'From evidence to improvement',
      guideEvidenceLead: 'Start with data, feedback or findings from a walkthrough.',
      guideBeforeSpec: 'Optional before page spec',
      guideAfterSpec: 'Optional after page spec',
      guideReviewLoop: 'After release, review the outcome and feed new evidence back in.',
      guideAfterEvidence: 'Optional after analyzing the evidence',
      guideCrossings: 'Where the routes connect',
      guideAnalysisToDesign: 'When the problem is clear, choose a direction before designing.',
      guideDesignToAnalysis: 'Define what to measure, then analyze data once it is available.',
      guideSupport: 'Use as needed',
      sediment: 'Artifacts',
      workspace: 'Workspace',
      refreshTasks: 'Refresh workspace tasks',
    updatePlugin: 'Plugin update',
    currentVersion: 'Current version',
    checkUpdate: 'Check for updates',
    openGithub: 'Open GitHub download page',
    latestVersion: 'Up to date',
      useSkill: 'Use skill',
      pause: 'Pause',
      resume: 'Resume',
      rename: 'Rename',
      skill: 'Skill',
      session: 'Conversation',
      newSession: 'New conversation',
      conversation: 'Conversation',
      you: 'You',
      assistant: 'Assistant',
      sendFailed: 'Message could not be sent',
      reusePrototype: 'Choose a prototype to reuse',
      attach: 'Files',
      placeholder: 'Describe the task, or paste a path / URL…',
      execute: 'Run task',
      enter: 'Go to conversation',
      stop: 'Stop',
      next: 'Next',
      noTask: 'Pick a skill card to start.',
      emptySediment: 'No tasks yet.',
      search: 'Search tasks',
      all: 'All',
      active: 'In progress',
      paused: 'Paused',
      completed: 'Completed',
      idle: 'Not started',
      board: 'Board',
      list: 'List',
      searchTasks: 'Search tasks',
      noSessions: 'No conversations yet.',
      running: 'Running…',
      openTask: 'Open',
      view: 'View',
      remove: 'Remove',
      history: 'History',
      detailPlaceholder: 'Add context or request a change to this task…',
      detailDisabled: 'Continue the task to send a message.',
      noArtifacts: 'No artifacts yet.',
      artifactMissing: 'File missing',
      runningTask: 'Working on this task. Please wait.',
      followExecution: 'For execution details,',
      viewTaskDetail: 'View task details',
      viewPrototype: 'View page prototype',
      prototypeFolderOpened: 'Prototype folder opened. Open index.html to view the prototype.',
      documentOutline: 'Document sections',
      artifactSteps: 'Artifact steps',
      editArtifact: 'Edit',
      shareForReview: 'Review',
      shareArtifactLabel: 'Review the current artifact',
      shareTaskLabel: 'Review the entire task',
      shareTaskTitle: 'Task review',
      shareIncluded: 'Included artifacts',
      shareExcluded: 'Excluded artifacts',
      shareNoArtifacts: 'There are no artifacts ready for review.',
      shareRefreshPlan: 'Refresh the artifact list',
      shareKindArtifact: 'Single artifact',
      confirmShare: 'Publish version',
      shareAccess: 'Anyone with the link can read and comment, including people who receive a forwarded link. Share reviewed, non-sensitive content.',
      shareHistory: 'Review list',
      shareEmpty: 'No published reviews yet.',
      shareCopy: 'Copy link',
      shareCopied: 'Link copied.',
      shareCopyManually: 'Copy the link from the text field.',
      shareRevoke: 'Revoke link',
      shareRetryRevoke: 'Retry revocation',
      shareRevokeConfirm: 'Revoke access to this link for new visitors?',
    shared: 'Shared reviews',
    sharedEmpty: 'No shared reviews yet.',
    sharedRefresh: 'Refresh',
    sharedPublish: 'Publish to shared review',
    sharedPublishConfirm: 'Publish the current task to the shared review area?',
    sharedPublished: 'Published. Both DSH clients can now see it.',
    sharedBack: 'Back to review list',
    sharedComments: 'Comments',
    sharedCloseComments: 'Close comments',
    sharedAssistant: 'Review assistant',
    sharedAssistantClose: 'Close review assistant',
    sharedAssistantGreeting: 'What would you like to review?',
    sharedAssistantPrompt: 'Ask about this review…',
    sharedAssistantSummary: 'Summarize review',
    sharedAssistantSummaryHint: 'See the decisions and open questions.',
    sharedAssistantDiagnosis: 'Check for gaps',
    sharedAssistantDiagnosisHint: 'Find omissions and conflicts.',
    sharedAssistantPending: 'Reading this review…',
    sharedAssistantEmpty: 'No answer was returned.',
    sharedNoComments: 'No comments yet.',
    sharedCommentPlaceholder: 'Write a comment…',
    sharedReply: 'Reply',
    sharedReplyPlaceholder: 'Reply to this thread…',
    sharedSend: 'Send',
    sharedLoadPrototype: 'Load interactive prototype',
    sharedRevoke: 'Revoke review',
    sharedRevoked: 'Review revoked.',
    sharedAuthTitle: 'Shared review access',
    sharedAuthHint: 'Enter the team access code once. It will be remembered on this device.',
    sharedAuthPlaceholder: 'Access code',
    sharedAuthSave: 'Continue',
    sharedAuthRequired: 'Enter the access code.',
    sharedAuthInvalid: 'Invalid access code.',
      share_pending: 'Awaiting publication',
      share_active: 'Published',
      share_revoking: 'Revoking',
      share_revoked: 'Revoked',
      save: 'Save',
      cancel: 'Cancel',
      manualEdited: 'Edited by user',
      loading: 'Loading…',
      send: 'Send',
      backToTasks: 'Back to task canvas',
      backToSediment: 'Back to artifacts',
      latestTask: 'Latest task',
      currentStage: 'Steps',
      userReply: 'User reply',
      requirementsBaseline: 'Requirements baseline',
      taskFiles: 'Files',
      taskActions: 'Task actions',
      finishTask: 'End task',
      continueTask: 'Continue task',
      finishQuestion: 'End this task?',
      artifactReady: ' is ready',
      workingOn: 'Running',
      awaiting: 'Pending confirmation',
      awaitingOutput: 'Awaiting output',
      viewPending: 'View pending item',
      startNextSkill: 'Select',
      backToSkills: 'Back to skills',
      skillWhen: 'When to use it',
      skillInput: 'What to prepare',
      skillOutput: 'What you get',
      skillNext: 'Related workflow',
      skillFlowPrimary: 'Recommended',
      skillFlowOptional: 'Optional',
      prdWhen: 'Use it when you have a draft PRD and want to catch missing rules, gaps in the flow or unhandled cases before designing.',
      prdInput: 'Provide the PRD for this task. If you are following up on a review, also provide the original questions and your replies.',
      prdOutput: 'If anything blocks the requirement, you get review questions. Once they are resolved, or if there are none, you get a formal requirements baseline.',
      prdNextPage: 'Turn the baseline into pages, flows and interaction rules.',
      prdNextStrategy: 'Identify which experience problems to solve before designing.',
      prdNextPrototype: 'Turn the page spec into an interactive preview.',
      pageSpecWhen: 'Use it when the requirements are clear and you need to define the pages and interactions.',
      pageSpecInput: 'Use the formal baseline or specify a PRD, screenshot or interaction draft. Add the confirmed experience strategy if it applies.',
      pageSpecOutput: 'A Markdown specification covering pages, flows, rules and states, ready for design review or prototyping.',
      uxsWhen: 'Use it when you need to choose which experience problem to solve and what direction to take.',
      uxsInput: 'Provide a formal requirements baseline or describe the users, their task and where they get stuck.',
      uxsOutput: 'A proposed experience strategy. Once confirmed, it can guide journey analysis, stories or page design.',
      skillFlowBefore: 'Beforehand',
      skillFlowRequired: 'Required first',
      skillFlowReview: 'Optional review',
      skillSupport: 'Where it helps',
      skillFlowBackToSpec: 'Continue to page spec',
      skillFlowSeparator: ': ',
      pageSpecBeforePrd: 'Clarify business rules and edge cases for a more complete spec.',
      pageSpecBeforeUxs: 'Set the experience direction first so the page design has a clear rationale.',
      pageSpecAfterPrototype: 'Use the page spec to generate a clickable prototype.',
      uxsBeforePrd: 'Clarify the scope and rules so the strategy has clear boundaries.',
      uxsAfterJourney: 'Show how the strategy applies to each stage and touchpoint.',
      uxsAfterStories: 'Break the strategy into testable user tasks.',
      uxsAfterPageSpec: 'Turn the confirmed strategy into page flows and interactions.',
      confirmOutput: 'Confirm artifact',
      needsReview: 'Needs review',
      handoff: 'Continue ',
      overviewUnavailable: 'Unable to load the latest task.',
      stale: 'May be stale',
      recordedAt: 'Recorded',
      taskName: 'Task',
      status: 'Status',
    }

    const zh = {
      title: '设计工作台',
      task: '任务',
      skillsTab: '技能',
      workflowGuide: '工作流指南',
      backToWorkbench: '返回工作台',
      backToGuide: '返回工作流指南',
      guideLead: '从手上的材料出发，看看该走哪条线，以及两条线怎么接起来。',
      guideDesign: '从需求到设计',
      guideDesignLead: '已经有明确需求，从这里把它落到页面。',
      guideEvidence: '从证据到改进',
      guideEvidenceLead: '手上有数据、反馈或走查发现，从这里梳理问题。',
      guideBeforeSpec: '设计前按需补充',
      guideAfterSpec: '页面规格完成后按需补充',
      guideReviewLoop: '方案上线后，可以回检效果，把新证据带回分析。',
      guideAfterEvidence: '已有分析结论时按需补充',
      guideCrossings: '两条线怎么接',
      guideAnalysisToDesign: '找到候选根因后，先定改进方向，再把方案落到页面。',
      guideDesignToAnalysis: '先根据页面规格补埋点，有了实际行为数据再做分析。',
      guideSupport: '按需使用',
      sediment: '产物',
      workspace: '工作区',
      refreshTasks: '刷新工作区任务',
    updatePlugin: '插件更新',
    currentVersion: '当前版本',
    checkUpdate: '检查更新',
    openGithub: '打开 GitHub 下载页',
    latestVersion: '已是最新版本',
      useSkill: '使用 Skill',
      pause: '暂停',
      resume: '恢复',
      rename: '重命名',
      skill: '技能',
      session: '会话',
      newSession: '新会话',
      conversation: '对话',
      you: '你',
      assistant: '助手',
      sendFailed: '发送失败',
      reusePrototype: '选择要复用的原型',
      attach: '文件',
      placeholder: '描述这次任务，或直接贴路径 / URL……',
      execute: '执行任务',
      enter: '跳转至会话',
      stop: '停止',
      next: '下一步',
      noTask: '选择一张技能卡片开始。',
      emptySediment: '还没有任务记录。',
      search: '搜索任务',
      all: '全部',
      active: '进行中',
      paused: '已暂停',
      completed: '已完成',
      idle: '未开始',
      board: '看板',
      list: '表格',
      searchTasks: '搜索任务',
      noSessions: '还没有会话。',
      running: '执行中…',
      openTask: '打开',
      view: '查看',
      remove: '移除',
      history: '历史任务',
      detailPlaceholder: '补充任务信息，或描述需要调整的内容……',
      detailDisabled: '继续任务后才能发送消息。',
      noArtifacts: '还没有产物。',
      artifactMissing: '文件缺失',
      runningTask: '正在执行，请稍等。',
      followExecution: '查看执行过程可',
      viewTaskDetail: '查看任务详情',
      viewPrototype: '查看页面原型',
      prototypeFolderOpened: '已打开原型文件夹，打开 index.html 即可查看。',
      documentOutline: '文档章节',
      artifactSteps: '产物步骤',
      editArtifact: '编辑',
      shareForReview: '评审',
      shareArtifactLabel: '评审当前产物',
      shareTaskLabel: '评审整个任务',
      shareTaskTitle: '任务评审',
      shareIncluded: '将发布的产物',
      shareExcluded: '本次不发布的产物',
      shareNoArtifacts: '没有可发布的正式产物。',
      shareRefreshPlan: '刷新产物清单',
      shareKindArtifact: '单份产物',
      confirmShare: '确认发布',
      shareAccess: '持链接的人可以查看和评论，转发后收件人也可访问。请确认正文可以对持链接的人公开。',
      shareHistory: '评审列表',
      shareEmpty: '暂无发布记录。',
      shareCopy: '复制链接',
      shareCopied: '链接已复制。',
      shareCopyManually: '请从文本框手动复制链接。',
      shareRevoke: '撤回链接',
      shareRetryRevoke: '重试撤回',
      shareRevokeConfirm: '撤回后，新访客无法使用这个链接。确认撤回？',
    shared: '共享评审',
    sharedEmpty: '暂无共享评审。',
    sharedRefresh: '刷新',
    sharedPublish: '发布到共享评审',
    sharedPublishConfirm: '把当前任务发布到共享评审区？',
    sharedPublished: '已发布，双方 DSH 现在都能看到。',
    sharedBack: '返回评审列表',
    sharedComments: '评论',
    sharedCloseComments: '关闭评论',
    sharedAssistant: '评审助手',
    sharedAssistantClose: '关闭评审助手',
    sharedAssistantGreeting: '想了解这次评审的什么？',
    sharedAssistantPrompt: '输入你想核对的评审问题…',
    sharedAssistantSummary: '总结评审',
    sharedAssistantSummaryHint: '梳理已确认的结论和待回复事项。',
    sharedAssistantDiagnosis: '检查缺口与冲突',
    sharedAssistantDiagnosisHint: '对照产物与讨论，找出遗漏和分歧。',
    sharedAssistantPending: '正在查阅当前评审…',
    sharedAssistantEmpty: '没有返回内容。',
    sharedNoComments: '还没有评论。',
    sharedCommentPlaceholder: '写一条评论…',
    sharedReply: '回复',
    sharedReplyPlaceholder: '回复这条讨论…',
    sharedSend: '发送',
    sharedLoadPrototype: '加载交互原型',
    sharedRevoke: '撤回评审',
    sharedRevoked: '评审已撤回。',
    sharedAuthTitle: '共享评审访问',
    sharedAuthHint: '输入一次团队访问码，本设备会记住，以后不再询问。',
    sharedAuthPlaceholder: '访问码',
    sharedAuthSave: '继续',
    sharedAuthRequired: '请输入访问码。',
    sharedAuthInvalid: '访问码无效。',
      share_pending: '发布待处理',
      share_active: '已发布',
      share_revoking: '撤回中',
      share_revoked: '已撤回',
      save: '保存',
      cancel: '取消',
      manualEdited: '已手动编辑',
      loading: '加载中…',
      send: '发送',
      backToTasks: '返回任务画布',
      backToSediment: '返回产物',
      latestTask: '最新任务',
      currentStage: '步骤',
      userReply: '用户回复',
      requirementsBaseline: '正式需求基线',
      taskFiles: '文件',
      taskActions: '任务操作',
      finishTask: '结束任务',
      continueTask: '继续任务',
      finishQuestion: '是否结束任务？',
      artifactReady: '已生成',
      workingOn: '正在执行',
      awaiting: '待确认',
      awaitingOutput: '待产出',
      viewPending: '查看待确认项',
      startNextSkill: '选用',
      backToSkills: '返回技能画布',
      skillWhen: '什么时候用',
      skillInput: '需要准备什么',
      skillOutput: '会得到什么',
      skillNext: '相关工作流',
      skillFlowPrimary: '主推荐',
      skillFlowOptional: '可选推荐',
      prdWhen: '手上已有 PRD，想在做设计前查清业务遗漏、流程断点或没考虑到的异常时使用。',
      prdInput: '提供这次要审核的 PRD。如果已经做过一轮审核，一并提供原问题和逐项回复。',
      prdOutput: '有阻断问题时，先得到一份待确认问题单。问题全部解决后生成正式需求基线；没有阻断时直接生成。',
      prdNextPage: '把基线转成页面\n和交互规则。',
      prdNextStrategy: '先定体验方向，\n再接页面设计。',
      prdNextPrototype: '按页面规格生成\n可点击原型。',
      pageSpecWhen: '需求已经明确，准备把它落到具体页面和交互时使用。',
      pageSpecInput: '提供本轮正式需求基线，或明确指定 PRD、截图、交互稿。有确认过的体验策略也可以一并交来。',
      pageSpecOutput: '一份页面规格文档，写清页面结构、流程、规则和状态，可用于设计检查或生成原型。',
      uxsWhen: '有明确的需求或体验问题，但还要决定优先解决什么、体验往哪走时使用。',
      uxsInput: '提供正式需求基线，或说明用户是谁、要完成什么任务、卡在哪里。',
      uxsOutput: '一份待确认的体验策略。确认后可以继续梳理旅程、拆用户故事，或把方向落实到页面。',
      skillFlowBefore: '可先做',
      skillFlowRequired: '先准备',
      skillFlowReview: '按需走查',
      skillSupport: '服务哪些环节',
      skillFlowBackToSpec: '继续做页面规格',
      skillFlowSeparator: '：',
      pageSpecBeforePrd: '补齐规则和异常，\n让规格更完整。',
      pageSpecBeforeUxs: '定清体验方向，\n让页面设计有依据。',
      pageSpecAfterPrototype: '用页面规格生成\n可点击的原型。',
      uxsBeforePrd: '厘清范围和规则，\n让策略有边界。',
      uxsAfterJourney: '把体验方向\n落实到阶段和触点。',
      uxsAfterStories: '把体验方向\n拆成可验证的用户任务。',
      uxsAfterPageSpec: '把已确认的\n体验方向落实到页面和交互。',
      confirmOutput: '确认此产物',
      needsReview: '待复核',
      handoff: '承接任务 ',
      overviewUnavailable: '暂时无法加载最新任务。',
      stale: '可能过期',
      recordedAt: '记录于',
      taskName: '任务',
      status: '状态',
    }

    for (const [id, detail] of Object.entries(detailExtensions)) {
      detail.copy.forEach(([chinese, english], index) => {
        zh[`${id}.detail.${index}`] = chinese
        en[`${id}.detail.${index}`] = english
      })
      for (const direction of ['before', 'after']) {
        detail[direction]?.forEach(([target, chinese, english]) => {
          zh[`${id}.${direction}.${target}`] = chinese
          en[`${id}.${direction}.${target}`] = english
        })
      }
      detail.support?.forEach(([titleZh, titleEn, copyZh, copyEn], index) => {
        zh[`${id}.support.${index}.title`] = titleZh
        en[`${id}.support.${index}.title`] = titleEn
        zh[`${id}.support.${index}.copy`] = copyZh
        en[`${id}.support.${index}.copy`] = copyEn
      })
    }

    const styles = `
      @font-face {
        font-family: "UXBP Source Han Medium";
        src: local("Source Han Sans SC Medium"), local("SourceHanSansSC-Medium"), local("思源黑体 Medium");
        font-style: normal;
        font-weight: 500;
        font-display: swap;
      }
      .uxbp-root {
        --bg: var(--dsw-alias-bg-base, #f7f6f3);
        --card: var(--dsw-alias-bg-layer-2, #fff);
        --line: var(--dsw-alias-border-l2, #e6e1da);
        --line-strong: var(--dsw-alias-border-l4, #d4cec6);
        --ink: var(--dsw-alias-label-primary, #27231f);
        --muted: var(--dsw-alias-label-secondary, #686159);
        --faint: var(--dsw-alias-label-tertiary, #8a8279);
        --accent: var(--dsw-alias-link, #a8481e);
        --soft: var(--dsw-alias-interactive-bg-hover, #f4f3f0);
        --glass: color-mix(in srgb, var(--card) 72%, transparent);
        --radius: var(--dsw-radius-xl, 20px);
        --radius-md: var(--dsw-radius-md, 12px);
        --radius-sm: var(--dsw-radius-sm, 8px);
        --uxbp-card-width: 160px;
        --shadow: var(--dsw-elevation-soft, 0 3px 12px rgb(59 44 29 / .06));
        --serif: var(--sans);
        --sans: "UXBP Source Han Medium", -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
        --ease: cubic-bezier(.2, .8, .2, 1);
        position: relative; height: 100%; min-height: 0; box-sizing: border-box; display: flex; flex-direction: column;
        overflow: hidden; color: var(--ink); background: var(--bg);
        font: 500 14px/1.5 var(--sans);
        font-synthesis: none;
        container-type: inline-size;
      }
      .uxbp-root *, .uxbp-root *::before, .uxbp-root *::after { box-sizing: border-box; }
      .uxbp-root, .uxbp-root * { scrollbar-width: none; }
      .uxbp-root::-webkit-scrollbar, .uxbp-root *::-webkit-scrollbar { display: none; width: 0; height: 0; }
      .uxbp-root button, .uxbp-root input, .uxbp-root textarea, .uxbp-root select, .uxbp-root code, .uxbp-root pre { font-family: var(--sans); }
      .uxbp-top {
        position: absolute; z-index: 30; top: 14px; left: 18px; right: 325px;
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 0; background: transparent; border: 0; box-shadow: none; backdrop-filter: none; pointer-events: none;
      }
      .uxbp-top > * { pointer-events: auto; }
      .uxbp-brand { display: flex; align-items: center; gap: 10px; min-width: 0; background: transparent; border: 0; box-shadow: none; }
      .uxbp-mark { display: grid; place-items: center; width: 34px; height: 34px; flex: none; border-radius: 11px;
        color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--card)); }
      .uxbp-title { margin: 0; font-family: var(--serif); font-size: 17px; font-weight: 600; letter-spacing: .01em; white-space: nowrap; }
      .uxbp-tabs { display: flex; box-sizing: border-box; height: 34px; min-height: 34px; max-height: 34px; flex-shrink: 0;
        align-items: stretch; gap: 2px; padding: 3px; border-radius: 12px; background: color-mix(in srgb, var(--card) 92%, transparent);
        border: .5px solid var(--line); backdrop-filter: blur(24px) saturate(160%); box-shadow: var(--shadow); }
      .uxbp-tabs > .uxbp-tab { box-sizing: border-box; height: 100%; min-height: 0; max-height: 100%; display: inline-flex;
        align-items: center; justify-content: center; margin: 0; border: 0; border-radius: 8px; padding: 0 14px; background: transparent; color: var(--muted);
        font: inherit; font-size: 13px; line-height: 20px; font-weight: 500; cursor: pointer; transition: background .18s var(--ease), color .18s var(--ease); }
      .uxbp-tab:hover:not([data-on="true"]) { background: var(--soft); color: var(--ink); }
      .uxbp-tab[data-on="true"] { background: var(--ink); color: var(--card); box-shadow: none; }
      .uxbp-right-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
      .uxbp-top .uxbp-btn { box-sizing: border-box; height: 34px; min-height: 34px; max-height: 34px;
        background: var(--glass); backdrop-filter: blur(24px) saturate(160%); box-shadow: var(--shadow); }
      .uxbp-top .uxbp-guide-entry { padding-inline: 9px; }
      .uxbp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px;
        padding: 0 13px; border: .5px solid var(--line); border-radius: var(--radius-md); background: var(--card);
        color: var(--ink); font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; transition: background .15s, transform .25s var(--ease); }
      .uxbp-btn:hover:not(:disabled) { background: var(--soft); }
      .uxbp-btn:active:not(:disabled) { transform: scale(.97); }
      .uxbp-btn:disabled { opacity: .5; cursor: not-allowed; }
      .uxbp-icon { width: 34px; padding: 0; }
      .uxbp-primary { background: var(--dsw-alias-button-primary-fill, var(--accent)); border-color: transparent; color: var(--dsw-alias-label-primary-inverted, #fff); }
      .uxbp-picker { position: relative; }
      .uxbp-picker > span { min-width: 0; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .uxbp-menu { position: absolute; z-index: 40; top: calc(100% + 5px); right: 0; min-width: 220px; max-height: 300px;
        overflow: auto; padding: 5px; border-radius: var(--radius-md); background: var(--card);
        backdrop-filter: blur(24px) saturate(160%); box-shadow: 0 16px 40px rgb(20 14 8 / .18); }
      .uxbp-wsmenu { width: 400px; max-width: calc(100vw - 36px); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px; padding: 6px; overflow: hidden; }
      .uxbp-wspane, .uxbp-sessionpane { min-width: 0; max-height: 320px; overflow: auto; overflow-wrap: anywhere; }
      .uxbp-wspane { border-right: .5px solid var(--line); padding-right: 6px; }
      .uxbp-sessionpane { padding-left: 6px; }
      .uxbp-menu-title { padding: 6px 9px; color: var(--faint); font-size: 11px; }
      .uxbp-update-wrap { position: relative; display: flex; }
      .uxbp-update-menu { width: 210px; min-width: 210px; }
      .uxbp-update-version { padding: 6px 9px 8px; color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
      .uxbp-update-version[data-checked="true"] { color: var(--accent); }
      .uxbp-update-link { text-decoration: none; }
      .uxbp-auth-backdrop { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 20px; background: rgb(20 23 26 / .32); }
      .uxbp-auth-dialog { width: min(360px, calc(100vw - 40px)); padding: 20px; border: .5px solid var(--line); border-radius: 16px;
        background: var(--card); color: var(--ink); box-shadow: 0 24px 60px rgb(20 14 8 / .22); }
      .uxbp-auth-dialog h2 { margin: 0; font-size: 17px; }
      .uxbp-auth-dialog p { margin: 7px 0 12px; color: var(--muted); font-size: 12.5px; line-height: 1.55; }
      .uxbp-auth-dialog input { box-sizing: border-box; width: 100%; padding: 9px 10px; border: .5px solid var(--line);
        border-radius: 8px; color: var(--ink); background: var(--bg); font: inherit; }
      .uxbp-auth-error { color: #a23b36 !important; }
      .uxbp-auth-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
      .uxbp-assistant-fab { position: fixed; right: 336px; bottom: 22px; z-index: 70; display: grid; place-items: center;
        width: 48px; height: 48px; padding: 0; border: 0; border-radius: 50%; background: var(--ink); color: var(--card);
        box-shadow: 0 6px 22px rgb(20 14 8 / .20); cursor: pointer; }
      .uxbp-assistant-fab svg { width: 22px; height: 22px; }
      .uxbp-assistant-fab:hover, .uxbp-assistant-send:not(:disabled):hover { background: var(--accent); }
      .uxbp-assistant-panel { position: fixed; inset: auto 22px 22px auto; margin: 0; box-sizing: border-box;
        width: min(450px, calc(100vw - 44px)); height: min(680px, calc(100dvh - 44px)); max-width: none; max-height: none; padding: 0;
        border: 1px solid var(--line); border-radius: 22px; overflow: hidden; background: var(--card); color: var(--ink);
        font: inherit; box-shadow: 0 20px 52px rgb(20 14 8 / .20); }
      .uxbp-assistant-panel[open] { display: flex; flex-direction: column; }
      .uxbp-assistant-panel::backdrop { background: rgb(20 23 26 / .22); }
      .uxbp-assistant-head { flex: none; display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--line); }
      .uxbp-assistant-mark { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 12px;
        color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--card)); }
      .uxbp-assistant-title { flex: 1; min-width: 0; }
      .uxbp-assistant-head h2 { margin: 0; font-size: 15px; font-weight: 650; }
      .uxbp-assistant-title p { margin: 2px 0 0; overflow: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; text-overflow: ellipsis; }
      .uxbp-assistant-scroll { flex: 1; min-height: 0; padding: 20px 18px; overflow: auto; overscroll-behavior: contain; }
      .uxbp-assistant-greeting { margin: 4px 0 16px; font-size: 21px; font-weight: 650; line-height: 1.35; }
      .uxbp-assistant-modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .uxbp-assistant-mode { display: grid; align-content: start; gap: 3px; padding: 11px 12px; border: 1px solid var(--line); border-radius: 13px;
        background: var(--card); color: var(--ink); font: inherit; text-align: start; cursor: pointer; }
      .uxbp-assistant-mode strong { font-size: 13px; }
      .uxbp-assistant-mode span { color: var(--muted); font-size: 11px; line-height: 1.45; }
      .uxbp-assistant-mode:hover { background: var(--soft); border-color: var(--line-strong); }
      .uxbp-assistant-mode:disabled { opacity: .55; cursor: wait; }
      .uxbp-assistant-mode[data-on="true"] { color: var(--accent); }
      .uxbp-assistant-question { width: fit-content; max-width: 90%; margin: 0 0 16px auto; padding: 9px 13px; border-radius: 14px;
        background: var(--soft); white-space: pre-wrap; overflow-wrap: anywhere; }
      .uxbp-assistant-status { margin: 0; color: var(--muted); font-size: 13px; }
      .uxbp-assistant-answer { margin: 0; overflow-wrap: anywhere; }
      .uxbp-assistant-answer > :first-child { margin-top: 0; }
      .uxbp-assistant-sources { margin: 8px 0 0; color: var(--faint); font-size: 10.5px; line-height: 1.4; }
      .uxbp-assistant-compose { flex: none; display: grid; gap: 8px; padding: 10px 16px 16px; border-top: 1px solid var(--line); background: var(--card); }
      .uxbp-assistant-shortcuts { display: flex; flex-wrap: wrap; gap: 6px; }
      .uxbp-assistant-shortcuts .uxbp-assistant-mode { padding: 4px 9px; border-radius: 999px; }
      .uxbp-assistant-input { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 8px; padding: 8px;
        border: 1px solid var(--line); border-radius: 17px; background: var(--soft); }
      .uxbp-assistant-input:focus-within { border-color: var(--accent); }
      .uxbp-assistant-input textarea { box-sizing: border-box; width: 100%; padding: 6px 0 5px 5px; border: 0; outline: 0; resize: none;
        background: transparent; color: var(--ink); font: inherit; font-size: 13px; }
      .uxbp-assistant-send { display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 50%;
        background: var(--ink); color: var(--card); cursor: pointer; }
      .uxbp-assistant-send:disabled { background: var(--line-strong); color: var(--card); cursor: default; }
      .uxbp-assistant-panel button:focus-visible, .uxbp-assistant-fab:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      @media (max-width: 540px) {
        .uxbp-assistant-panel { inset: auto 10px 10px auto; width: calc(100vw - 20px); height: min(680px, calc(100dvh - 20px)); }
      }
      .uxbp-new-session { color: var(--accent); }
      .uxbp-option:disabled { opacity: .42; cursor: not-allowed; }
      .uxbp-option:disabled:hover { background: transparent; color: var(--ink); }
      .uxbp-option { display: flex; justify-content: space-between; gap: 8px; width: 100%; padding: 8px 10px;
        border: 0; border-radius: 8px; background: transparent; color: var(--ink); font: inherit; font-size: 13px;
        text-align: left; cursor: pointer; }
      .uxbp-option:hover, .uxbp-option[data-on="true"] { background: var(--soft); color: var(--accent); }
      .uxbp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 1px 306px; grid-template-rows: minmax(0, 1fr); gap: 0; }
      .uxbp-left { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 12px; padding: 0 0 16px 18px; }
      .uxbp-divider { min-width: 0; min-height: 0; background: var(--line); }
      .uxbp-canvas { flex: 1; min-height: 0; overflow: auto; border-radius: var(--radius) 0 0 var(--radius);
        background-color: transparent; background-image: radial-gradient(circle, color-mix(in srgb, var(--line) 65%, transparent) 1px, transparent 1px);
        background-size: 18px 18px; cursor: grab; touch-action: none; user-select: none; }
      .uxbp-canvas[data-drag="true"] { cursor: grabbing; user-select: none; }
      .uxbp-plane { padding: 72px 40px 160px 10px; width: max-content; min-width: 100%; min-height: calc(100% + 96px); }
      .uxbp-group { margin-bottom: 34px; }
      .uxbp-group:last-child { margin-bottom: 0; }
      .uxbp-group h2 { margin: 0 0 12px; color: var(--muted); font-size: 12px; font-weight: 650; letter-spacing: .02em; }
      .uxbp-cards { display: grid; grid-template-columns: repeat(6, var(--uxbp-card-width)); gap: 24px;
        align-items: start; width: calc(6 * var(--uxbp-card-width) + 120px); }
      .uxbp-card { position: relative; width: var(--uxbp-card-width); min-height: 184px; padding: 0; overflow: hidden; display: flex;
        flex-direction: column; border: 0; border-radius: var(--radius); background: var(--card);
        color: var(--ink); text-align: left; box-shadow: var(--shadow); cursor: pointer;
        transform-origin: center;
        transform: translateY(var(--off, 0px)) rotate(var(--rot, 0deg));
        transition: transform .5s cubic-bezier(.2, 1.3, .4, 1), box-shadow .3s var(--ease); }
      .uxbp-card:hover, .uxbp-card:focus-visible { transform: rotate(0deg) translateY(-4px) scale(1.025);
        box-shadow: 0 24px 48px -16px rgb(0 0 0 / .28); outline: none; }
      .uxbp-card[data-selected="true"] { transform: rotate(0deg); box-shadow: 0 22px 54px -14px rgb(0 0 0 / .28); }
      .uxbp-card[data-shake="true"] { animation: uxbp-shake .22s ease; }
      .uxbp-art { flex: none; aspect-ratio: 2 / 1; margin: 6px 6px 0; border-radius: 14px; position: relative; overflow: hidden; }
      .uxbp-art svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      .uxbp-art::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 45%, rgb(255 255 255 / .18)); pointer-events: none; }
      .uxbp-card-body { flex: 1; min-height: 0; padding: 6px 10px 0; display: flex; flex-direction: column; gap: 3px; }
      .uxbp-card-body strong { font-size: 12.5px; line-height: 17px; font-weight: 600; display: -webkit-box;
        -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .uxbp-card-body p { margin: 0; color: var(--muted); font-size: 10px; line-height: 15px;
        white-space: normal; overflow-wrap: anywhere; }
      .uxbp-card-foot { margin-top: auto; min-height: 30px; padding: 5px 10px 8px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .uxbp-card-foot code { min-width: 0; color: var(--muted); font-size: 10px; line-height: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .uxbp-use { flex-shrink: 0; white-space: nowrap; border: .5px solid var(--line); border-radius: 999px; padding: 2px 6px; background: var(--card);
        color: var(--muted); font: inherit; font-size: 10px; font-weight: 600; cursor: pointer; transition: background .18s, color .18s; }
      .uxbp-use:hover { background: var(--soft); color: var(--ink); }
      .uxbp-card:hover .uxbp-use, .uxbp-card[data-selected="true"] .uxbp-use { background: var(--dsw-alias-button-primary-fill, var(--accent));
        border-color: transparent; color: var(--dsw-alias-label-primary-inverted, #fff); }
      @keyframes uxbp-shake { 0%,100% { transform: rotate(0) translateX(0); } 35% { transform: rotate(0) translateX(-2px); }
        70% { transform: rotate(0) translateX(2px); } }
      .uxbp-composer { position: absolute; z-index: 8; left: 50%; transform: translateX(-50%); width: min(520px, calc(100% - 32px));
        bottom: 12px; margin: 0; padding: 6px 8px; border: .5px solid var(--line);
        border-radius: 28px; background: color-mix(in srgb, var(--card) 60%, transparent);
        backdrop-filter: blur(20px) saturate(140%); -webkit-backdrop-filter: blur(20px) saturate(140%);
        box-shadow: 0 12px 34px -10px rgb(0 0 0 / .16); }
      .uxbp-composer:focus-within { border-color: var(--line-strong); }
      .uxbp-composer .uxbp-menu { top: auto; bottom: calc(100% + 6px); }
      .uxbp-input { display: block; width: 100%; min-height: 36px; max-height: 84px; resize: none; padding: 4px 6px;
        border: 0; background: transparent; color: var(--ink); font: inherit; font-size: 12.5px; line-height: 19px; outline: none; }
      .uxbp-tools { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
      .uxbp-tools-left, .uxbp-tools-right { display: flex; align-items: center; gap: 4px; min-width: 0; }
      .uxbp-composer .uxbp-btn { min-height: 30px; padding: 0 9px; font-size: 11.5px; border-radius: 9px; }
      .uxbp-composer .uxbp-tools-right .uxbp-run { width: 32px; height: 32px; min-height: 32px; padding: 0; border-radius: 50%; }
      .uxbp-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 4px 2px; }
      .uxbp-chip { position: relative; display: inline-flex; flex: 0 1 auto; min-width: 0; align-items: center; gap: 6px; max-width: 100%; padding: 4px 8px; border-radius: 8px;
        background: var(--soft); color: var(--ink); font-size: 11px; }
      .uxbp-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .uxbp-chip button { position: absolute; top: -5px; right: -5px; display: grid; place-items: center; width: 14px; height: 14px;
        padding: 0; border: .5px solid var(--line); border-radius: 50%; background: var(--card); color: var(--muted);
        font: 10px/1 var(--sans); cursor: pointer; }
      .uxbp-chip button:hover { background: var(--soft); color: var(--ink); }
      .uxbp-up { position: relative; overflow: hidden; }
      .uxbp-up input { position: absolute; width: 1px; height: 1px; opacity: 0; }
      .uxbp-error { margin: 0 2px; padding: 8px 10px; border-radius: 10px; color: var(--dsw-alias-state-error-primary, #a52c28);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #a52c28) 9%, var(--card)); font-size: 12px; }
      .uxbp-aside { min-width: 0; min-height: 0; height: 100%; display: flex; flex-direction: column; gap: 10px;
        padding: 14px 18px 16px 16px; }
      .uxbp-panel-head { flex: none; display: grid; gap: 5px; padding-bottom: 12px; border-bottom: .5px solid var(--line); }
      .uxbp-overview-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .uxbp-overview-section h3 { margin: 0; color: var(--muted); font-size: 12px; font-weight: 600; }
      .uxbp-taskline { display: flex; min-width: 0; align-items: center; flex-wrap: wrap; gap: 4px 6px; }
      .uxbp-taskline h2 { margin: 0; min-width: 0; font-size: 17px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
      .uxbp-taskline .uxbp-status { font-size: 10px; }
      .uxbp-overview-meta { display: flex; align-items: flex-start; gap: 8px; }
      .uxbp-overview-meta time { display: block; margin-top: 2px; color: var(--faint); }
      .uxbp-view-task { justify-self: start; margin-inline-start: -4px; }
      .uxbp-task-state { display: inline-flex; align-items: center; gap: 5px; padding: 2px 7px; border-radius: 999px; font-size: 11px; white-space: nowrap;
        background: var(--soft); color: var(--muted); }
      .uxbp-task-state::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
      .uxbp-task-state[data-status="active"] { background: color-mix(in srgb, var(--accent) 9%, var(--card)); color: var(--accent); }
      .uxbp-task-state[data-status="completed"] { background: #edf7f1; color: #216b51; }
      .uxbp-meta { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
      .uxbp-overview-actions .uxbp-btn { width: 26px; height: 26px; min-height: 26px; padding: 0; border: 0; background: transparent; }
      .uxbp-overview-actions .uxbp-menu { min-width: 136px; }
      .uxbp-overview-body { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 16px; }
      .uxbp-overview-section { flex: none; padding-top: 4px; }
      .uxbp-overview-section h3 { margin-bottom: 7px; }
      .uxbp-step-list { list-style: none; margin: 0; padding: 0; }
      .uxbp-step-list li { display: grid; grid-template-columns: 16px minmax(0, 1fr); align-items: center; gap: 7px;
        min-height: 27px; padding: 2px; font-size: 13px; overflow-wrap: anywhere; }
      .uxbp-step-list svg { width: 14px; height: 14px; color: var(--faint); }
      .uxbp-step-list [data-done="true"] svg { color: #216b51; }
      .uxbp-step-list [aria-current="step"] { font-weight: 600; }
      .uxbp-step-spinner { width: 12px; height: 12px; margin-inline: 1px; border: 1.5px solid var(--line-strong);
        border-top-color: var(--accent); border-radius: 50%; animation: uxbp-step-spin .85s linear infinite; }
      @keyframes uxbp-step-spin { to { transform: rotate(1turn); } }
      .uxbp-next-card { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 6px 8px; padding: 8px; overflow: hidden;
        border: .5px solid var(--line); border-radius: 14px; background: var(--card); }
      .uxbp-next-card .uxbp-art { width: 64px; height: 48px; margin: 0; border-radius: 7px; }
      .uxbp-next-card .uxbp-card-body { grid-column: 2; padding: 0; }
      .uxbp-next-card .uxbp-card-body strong { display: block; font-size: 13px; line-height: 17px; }
      .uxbp-next-card .uxbp-card-body p { display: block; font-size: 11px; line-height: 15px; }
      .uxbp-next-card .uxbp-card-foot { grid-column: 1 / -1; min-height: 0; gap: 6px; padding: 0; }
      .uxbp-next-card .uxbp-card-foot code { font-size: 11px; }
      .uxbp-next-card .uxbp-use, .uxbp-next-alternatives .uxbp-use { margin-inline-start: auto; background: var(--ink); color: var(--card);
        border-color: transparent; min-height: 25px; padding: 2px 9px; font-size: 11px; }
      .uxbp-next-card .uxbp-use:hover:not(:disabled) { opacity: .84; }
      .uxbp-next-card .uxbp-use:disabled, .uxbp-next-alternatives .uxbp-use:disabled { opacity: .45; cursor: not-allowed; }
      .uxbp-top .uxbp-guide-entry, .uxbp-next-card .uxbp-next-start, .uxbp-next-alternatives .uxbp-next-start, .uxbp-use.uxbp-view-task {
        background: transparent; border-color: transparent; color: var(--muted); font-size: 11px; font-weight: 500;
        box-shadow: none; backdrop-filter: none; }
      .uxbp-top .uxbp-guide-entry:hover:not(:disabled), .uxbp-next-card .uxbp-next-start:hover:not(:disabled),
      .uxbp-next-alternatives .uxbp-next-start:hover:not(:disabled), .uxbp-use.uxbp-view-task:hover:not(:disabled) {
        background: transparent; color: var(--ink); opacity: 1; text-decoration: underline; }
      .uxbp-next-alternatives { margin: 4px 0 0; padding: 0; list-style: none; }
      .uxbp-next-alternatives li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center;
        gap: 8px; min-height: 38px; padding: 3px 8px; border-inline: .5px solid transparent; }
      .uxbp-next-alternatives .uxbp-art { width: 32px; height: 24px; margin: 0; border-radius: 5px; }
      .uxbp-next-alternative-label { display: grid; gap: 1px; min-width: 0; font-size: 12px; line-height: 16px; overflow-wrap: anywhere; }
      .uxbp-next-alternative-label code { margin: 0; padding: 0; border: 0; background: transparent;
        color: var(--muted); font-size: 11px; line-height: 14px; text-align: start; }
      .uxbp-done-list { margin: 0; padding: 0; list-style: none; border-top: .5px solid var(--line); }
      .uxbp-output-row { width: 100%; display: grid; grid-template-columns: 16px minmax(0, 1fr) 12px; gap: 7px; align-items: center;
        padding: 8px 2px; border: 0; border-bottom: .5px solid var(--line); background: transparent; color: var(--ink);
        font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
      .uxbp-output-row:hover { background: var(--soft); }
      .uxbp-output-row > span { overflow-wrap: anywhere; }
      .uxbp-output-row > svg { width: 13px; height: 13px; color: var(--muted); }
      .uxbp-output-row > svg:first-child { color: #216b51; }
      .uxbp-conversation { max-height: min(220px, 30vh); overflow: auto; display: grid; gap: 8px;
        padding: 8px 12px; font-size: 13px; }
      .uxbp-conversation > div { background: var(--soft); border-radius: 8px; padding: 6px 10px; }
      .uxbp-conversation p { margin: 4px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
      .uxbp-composer-tags { display: flex; flex-wrap: wrap; gap: 4px; align-self: center; width: min(440px, 100%); }
      .uxbp-finish-dialog { width: min(370px, calc(100% - 32px)); padding: 20px; border: .5px solid var(--line); border-radius: 16px;
        color: var(--ink); background: var(--card); box-shadow: var(--shadow); }
      .uxbp-finish-dialog::backdrop { background: rgb(20 23 26 / .27); }
      .uxbp-finish-dialog h2 { margin: 0; font-size: 17px; }
      .uxbp-finish-dialog p { margin: 6px 0 16px; color: var(--muted); font-size: 13px; }
      .uxbp-reuse-dialog { width: min(520px, calc(100% - 32px)); max-height: 82vh; overflow: auto; }
      .uxbp-share-dialog { width: min(680px, calc(100% - 32px)); max-height: 88vh; overflow: auto; }
      .uxbp-share-preview { max-height: 46vh; overflow: auto; border: 1px solid var(--line); border-radius: var(--radius); }
      .uxbp-share-list { display: grid; gap: 10px; }
      .uxbp-share-record { display: grid; gap: 6px; padding: 12px 0; border-bottom: 1px solid var(--line); }
      .uxbp-share-record > button { justify-self: start; }
      .uxbp-share-record small { color: var(--muted); }
      .uxbp-share-link { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
      .uxbp-share-link input { flex: 1; min-width: 0; font: inherit; color: var(--text); padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--card); }
      .uxbp-share-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
      .uxbp-shared-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 8px; }
      .uxbp-shared-actions { display: flex; gap: 8px; flex-wrap: wrap; }
      .uxbp-shared-content { flex: 1; min-height: 0; overflow: auto; }
      .uxbp-shared-notice { margin: 10px 0; padding: 8px 10px; border-radius: 8px; color: #216b51; background: #edf7f1; font-size: 12px; }
      .uxbp-shared-item { margin-top: 14px; padding: 14px; border: .5px solid var(--line); border-radius: 14px; background: var(--card); }
      .uxbp-shared-item h2 { margin: 0 0 10px; font-size: 15px; }
      .uxbp-shared-html { width: 100%; min-height: 420px; border: 0; border-radius: 8px; background: #fff; }
      .uxbp-shared-comments { min-width: 0; min-height: 0; display: flex; flex-direction: column;
        padding: 14px 16px 16px; border-inline-start: .5px solid var(--line); background: var(--card); }
      .uxbp-shared-comments-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px;
        min-height: 34px; padding-bottom: 8px; border-bottom: .5px solid var(--line); }
      .uxbp-shared-comments-head h2 { margin: 0; font-size: 15px; }
      .uxbp-shared-comment-list { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
      .uxbp-shared-actions .uxbp-shared-comment-toggle, .uxbp-shared-comments .uxbp-shared-comment-close { display: none; }
      .uxbp-shared-thread { padding: 10px 0; border-bottom: .5px solid var(--line); }
      .uxbp-shared-thread:last-of-type { border-bottom: 0; }
      .uxbp-shared-comment { padding: 6px 0; }
      .uxbp-shared-comment small { color: var(--muted); font-size: 11px; }
      .uxbp-shared-comment p { margin: 3px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; line-height: 1.55; }
      .uxbp-shared-reply { margin-top: 4px; font-size: 11px; padding: 2px 8px; min-height: 26px; }
      .uxbp-shared-compose { flex: none; display: grid; gap: 8px; padding-top: 12px; border-top: .5px solid var(--line); }
      .uxbp-shared-compose textarea { box-sizing: border-box; width: 100%; max-height: 120px; resize: vertical; padding: 9px 10px; border: .5px solid var(--line); border-radius: 10px; font: inherit; }
      .uxbp-shared-compose .uxbp-primary { justify-self: end; }
      .uxbp-shared-spike { margin-top: 18px; padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); }
      .uxbp-shared-spike h2 { margin: 0 0 8px; font-size: 15px; }
      .uxbp-shared-spike p { margin: 4px 0; color: var(--muted); font-size: 12px; }
      .uxbp-shared-spike pre { margin: 10px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; font-size: 12.5px; line-height: 1.6; }
      .uxbp-reuse-list { display: grid; gap: 8px; max-height: 36vh; overflow: auto; margin: 10px 0 16px; }
      .uxbp-reuse-option { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px;
        align-items: start; border: .5px solid var(--line); border-radius: 10px; padding: 10px; cursor: pointer; }
      .uxbp-reuse-option:has(:checked) { border-color: currentColor; }
      .uxbp-reuse-option small { display: block; color: var(--muted); margin-top: 3px; overflow-wrap: anywhere; }
      .uxbp-reuse-search { box-sizing: border-box; width: 100%; margin-top: 10px; padding: 8px 10px;
        border: .5px solid var(--line); border-radius: 8px; font: inherit; }
      .uxbp-finish-actions { display: flex; gap: 8px; justify-content: flex-end; }
      .uxbp-handoff { margin: 4px 6px 0; color: var(--muted); font-size: 11px; overflow-wrap: anywhere; }
      .uxbp-artifact-html { flex: 1; min-height: 0; width: 100%; border: 0; }
      .uxbp-empty { margin: 12px 0; color: var(--muted); font-size: 12.5px; line-height: 1.7; }
      .uxbp-left[data-view="detail"], .uxbp-left[data-view="skill-detail"], .uxbp-left[data-view="guide"], .uxbp-left[data-view="shared-detail"] { padding: 0; }
      .uxbp-task-detail { flex: 1; min-height: 0; min-width: 0; display: flex; flex-direction: column;
        padding: 14px 18px 16px; background: var(--bg); overflow: hidden; }
      .uxbp-skill-detail-header { flex: none; padding-bottom: 10px; }
      .uxbp-skill-detail-intro { display: flex; align-items: center; gap: 12px; margin-top: 8px; }
      .uxbp-skill-detail-intro .uxbp-art { width: 66px; height: 48px; margin: 0; border-radius: 8px; }
      .uxbp-skill-detail-intro h1 { margin: 0; font-size: 21px; line-height: 1.25; font-weight: 600; overflow-wrap: anywhere; }
      .uxbp-skill-detail-intro .uxbp-btn { flex: none; margin-inline-start: auto; }
      .uxbp-skill-detail-content { flex: 1; min-height: 0; overflow: auto; }
      .uxbp-skill-detail-content section { max-width: 620px; padding: 8px 0; }
      .uxbp-skill-detail-content h2 { margin: 0 0 5px; font-size: 13px; font-weight: 600; }
      .uxbp-skill-detail-content p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.65; }
      .uxbp-skill-detail-content .uxbp-skill-workflow { margin-top: 10px; }
      .uxbp-skill-workflow h2 { margin-bottom: 12px; }
      .uxbp-flow { --uxbp-flow-gap: 40px; display: grid;
        grid-template-columns: 148px minmax(0, 1fr) 118px minmax(0, 1fr) 132px; align-items: center;
        grid-template-rows: minmax(62px, 1fr) var(--uxbp-flow-gap) minmax(62px, 1fr); }
      .uxbp-flow-card { display: flex; align-items: center; gap: 7px;
        min-width: 0; min-height: 46px; padding: 6px 7px; border: .5px solid var(--line); border-radius: 10px; background: var(--card);
        font: inherit; text-align: left; color: var(--ink); }
      button.uxbp-flow-card { cursor: pointer; }
      button.uxbp-flow-card:hover { border-color: var(--line-strong); background: var(--soft); }
      .uxbp-flow-card[data-current="true"] { border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
        background: color-mix(in srgb, var(--accent) 5%, var(--card)); }
      .uxbp-flow-card .uxbp-art { width: 36px; height: 30px; margin: 0; border-radius: 5px; }
      .uxbp-flow-card strong { display: block; min-width: 0; font-size: 12px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
      .uxbp-flow-source { grid-area: 1 / 1; align-self: center; }
      .uxbp-flow-spec { grid-area: 1 / 3; }
      .uxbp-flow-prototype { grid-area: 1 / 5; }
      .uxbp-flow-strategy { grid-area: 3 / 3; }
      .uxbp-flow-edge { position: relative; display: grid; place-items: center; min-width: 0; align-self: stretch; color: var(--accent); }
      .uxbp-flow-edge::before { content: ''; position: absolute; inset-inline: 0; top: 50%; border-top: 1px solid currentColor; }
      .uxbp-flow-caption { position: absolute; bottom: calc(50% + 5px); left: 50%; width: max-content;
        max-width: min(calc(100% - 12px), 16ic); transform: translateX(-50%);
        font-size: 10.5px; line-height: 1.45; text-align: center; white-space: pre-line; text-wrap: balance; overflow-wrap: anywhere; }
      .uxbp-flow-caption b { font-weight: 600; }
      .uxbp-flow-edge i { position: absolute; inset-inline-end: 2px; top: 50%; width: 5px; height: 5px;
        border-top: 1px solid currentColor; border-right: 1px solid currentColor; transform: translateY(-50%) rotate(45deg); }
      .uxbp-flow-main { grid-area: 1 / 2; z-index: 1; }
      .uxbp-flow-next { grid-area: 1 / 4; }
      .uxbp-flow-optional { grid-area: 1 / 2 / 4 / 3; color: var(--muted); }
      .uxbp-flow-optional::before, .uxbp-flow-return::before { content: none; }
      .uxbp-flow-curve { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
      .uxbp-flow-optional .uxbp-flow-curve {
        inset-block: calc(25% - var(--uxbp-flow-gap) / 4); height: calc(50% + var(--uxbp-flow-gap) / 2); }
      .uxbp-flow-optional .uxbp-flow-caption { top: calc(75% + var(--uxbp-flow-gap) / 4 + 5px); bottom: auto; }
      .uxbp-flow-optional i { top: auto; bottom: calc(25% - var(--uxbp-flow-gap) / 4);
        transform: translateY(50%) rotate(45deg); }
      .uxbp-flow-return { grid-area: 2 / 3; color: var(--muted); }
      .uxbp-flow-return i { top: 2px; inset-inline-end: auto; left: 44%; transform: translateX(-50%) rotate(-45deg); }
      .uxbp-flow-return .uxbp-flow-caption { top: 50%; bottom: auto; left: 64%; max-width: 16ic;
        text-align: left; transform: translateY(-50%); }
      .uxbp-skill-detail-content .uxbp-skill-workflow {
        max-width: 840px; padding-bottom: 24px; container: uxbp-related-workflow / inline-size; }
      .uxbp-related-map { display: grid; grid-template-columns: 148px minmax(0, 1fr) 118px minmax(0, 1fr) 132px;
        grid-auto-rows: 88px; align-items: center; }
      .uxbp-related-current { grid-column: 3; grid-row: var(--current-row); }
      .uxbp-related-route { display: contents; }
      .uxbp-related-route .uxbp-flow-card { grid-column: 5; grid-row: var(--card-row); }
      .uxbp-related-route[data-before="true"] .uxbp-flow-card { grid-column: 1; }
      .uxbp-related-edge { grid-column: 4; grid-row: var(--edge-rows); position: relative; align-self: stretch; color: var(--muted); }
      .uxbp-related-edge[data-primary="true"] { color: var(--accent); }
      .uxbp-related-route[data-before="true"] .uxbp-related-edge { grid-column: 2; }
      .uxbp-related-edge svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
      .uxbp-related-route[data-before="true"] svg { transform: scaleX(-1); }
      .uxbp-related-edge i { position: absolute; top: var(--target-y); right: 2px; width: 5px; height: 5px;
        border-top: 1px solid currentColor; border-right: 1px solid currentColor; transform: translateY(-50%) rotate(45deg); }
      .uxbp-related-route[data-before="true"] i { right: auto; left: 2px; transform: translateY(-50%) rotate(225deg); }
      .uxbp-related-edge[data-slope="up"] .uxbp-flow-caption { bottom: calc(75% + 5px); }
      .uxbp-related-edge[data-slope="down"] .uxbp-flow-caption { top: calc(75% + 5px); bottom: auto; }
      @container uxbp-related-workflow (width > 640px) {
        .uxbp-related-edge[data-fan="true"]:not([data-slope]) .uxbp-flow-caption {
          left: auto; right: 4px; transform: none; }
        .uxbp-related-route[data-before="true"] .uxbp-related-edge[data-fan="true"]:not([data-slope]) .uxbp-flow-caption {
          left: 4px; right: auto; }
      }
      @container uxbp-related-workflow (max-width: 640px) {
        .uxbp-flow { grid-template-columns: 144px minmax(0, 1fr); grid-template-rows: none; grid-auto-rows: auto; gap: 9px 10px; }
        .uxbp-flow-source { grid-area: 1 / 1; }
        .uxbp-flow-spec { grid-area: 2 / 1; }
        .uxbp-flow-prototype { grid-area: 3 / 1; }
        .uxbp-flow-strategy { grid-area: 4 / 1; }
        .uxbp-flow-main { grid-area: 2 / 2; }
        .uxbp-flow-next { grid-area: 3 / 2; }
        .uxbp-flow-optional { grid-area: 4 / 2; }
        .uxbp-flow-return { grid-area: 5 / 2; }
        .uxbp-flow-edge { display: block; align-self: center; }
        .uxbp-flow-edge::before, .uxbp-flow-edge svg, .uxbp-flow-edge i { display: none; }
        .uxbp-related-map { display: flex; flex-direction: column; align-items: stretch; gap: 9px; }
        .uxbp-related-current { align-self: flex-start; }
        .uxbp-related-route { display: grid; grid-template-columns: 144px minmax(0, 1fr); column-gap: 10px; align-items: center; }
        .uxbp-related-route .uxbp-flow-card, .uxbp-related-route[data-before="true"] .uxbp-flow-card { grid-area: 1 / 1; }
        .uxbp-related-route .uxbp-related-edge, .uxbp-related-route[data-before="true"] .uxbp-related-edge { grid-area: 1 / 2; align-self: center; }
        .uxbp-related-edge svg, .uxbp-related-edge i { display: none; }
        .uxbp-flow-caption { position: static; display: block; max-width: min(100%, 16ic); transform: none; text-align: left; }
        .uxbp-flow-return .uxbp-flow-caption { transform: none; }
      }
      .uxbp-detail-support { display: grid; gap: 14px; }
      .uxbp-detail-support h3 { margin: 0 0 2px; color: var(--ink); font-size: 12px; font-weight: 600; }
      .uxbp-detail-support p { margin-bottom: 6px; }
      .uxbp-detail-support-nodes { display: flex; flex-wrap: wrap; gap: 5px; }
      .uxbp-detail-support-nodes .uxbp-flow-card { min-height: 36px; padding: 4px 6px; }
      .uxbp-detail-support-nodes .uxbp-art { width: 28px; height: 22px; }
      .uxbp-guide { flex: 1; min-height: 0; overflow: auto; background: var(--bg); container: uxbp-guide / inline-size; }
      .uxbp-guide-inner { max-width: 1160px; margin-inline: auto; padding: 20px 24px 28px; }
      .uxbp-guide-head { margin-bottom: 17px; }
      .uxbp-guide-head h1 { margin: 7px 0 3px; font-size: 27px; line-height: 1.2; font-weight: 600; letter-spacing: -.02em; }
      .uxbp-guide-head p, .uxbp-guide-lane p, .uxbp-guide-crossing p { margin: 0; color: var(--muted); font-size: 13px; }
      .uxbp-guide-lanes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .uxbp-guide-lane { --uxbp-guide-tone: var(--accent); display: grid; align-content: start; gap: 13px; min-width: 0;
        padding: 14px; border: .5px solid var(--line); border-radius: 14px;
        background: color-mix(in srgb, var(--uxbp-guide-tone) 3%, var(--card)); }
      .uxbp-guide-lane[data-evidence="true"] { --uxbp-guide-tone: #3f635d; }
      .uxbp-guide h2 { margin: 0; font-size: 16px; font-weight: 600; }
      .uxbp-guide-lane header p { margin-top: 3px; }
      .uxbp-guide-rail { display: grid; grid-template-columns: minmax(0, 1fr) 21px minmax(0, 1fr) 21px minmax(0, 1fr);
        min-height: 117px; align-items: center; }
      .uxbp-guide-entry-stack, .uxbp-guide-branch, .uxbp-guide-support { display: grid; gap: 5px; }
      .uxbp-guide-skill { display: flex; align-items: center; gap: 5px; min-width: 0; min-height: 37px; padding: 4px 6px;
        border: .5px solid var(--line); border-radius: 8px; background: var(--card); color: var(--ink);
        font: inherit; font-size: 11.5px; line-height: 1.35; text-align: left; overflow-wrap: anywhere; }
      button.uxbp-guide-skill { cursor: pointer; }
      button.uxbp-guide-skill:hover { border-color: var(--line-strong); background: var(--soft); }
      .uxbp-guide-skill .uxbp-art { width: 29px; height: 23px; margin: 0; border-radius: 4px; }
      .uxbp-guide-arrow { display: grid; place-items: center; color: var(--uxbp-guide-tone, var(--accent)); }
      .uxbp-guide-arrow svg { width: 16px; height: 16px; }
      .uxbp-guide-fan-in { align-self: stretch; color: var(--uxbp-guide-tone); }
      .uxbp-guide-fan-in svg { width: 100%; height: 100%; }
      .uxbp-guide-branch { padding-inline-start: 9px; border-inline-start: 1px dashed var(--line-strong); }
      .uxbp-guide h3 { margin: 0; color: var(--muted); font-size: 11.5px; font-weight: 600; }
      .uxbp-guide-skill-row { display: flex; flex-wrap: wrap; gap: 5px; }
      .uxbp-guide-skill-row .uxbp-guide-skill { flex: 0 1 auto; }
      .uxbp-guide-return { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
      .uxbp-guide-crossings { display: grid; gap: 6px; margin-top: 15px; }
      .uxbp-guide-crossing { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); align-items: center; gap: 14px;
        padding: 7px 11px; border: .5px solid var(--line); border-radius: 10px; background: var(--card); }
      .uxbp-guide-crossing .uxbp-guide-rail { min-height: 0; }
      .uxbp-guide-crossing p { font-size: 12px; }
      .uxbp-guide-support { margin-top: 14px; }
      @container uxbp-guide (max-width: 900px) {
        .uxbp-guide-lanes, .uxbp-guide-crossing { grid-template-columns: minmax(0, 1fr); }
        .uxbp-guide-lane[data-evidence="false"] .uxbp-guide-rail { min-height: 0; }
      }
      @container uxbp-guide (max-width: 540px) {
        .uxbp-guide-inner { padding: 12px 12px 20px; }
        .uxbp-guide-lane { padding: 10px; }
        .uxbp-guide-rail { grid-template-columns: minmax(0, 1fr) 16px minmax(0, 1fr) 16px minmax(0, 1fr); }
        .uxbp-guide-rail .uxbp-guide-skill { flex-wrap: wrap; gap: 3px; }
      }
      @container (max-width: 540px) {
        .uxbp-top .uxbp-guide-entry { padding-inline: 6px; font-size: 10.5px; }
        .uxbp-top .uxbp-right-top .uxbp-picker > .uxbp-btn span { max-width: 48px; }
      }
      .uxbp-sediment-page { flex: 1; min-height: 0; min-width: 0; display: flex; flex-direction: column;
        padding: 64px 18px 16px 0; background: var(--bg); overflow: hidden; }
      .uxbp-detail-head { flex: none; display: grid; gap: 8px; padding-bottom: 8px; }
      .uxbp-detail-controls, .uxbp-detail-summary { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px 16px; }
      .uxbp-detail-summary { flex-wrap: wrap; align-items: center; }
      .uxbp-detail-heading { flex: 1 1 200px; min-width: 0; }
      .uxbp-detail-back { display: inline-flex; align-items: center; gap: 6px; min-height: 28px;
        padding: 0; border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 16px; cursor: pointer; }
      .uxbp-detail-back svg { flex: none; width: 20px; height: 20px; }
      .uxbp-detail-heading h1 { margin: 0; font-size: 21px; line-height: 1.2; font-weight: 600; letter-spacing: -.01em; overflow-wrap: anywhere; }
      .uxbp-detail-heading p { margin: 4px 0 0; color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .uxbp-detail-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: flex-end; }
      .uxbp-detail-actions .uxbp-btn { min-height: 28px; padding: 0 8px; font-size: 11px; border-radius: 8px; }
      .uxbp-artifact-steps { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px;
        min-width: 0; max-width: 100%; margin: 0 0 0 auto; padding: 0; list-style: none; }
      .uxbp-artifact-steps > li { display: flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%; }
      .uxbp-artifact-steps > li > svg { flex: none; width: 12px; height: 12px; color: var(--faint); }
      .uxbp-artifact-step { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; min-width: 0; padding: 3px 8px;
        border: 0; border-radius: 8px; background: transparent; color: var(--muted); font: inherit; font-size: 12px;
        text-align: left; overflow-wrap: anywhere; cursor: pointer; }
      .uxbp-artifact-step:hover { background: var(--soft); color: var(--ink); }
      .uxbp-artifact-step-number { display: grid; flex: none; place-items: center; min-width: 20px; height: 20px; padding: 0 4px;
        border-radius: 999px; background: var(--soft); font-size: 11px; font-variant-numeric: tabular-nums; }
      .uxbp-artifact-step[aria-pressed="true"] { background: color-mix(in srgb, var(--accent) 10%, var(--card)); color: var(--ink); }
      .uxbp-artifact-step[aria-pressed="true"] .uxbp-artifact-step-number { background: var(--ink); color: var(--card); }
      .uxbp-artifact-panel { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden;
        border: 0; border-radius: 0; background: transparent; box-shadow: none; }
      .uxbp-running-state { display: flex; flex: 1; min-height: 0; flex-direction: column; align-items: center;
        justify-content: center; gap: 6px; padding: 12px; text-align: center; }
      .uxbp-running-state strong { font-size: 15px; }
      .uxbp-running-note { margin: 0; color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
      .uxbp-running-summary { margin-bottom: 4px; }
      .uxbp-session-link { margin: 0; padding: 0; border: 0; background: transparent; color: #315fbd; font: inherit; cursor: pointer; }
      .uxbp-session-link:hover, .uxbp-session-link:focus-visible { text-decoration: underline; text-underline-offset: .17em; }
      .uxbp-running-art { flex: 0 1 74px; width: 92px; min-height: 0; margin-bottom: 4px; overflow: visible; }
      .uxbp-running-art .uxbp-analysis-lens { animation: uxbp-scan 2.8s ease-in-out infinite; }
      @keyframes uxbp-scan { 0%, 100% { transform: translate(-10px, -6px); } 50% { transform: translate(5px, 10px); } }
      @media (prefers-reduced-motion: reduce) {
        .uxbp-running-art .uxbp-analysis-lens, .uxbp-step-spinner { animation: none; }
      }
      .uxbp-artifact-toolbar { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 0; }
      .uxbp-artifact-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
      .uxbp-prototype-footer { display: grid; justify-items: start; gap: 6px; margin-top: 16px; }
      .uxbp-prototype-notice { margin: 0; color: var(--muted); font-size: 12px; }
      .uxbp-artifact-meta { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--muted); font-size: 11px; }
      .uxbp-artifact-meta strong { color: var(--ink); font-size: 13px; font-weight: 600; }
      .uxbp-artifact-scroll { flex: 1; min-height: 0; overflow: auto; padding: 8px 0 20px; }
      .uxbp-artifact-reading { position: relative; flex: 1; min-height: 0; display: flex; }
      .uxbp-artifact-reading > .uxbp-artifact-scroll { position: relative; min-width: 0; }
      .uxbp-artifact-reading[data-outline="true"] > .uxbp-artifact-scroll { padding-inline-end: 54px; }
      .uxbp-artifact-outline { position: absolute; inset: 8px 0 8px auto; width: 44px; display: flex;
        flex-direction: column; overflow: auto; }
      .uxbp-artifact-outline > :first-child { margin-block-start: auto; }
      .uxbp-artifact-outline > :last-child { margin-block-end: auto; }
      .uxbp-outline-marker { flex: none; width: 100%; height: 24px; display: flex; align-items: center; justify-content: flex-end;
        padding: 0 5px 0 0; border: 0; border-radius: 6px; background: transparent; cursor: pointer; }
      .uxbp-outline-marker::after { content: ''; width: 15px; height: 4px; border-radius: 3px;
        background: color-mix(in srgb, var(--faint) 55%, var(--card)); }
      .uxbp-outline-marker[data-level="1"]::after { width: 24px; }
      .uxbp-outline-marker[data-level="3"]::after { width: 10px; }
      .uxbp-outline-marker[aria-current="location"]::after { background: var(--muted); }
      .uxbp-outline-marker:is(:hover, :focus-visible)::after { background: var(--ink); }
      .uxbp-outline-hint { position: absolute; z-index: 1; inset-inline-end: 44px; transform: translateY(-50%);
        max-width: min(220px, calc(100% - 54px)); padding: 5px 10px; border: .5px solid var(--line-strong);
        border-radius: 7px; background: var(--card); color: var(--ink); box-shadow: var(--shadow);
        font-size: 12px; overflow-wrap: anywhere; pointer-events: none; }
      @media (pointer: coarse) { .uxbp-outline-marker { height: 44px; } }
      .uxbp-artifact-edit { flex: 1; min-height: 0; width: 100%; resize: none; padding: 8px 0 20px; border: 0; outline: 0;
        background: transparent; color: var(--ink); font: 12.5px/1.65 ui-monospace, SFMono-Regular, Menlo, monospace; }
      .uxbp-artifact-error { flex: none; margin: 0 0 8px; padding: 7px 9px; border-radius: 8px; color: var(--dsw-alias-state-error-primary, #a52c28);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #a52c28) 8%, var(--card)); font-size: 11px; }
      .uxbp-detail-composer { flex: none; align-self: center; width: min(440px, 100%); display: flex; align-items: flex-end; gap: 8px; margin-top: 12px; padding: 6px 8px;
        border: .5px solid var(--line); border-radius: 18px; background: var(--card); box-shadow: var(--shadow); }
      .uxbp-detail-composer textarea { flex: 1; min-width: 0; min-height: 28px; max-height: 90px; field-sizing: content; resize: none; padding: 4px 6px; border: 0; outline: 0;
        background: transparent; color: var(--ink); font: inherit; font-size: 12.5px; line-height: 19px; }
      .uxbp-detail-composer .uxbp-run { flex: none; width: 28px; height: 28px; min-height: 28px; padding: 0; border-radius: 50%; }
      .uxbp-md { display: flow-root; color: var(--ink); font-size: 14px; line-height: 1.75; overflow-wrap: anywhere; }
      .uxbp-md :is(h1, h2, h3, h4, h5, h6) { margin: 1.35em 0 .5em; color: var(--ink); line-height: 1.4; font-weight: 650; }
      .uxbp-md h1 { font-size: 24px; margin-bottom: .7em; }
      .uxbp-md h2 { font-size: 19px; margin-top: 1.45em; }
      .uxbp-md h3 { font-size: 16px; }
      .uxbp-md :is(h4, h5, h6) { font-size: 14px; color: var(--muted); }
      .uxbp-md p { margin: .7em 0; white-space: pre-wrap; }
      .uxbp-md ul, .uxbp-md ol { margin: .65em 0 .9em; padding-inline-start: 1.45em; }
      .uxbp-md li + li { margin-top: .28em; }
      .uxbp-md pre { margin: .85em 0; padding: 10px 12px; overflow: auto; border-radius: 8px;
        background: var(--soft); font: 12px/1.65 ui-monospace, SFMono-Regular, Menlo, monospace; }
      .uxbp-md .uxbp-md-table { white-space: pre; }
      .uxbp-md > :first-child { margin-top: 0; }
      .uxbp-md > :last-child { margin-bottom: 0; }
      .uxbp-sediment { flex: 1; min-height: 0; overflow: auto; padding: 12px 14px; display: grid; gap: 10px; align-content: start; }
      .uxbp-sediment-head { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding-bottom: 12px; }
      .uxbp-search { display: flex; align-items: center; gap: 7px; box-sizing: border-box; width: 280px; max-width: 100%; height: 38px;
        margin-inline-start: auto; padding: 0 11px;
        border: .5px solid var(--line); border-radius: 10px; background: var(--card); color: var(--muted); }
      .uxbp-search:focus-within { border-color: var(--line-strong); }
      .uxbp-search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 13px; }
      .uxbp-search input::placeholder { color: var(--faint); }
      .uxbp-seg { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 3px; border-radius: 10px; background: var(--soft); }
      .uxbp-seg button { height: 30px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; color: var(--muted);
        font: inherit; font-size: 12px; white-space: nowrap; cursor: pointer; transition: background .18s, color .18s; }
      .uxbp-seg button:hover { color: var(--ink); background: color-mix(in srgb, var(--card) 55%, transparent); }
      .uxbp-seg button[data-on="true"] { background: var(--card); color: var(--ink); box-shadow: var(--shadow); }
      .uxbp-seg-count { margin-inline-start: 6px; opacity: .75; font-variant-numeric: tabular-nums; }
      .uxbp-sediment-board { flex: 1; min-height: 0; overflow: auto; padding: 16px 0; display: grid; gap: 14px;
        grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); align-content: start; }
      .uxbp-sediment-card { display: flex; flex-direction: column; gap: 8px; min-height: 150px; padding: 15px;
        border: 0; border-radius: 16px; background: var(--card); box-shadow: var(--shadow); color: var(--ink);
        text-align: left; font: inherit; cursor: pointer; transition: background .18s, box-shadow .18s; }
      .uxbp-sediment-card:hover { background: color-mix(in srgb, var(--soft) 62%, var(--card)); box-shadow: 0 14px 34px -16px rgb(0 0 0 / .24); }
      .uxbp-sediment-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .uxbp-sediment-card-head strong { font-size: 14px; line-height: 21px; font-weight: 600; }
      .uxbp-sediment-skills { margin-top: auto; color: var(--muted); font-size: 12px; line-height: 18px; }
      .uxbp-sediment-table { flex: 1; min-height: 0; overflow: auto; border: .5px solid var(--line); border-radius: 16px; background: var(--card); }
      .uxbp-sediment-table-head, .uxbp-sediment-row { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr) 112px;
        gap: 14px; align-items: center; width: 100%; padding: 0 16px; }
      .uxbp-sediment-table-head { position: sticky; top: 0; z-index: 1; min-height: 38px; color: var(--muted);
        font-size: 11px; background: var(--card); border-bottom: .5px solid var(--line); }
      .uxbp-sediment-row { min-height: 58px; border: 0; border-bottom: .5px solid var(--line); border-radius: 0;
        background: var(--card); color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
      .uxbp-sediment-row:last-child { border-bottom: 0; }
      .uxbp-sediment-row:hover { background: var(--soft); }
      .uxbp-sediment-task { min-width: 0; }
      .uxbp-sediment-task strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; }
      .uxbp-sediment-task span { display: block; margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--faint); font-size: 10.5px; }
      .uxbp-sediment-skill { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 11.5px; }
      .uxbp-sediment-time { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .uxbp-taskcard { display: flex; align-items: center; gap: 12px; padding: 13px 16px; border: 0;
        border-radius: 16px; background: var(--card); box-shadow: var(--shadow); cursor: pointer; text-align: left; }
      .uxbp-taskcard:hover { background: var(--soft); box-shadow: none; }
      .uxbp-taskcard-main { flex: 1; min-width: 0; }
      .uxbp-taskcard-main strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
      .uxbp-taskcard-main span { display: block; margin-top: 3px; color: var(--muted); font-size: 11px; }
      .uxbp-status { flex: none; padding: 3px 8px; border-radius: 999px; background: var(--soft); color: var(--muted); font-size: 11px; }
      .uxbp-status[data-status="active"] { color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--card)); }
      .uxbp-status[data-status="completed"] { color: #216b51; background: #edf7f1; }
      @container (max-width: 760px) {
        .uxbp-top { right: 18px; }
        .uxbp-assistant-fab { right: 18px; }
        .uxbp-body { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) 1px minmax(0, 42%); padding-top: 74px; }
        .uxbp-left { padding: 0 18px 12px; }
        .uxbp-plane { padding-top: 24px; }
        .uxbp-aside { padding: 12px 18px 16px; }
        .uxbp-task-detail { padding-inline: 12px; }
        .uxbp-sediment-page { padding-right: 12px; padding-bottom: 12px; }
      }
      @container (max-width: 700px) {
        .uxbp-left { --uxbp-card-width: 148px; }
        .uxbp-top { position: relative; top: auto; left: auto; right: auto; margin: 10px 10px 0; }
        .uxbp-body { padding-top: 10px; }
        .uxbp-left { padding-inline: 10px; }
        .uxbp-aside { padding-inline: 10px; }
        .uxbp-left { padding-top: 0; }
        .uxbp-title { display: none; }
        .uxbp-card { min-height: 178px; }
        .uxbp-plane { padding: 16px 20px 120px; }
        .uxbp-picker > span { max-width: 100px; }
      }
      .uxbp-body[data-view="detail"], .uxbp-body[data-view="skill-detail"], .uxbp-body[data-view="guide"], .uxbp-body[data-view="shared-detail"] { padding-top: 0; }
      .uxbp-body[data-view="shared-detail"] { position: relative; grid-template-columns: minmax(0, 1fr) 336px; grid-template-rows: minmax(0, 1fr); }
      @container (max-width: 760px) {
        .uxbp-body[data-view="shared-detail"] { grid-template-columns: minmax(0, 1fr); }
        .uxbp-shared-actions .uxbp-shared-comment-toggle, .uxbp-shared-comments .uxbp-shared-comment-close { display: inline-flex; }
        .uxbp-shared-comments { position: absolute; inset-block: 0; inset-inline-end: 0; z-index: 5;
          width: min(336px, calc(100% - 40px)); box-shadow: -8px 0 24px rgb(0 0 0 / .1); }
        .uxbp-shared-comments[data-open="false"] { display: none; }
      }
    `

    function button(active) {
      return { background: active ? 'var(--accent)' : undefined, color: active ? '#fff' : undefined }
    }

    function PanelIcon() {
      return h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': true },
        h('path', { d: 'M12 2.5 21.5 12 12 21.5 2.5 12Z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round' }),
        h('circle', { cx: 12, cy: 12, r: 2, fill: 'currentColor' }))
    }

    function Icon({ path }) {
      return h('svg', { viewBox: '0 0 24 24', width: 15, height: 15, 'aria-hidden': true },
        h('path', { d: path, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    async function api(query, body, signal) {
      const response = await fetch(endpoint + (query ? '?' + new URLSearchParams(query) : ''), body ? {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
      } : { signal })
      const raw = await response.text()
      let data = {}
      try { data = raw ? JSON.parse(raw) : {} } catch { data = {} }
      if (!response.ok) throw Object.assign(new Error(data.error || ('HTTP ' + response.status)), { code: data.code })
      return data
    }

    async function uploadFile(sessionId, file) {
      const query = new URLSearchParams({ sessionId, name: file.name })
      if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) query.set('mediaType', file.type)
      const url = new URL('api/session/uploadFileBinary', document.baseURI)
      url.search = query.toString()
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file, credentials: 'include' })
      if (!response.ok) throw new Error(file.name + ' · HTTP ' + response.status)
      const result = await response.json()
      if (!result.ok || !result.value?.receiptId) throw new Error(file.name + ' · ' + (result.error?.message || '上传失败'))
      return { type: 'file', receiptId: result.value.receiptId }
    }

    const skillArt = {
      uxs: {
        background: '#ece9df', ink: '#5c5743',
        scene: () => [
          h('path', { d: 'M26 105c35-13 25-48 67-48s35 35 76 13M93 57c23 0 26-27 64-27', stroke: '#b9b39a', strokeDasharray: '3 4' }),
          h('circle', { cx: 91, cy: 67, r: 38, fill: '#dbd5bf', stroke: 'none' }),
          h('circle', { cx: 86, cy: 61, r: 34, fill: '#fffdf5' }),
          h('path', { d: 'M86 32v7m0 44v7M57 61h7m44 0h7M65 40l5 5m33 33 5 5', stroke: '#b8ae91' }),
          h('path', { d: 'm99 46-8 23-23 8 8-23z', fill: '#8e9268' }),
          h('path', { d: 'm99 46-8 23-15-15z', fill: '#d3d7b5', stroke: 'none' }),
          h('circle', { cx: 28, cy: 105, r: 5, fill: '#8e9268' }),
          h('rect', { x: 146, y: 19, width: 30, height: 22, rx: 4, fill: '#faf8ef' }),
          h('path', { d: 'm154 30 5 4 9-9M149 91h25m-25 6h18' }),
        ],
      },
      stories: {
        background: '#e5eee7', ink: '#385145',
        scene: () => [
          h('path', { d: 'M48 57h22m35 0h20M48 95h22', stroke: '#91b09f' }),
          h('circle', { cx: 35, cy: 45, r: 12, fill: '#fffdf7' }),
          h('circle', { cx: 35, cy: 41, r: 4, fill: '#9cb6a4', stroke: 'none' }),
          h('path', { d: 'M28 52c0-9 14-9 14 0', fill: '#cbded3' }),
          h('rect', { x: 62, y: 30, width: 50, height: 65, rx: 5, fill: '#cbded3', transform: 'rotate(-7 62 30)' }),
          h('rect', { x: 68, y: 35, width: 50, height: 65, rx: 5, fill: '#fffdf7' }),
          h('rect', { x: 75, y: 44, width: 21, height: 8, rx: 3, fill: '#aac5b1', stroke: 'none' }),
          h('path', { d: 'M76 63h31m-31 7h25m-25 12h19' }),
          h('rect', { x: 130, y: 53, width: 47, height: 60, rx: 5, fill: '#f8eee0' }),
          h('path', { d: 'm138 67 3 3 5-6m-8 19 3 3 5-6M151 67h18m-18 16h13M34 88v14m-7-7h14' }),
        ],
      },
      'journey-analysis': {
        background: '#f0e8df', ink: '#67513f',
        scene: () => [
          h('rect', { x: 23, y: 25, width: 154, height: 89, rx: 6, fill: '#fffaf3' }),
          h('path', { d: 'M35 46h130M71 46v57m44-57v57', stroke: '#d8c6b4', strokeDasharray: '3 4' }),
          h('path', { d: 'M36 87c14-26 25-24 38-10s20 17 36-10 32-14 52-26', stroke: '#b77d54', strokeWidth: 2.5 }),
          h('circle', { cx: 39, cy: 82, r: 5, fill: '#e4bf96' }),
          h('circle', { cx: 94, cy: 81, r: 5, fill: '#c8b8a8' }),
          h('circle', { cx: 150, cy: 48, r: 5, fill: '#8f9e78' }),
          h('path', { d: 'M34 35h22m24 0h20m25 0h26M35 102h19m24 0h20m26 0h24', strokeOpacity: .5 }),
          h('rect', { x: 123, y: 90, width: 54, height: 29, rx: 4, fill: '#e7d5bf' }),
          h('path', { d: 'M132 101h34m-34 7h23' }),
        ],
      },
      'solution-swimlane': {
        background: '#eae5e0', ink: '#5f5247',
        scene: () => [
          h('rect', { x: 23, y: 26, width: 153, height: 89, rx: 5, fill: '#fffaf5' }),
          h('path', { d: 'M23 55h153M23 85h153M47 26v89', stroke: '#c8bcb0' }),
          h('circle', { cx: 35, cy: 40, r: 5, fill: '#d6c5b5' }),
          h('circle', { cx: 35, cy: 70, r: 5, fill: '#b8c8bd' }),
          h('circle', { cx: 35, cy: 100, r: 5, fill: '#c7c3d4' }),
          h('path', { d: 'M81 41h26v30h22m14 9v20h-28m-32 0H62', stroke: '#94775c' }),
          h('rect', { x: 57, y: 33, width: 25, height: 16, rx: 3, fill: '#e8cfb3' }),
          h('rect', { x: 129, y: 63, width: 30, height: 16, rx: 3, fill: '#cbded3' }),
          h('rect', { x: 84, y: 92, width: 31, height: 16, rx: 3, fill: '#ddd4e6' }),
          h('path', { d: 'm123 67 5 4-5 4m-3 21-5 4 5 4M63 41h12m62 30h14m-60 29h17' }),
        ],
      },
      edge: {
        background: '#e9ecdf', ink: '#535d43',
        scene: () => [
          h('path', { d: 'M24 43h36q15 0 15 15v30q0 13 16 13h64', stroke: '#9aab86', strokeWidth: 2 }),
          h('path', { d: 'M89 42h68m-6-5 6 5-6 5', stroke: '#b7bda9', strokeDasharray: '3 4' }),
          h('rect', { x: 28, y: 31, width: 32, height: 25, rx: 4, fill: '#fffdf6' }),
          h('rect', { x: 99, y: 20, width: 67, height: 58, rx: 5, fill: '#fffdf6' }),
          h('path', { d: 'm132 30 9 17h-18z', fill: '#e7cea6', stroke: '#8a7654' }),
          h('path', { d: 'M132 36v4m0 3v1M111 56h42m-36 6h28' }),
          h('circle', { cx: 158, cy: 101, r: 13, fill: '#8b9b71' }),
          h('path', { d: 'M153 96a7 7 0 1 1-1 8m0-6v6h6', stroke: '#fffdf6', strokeWidth: 2 }),
          h('path', { d: 'M31 96h23m-23 6h16', strokeOpacity: .5 }),
        ],
      },
      board: {
        background: '#e5ebf3', ink: '#394f69',
        scene: () => [
          h('rect', { x: 32, y: 25, width: 112, height: 87, rx: 5, fill: '#c7d4e5', transform: 'rotate(-5 32 25)', stroke: 'none' }),
          h('rect', { x: 42, y: 22, width: 112, height: 88, rx: 5, fill: '#fffdf8' }),
          h('rect', { x: 51, y: 31, width: 40, height: 45, rx: 3, fill: '#cdd9e7', stroke: 'none' }),
          h('path', { d: 'm51 69 16-18 13 11 11-9v23H51z', fill: '#8ca5bc', stroke: 'none' }),
          h('circle', { cx: 79, cy: 42, r: 5, fill: '#fff7e4', stroke: 'none' }),
          h('path', { d: 'M103 40h38m-38 8h27m-27 13h32m-32 6h18' }),
          h('rect', { x: 54, y: 87, width: 21, height: 13, rx: 2, fill: '#9caf9c', stroke: 'none' }),
          h('rect', { x: 80, y: 87, width: 21, height: 13, rx: 2, fill: '#d5b999', stroke: 'none' }),
          h('rect', { x: 106, y: 87, width: 21, height: 13, rx: 2, fill: '#b6a7c2', stroke: 'none' }),
          h('path', { d: 'm143 80 27 6-8 30-27-6z', fill: '#e4d7c2' }),
          h('path', { d: 'm146 100 9-10 3 13m-11-5 10 3' }),
        ],
      },
      'knowledge-wiki': {
        background: '#eee9dd', ink: '#635a43',
        scene: () => [
          h('rect', { x: 119, y: 28, width: 44, height: 67, rx: 4, fill: '#d9d0b7', transform: 'rotate(8 119 28)' }),
          h('rect', { x: 124, y: 25, width: 40, height: 65, rx: 4, fill: '#fbf7ec' }),
          h('path', { d: 'M132 38h23m-23 7h18' }),
          h('path', { d: 'M28 48q32-12 64 2 32-14 64-2v61q-32-11-64 2-32-13-64-2z', fill: '#fffdf6' }),
          h('path', { d: 'M92 50v61M39 62q21-6 42 1m-42 11q21-6 42 1m-42 11q21-6 31-1M104 63q21-6 40-1m-40 12q21-6 40-1m-40 12q21-6 31-3', stroke: '#a99d7f' }),
          h('path', { d: 'M67 44v25l7-5 7 7V44', fill: '#a5b69a', stroke: 'none' }),
          h('circle', { cx: 156, cy: 103, r: 15, fill: '#b5c1a5' }),
          h('path', { d: 'M150 103h12m-6-6v12' }),
        ],
      },
      'journey-metrics': {
        background: '#e5ecec', ink: '#3d5c60',
        scene: () => [
          h('path', { d: 'M24 44h151M43 44v26m54-26v26m59-26v26', stroke: '#9bb9b9' }),
          ...[43,97,156].map(cx => h('circle', { key: cx, cx, cy: 44, r: 6, fill: '#789f9f' })),
          h('rect', { x: 29, y: 77, width: 141, height: 35, rx: 5, fill: '#fffdf7' }),
          h('path', { d: 'M39 102h118', stroke: '#c4d7d3' }),
          h('path', { d: 'm42 95 19-7 19 4 22-12 20 5 30-16', stroke: '#487b80', strokeWidth: 2 }),
          h('rect', { x: 32, y: 20, width: 24, height: 11, rx: 3, fill: '#c2d7cf', stroke: 'none' }),
          h('rect', { x: 85, y: 20, width: 24, height: 11, rx: 3, fill: '#e1c8ab', stroke: 'none' }),
          h('rect', { x: 144, y: 20, width: 24, height: 11, rx: 3, fill: '#c4cddd', stroke: 'none' }),
          h('circle', { cx: 152, cy: 69, r: 5, fill: '#f7eee0' }),
        ],
      },
      'objective-data-analysis': {
        background: '#e5ebf3', ink: '#394f69',
        scene: () => [
          h('rect', { x: 27, y: 31, width: 107, height: 81, rx: 5, fill: '#cad7e6', stroke: 'none' }),
          h('rect', { x: 22, y: 25, width: 107, height: 81, rx: 5, fill: '#fbfcff' }),
          h('path', { d: 'M22 41h107M33 33h34M35 91h79', stroke: '#9eafc5' }),
          ...[22,40,31,51].map((height, index) => h('rect', { key: index, x: 39 + index * 19, y: 91 - height, width: 11, height, rx: 2, fill: index === 3 ? '#6386b1' : '#becfe3', stroke: 'none' })),
          h('rect', { x: 139, y: 43, width: 37, height: 49, rx: 4, fill: '#f8f1e5' }),
          h('path', { d: 'M145 54h24m-24 9h24m-24 9h24m-24 9h24m-12-29v31', stroke: '#b3a58d' }),
          h('path', { d: 'M142 103h30m-30 6h21', strokeOpacity: .5 }),
        ],
      },
      'subjective-feedback-analysis': {
        background: '#eee7ef', ink: '#5a4968',
        scene: () => [
          h('path', { d: 'M70 54h24q10 0 10 14v21m32-30h-22q-10 0-10 30', stroke: '#af9bb8', strokeDasharray: '3 4' }),
          h('path', { d: 'M25 27h57v35H56l-12 10v-10H25z', fill: '#fffaf7' }),
          h('path', { d: 'M118 30h55v36h-11v9l-13-9h-31z', fill: '#dfd1e9' }),
          h('path', { d: 'M35 39h34m-34 9h22m72-5h33m-33 9h22' }),
          h('rect', { x: 62, y: 85, width: 85, height: 30, rx: 5, fill: '#fffaf7' }),
          h('circle', { cx: 76, cy: 100, r: 6, fill: '#b7c8b5', stroke: 'none' }),
          h('circle', { cx: 96, cy: 100, r: 6, fill: '#e4c3a3', stroke: 'none' }),
          h('circle', { cx: 116, cy: 100, r: 6, fill: '#b8a3cb', stroke: 'none' }),
          h('path', { d: 'M131 96v8m-4-4h8' }),
        ],
      },
      'experience-heuristic-analysis': {
        background: '#ece9df', ink: '#5c5743',
        scene: () => [
          h('rect', { x: 26, y: 27, width: 102, height: 79, rx: 5, fill: '#fffdf6' }),
          h('path', { d: 'M26 43h102M36 35h18M37 54h29m-29 9h21', strokeOpacity: .55 }),
          h('rect', { x: 37, y: 75, width: 45, height: 20, rx: 3, fill: '#d3d9c4', stroke: 'none' }),
          h('circle', { cx: 123, cy: 68, r: 27, fill: '#f7f5ec', fillOpacity: .95, strokeWidth: 2 }),
          h('path', { d: 'm143 88 24 24', stroke: '#8b9273', strokeWidth: 9 }),
          h('path', { d: 'm143 88 24 24', strokeWidth: 1.4 }),
          h('rect', { x: 109, y: 59, width: 27, height: 17, rx: 3, fill: '#ecd1ad' }),
          h('path', { d: 'M123 63v5m0 4v1M37 114h46', strokeOpacity: .6 }),
        ],
      },
      'evidence-govern': {
        background: '#e5eee7', ink: '#385145',
        scene: () => [
          h('rect', { x: 28, y: 29, width: 56, height: 70, rx: 4, fill: '#c8dbcf', transform: 'rotate(-8 28 29)' }),
          h('rect', { x: 37, y: 32, width: 56, height: 70, rx: 4, fill: '#fffdf7' }),
          h('path', { d: 'M47 45h34m-34 8h23M47 67h34m-34 8h23m-23 14h20', strokeOpacity: .65 }),
          h('path', { d: 'M97 68h18m-5-4 5 4-5 4', stroke: '#8daa96' }),
          h('path', { d: 'm144 37 29 10v25q0 23-29 34-29-11-29-34V47z', fill: '#d0e2d5' }),
          h('path', { d: 'm144 44 22 8v20q0 17-22 27-22-10-22-27V52z', stroke: '#8baa94' }),
          h('path', { d: 'm132 70 8 8 16-20', stroke: '#427761', strokeWidth: 3 }),
          h('rect', { x: 43, y: 109, width: 44, height: 7, rx: 3, fill: '#e2c8a7', stroke: 'none' }),
        ],
      },
      'root-cause-synthesis': {
        background: '#eee7ef', ink: '#5a4968',
        scene: () => [
          h('path', { d: 'M40 41h31l28 32m59-32h-31L99 73m-59 1h59m59 0H99m0 0v24', stroke: '#ab95b8', strokeWidth: 2 }),
          ...[[25,28],[144,28],[21,61],[148,61]].map(([x,y], index) => h('rect', { key: index, x, y, width: 30, height: 24, rx: 4, fill: index % 2 ? '#dfd1e9' : '#fffaf6' })),
          h('circle', { cx: 99, cy: 73, r: 15, fill: '#fffaf6', stroke: '#8c72a4', strokeWidth: 2 }),
          h('circle', { cx: 99, cy: 73, r: 5, fill: '#a58ab9', stroke: 'none' }),
          h('rect', { x: 72, y: 101, width: 54, height: 18, rx: 4, fill: '#d4c2e1' }),
          h('path', { d: 'M83 110h31M33 39h14m105 0h14M29 73h14m113 0h14' }),
          h('path', { d: 'M51 117h10m76 0h13', strokeOpacity: .4 }),
        ],
      },
      'business-impact': {
        background: '#f0e8df', ink: '#67513f',
        scene: () => [
          h('rect', { x: 28, y: 28, width: 118, height: 80, rx: 5, fill: '#fffaf3' }),
          h('path', { d: 'M41 94h92M41 43v51', stroke: '#bba58c' }),
          h('rect', { x: 52, y: 75, width: 15, height: 19, rx: 2, fill: '#dccaaf', stroke: 'none' }),
          h('rect', { x: 78, y: 62, width: 15, height: 32, rx: 2, fill: '#c6b18e', stroke: 'none' }),
          h('rect', { x: 104, y: 49, width: 15, height: 45, rx: 2, fill: '#b38d66', stroke: 'none' }),
          h('path', { d: 'm51 67 28-17 24 1 21-15m-8 0h8v8', stroke: '#92704d', strokeWidth: 2 }),
          h('circle', { cx: 151, cy: 93, r: 21, fill: '#d8c29a' }),
          h('circle', { cx: 151, cy: 93, r: 14, stroke: '#f8efdc' }),
          h('path', { d: 'm147 86 4 6 4-6m-4 6v9m-5-7h10m-10 4h10' }),
          h('path', { d: 'M40 117h78', strokeOpacity: .4 }),
        ],
      },
      'outcome-validation-recheck': {
        background: '#e5ecec', ink: '#3d5c60',
        scene: () => [
          h('rect', { x: 24, y: 37, width: 63, height: 65, rx: 5, fill: '#fffdf7' }),
          h('rect', { x: 114, y: 37, width: 63, height: 65, rx: 5, fill: '#f7faf6' }),
          h('path', { d: 'M34 49h31m-31 7h20m90-7h20m-40 7h31', strokeOpacity: .55 }),
          h('path', { d: 'm34 87 12-7 12 4 18-12', stroke: '#b7a58a', strokeWidth: 2 }),
          h('path', { d: 'm124 87 12-10 12 2 18-15', stroke: '#5b8d80', strokeWidth: 2 }),
          h('path', { d: 'M88 66h21m-5-4 5 4-5 4' }),
          h('path', { d: 'M53 29c26-21 58-21 88-2m-7-9 7 9-11 1', stroke: '#9bb9b4' }),
          h('circle', { cx: 148, cy: 105, r: 14, fill: '#6f9a88' }),
          h('path', { d: 'm141 105 5 5 9-11', stroke: '#fffdf7', strokeWidth: 2 }),
        ],
      },
      'evidence-archive': {
        background: '#ece9df', ink: '#5c5743',
        scene: () => [
          h('rect', { x: 51, y: 22, width: 49, height: 65, rx: 4, fill: '#d5c7b1', transform: 'rotate(-10 51 22)' }),
          h('rect', { x: 72, y: 19, width: 49, height: 64, rx: 4, fill: '#fffdf6' }),
          h('path', { d: 'M81 32h28m-28 8h21m-21 8h26', strokeOpacity: .6 }),
          h('path', { d: 'M41 71h111v44H41z', fill: '#c8d0b4' }),
          h('rect', { x: 35, y: 63, width: 123, height: 14, rx: 4, fill: '#e2e5d5' }),
          h('rect', { x: 75, y: 85, width: 43, height: 17, rx: 3, fill: '#fffdf6' }),
          h('path', { d: 'M84 94h25M162 37v19m-5-5 5 5 5-5' }),
          h('path', { d: 'M26 121h147', strokeOpacity: .3 }),
        ],
      },
      'data-visualization': {
        background: '#e5ebf3', ink: '#394f69',
        scene: () => [
          h('rect', { x: 25, y: 25, width: 150, height: 90, rx: 5, fill: '#fbfcff' }),
          h('path', { d: 'M25 40h150M36 32h29', stroke: '#a7b8cd' }),
          h('circle', { cx: 64, cy: 76, r: 24, fill: '#d5dfed', stroke: 'none' }),
          h('path', { d: 'M64 52a24 24 0 0 1 24 24H64z', fill: '#7593b8', stroke: 'none' }),
          h('circle', { cx: 64, cy: 76, r: 12, fill: '#fbfcff', stroke: 'none' }),
          h('rect', { x: 105, y: 53, width: 52, height: 7, rx: 3, fill: '#c0cddf', stroke: 'none' }),
          h('rect', { x: 105, y: 66, width: 36, height: 7, rx: 3, fill: '#d9c6ab', stroke: 'none' }),
          h('path', { d: 'M105 101h54M105 88l13 7 14-13 13 3 13-10', stroke: '#7392b7', strokeWidth: 2 }),
          h('path', { d: 'M44 106h15m10 0h15', stroke: '#a7b8cd' }),
        ],
      },
      'prd-review': {
        background: '#e5eee7',
        ink: '#385145',
        scene: () => [
          h('path', { d: 'M16 101H182M33 108H165M49 115H151', stroke: '#c5d6cc' }),
          h('rect', { x: 54, y: 29, width: 74, height: 87, rx: 5, fill: '#cbded3', transform: 'rotate(-12 54 29)' }),
          h('rect', { x: 69, y: 21, width: 75, height: 90, rx: 5, fill: '#f8fbf5', transform: 'rotate(7 69 21)' }),
          h('rect', { x: 57, y: 27, width: 77, height: 89, rx: 5, fill: '#fffdf7' }),
          h('path', { d: 'M69 41H107M69 47H92M84 62h35M84 78h27M84 94h31', strokeOpacity: .55 }),
          h('rect', { x: 66, y: 69, width: 59, height: 16, rx: 3, fill: '#e5eee3', stroke: 'none' }),
          h('path', { d: 'M70 62l2 2 5-5m-7 19 2 2 5-5m-8 22h7v-7h-7zM84 78h27', stroke: '#427761' }),
          h('path', { d: 'M143 53h18v24l-5-4h-13z', fill: '#f3d9aa' }),
          h('path', { d: 'M148 60h8m-8 5h5' }),
          h('circle', { cx: 144, cy: 102, r: 15, fill: '#427761', stroke: '#e5eee7', strokeWidth: 3 }),
          h('path', { d: 'm137 102 5 5 8-9', stroke: '#fffdf7', strokeWidth: 2.5 }),
        ],
      },
      'problem-framing': {
        background: '#eee7ef',
        ink: '#5a4968',
        scene: () => [
          h('path', { d: 'M24 23h151M24 117h151', stroke: '#d6c9dd', strokeDasharray: '2 5' }),
          h('path', { d: 'M60 45c30 0 19 25 43 25M62 69h41M61 94c29 0 16-24 42-24', stroke: '#9c88ad' }),
          h('rect', { x: 24, y: 32, width: 35, height: 23, rx: 4, fill: '#f9e2d6', transform: 'rotate(-8 24 32)' }),
          h('rect', { x: 22, y: 58, width: 40, height: 22, rx: 4, fill: '#fffaf5' }),
          h('rect', { x: 28, y: 85, width: 34, height: 22, rx: 4, fill: '#ded3ea', transform: 'rotate(6 28 85)' }),
          h('path', { d: 'M33 39l14-2m-12 7 9-1m-12 22h12m-12 6h21m-15 24 14 2' }),
          h('path', { d: 'm95 65 6 5-6 5' }),
          h('rect', { x: 115, y: 38, width: 63, height: 69, rx: 6, fill: '#d6c9df', stroke: 'none' }),
          h('rect', { x: 109, y: 33, width: 64, height: 69, rx: 6, fill: '#fdf9fb' }),
          h('path', { d: 'M109 49h64', strokeOpacity: .55 }),
          h('rect', { x: 121, y: 58, width: 40, height: 11, rx: 3, fill: '#a28cb4', stroke: 'none' }),
          h('path', { d: 'M141 69v8m-13 6v-6h26v6' }),
          h('rect', { x: 120, y: 82, width: 16, height: 10, rx: 2, fill: '#e7dbea' }),
          h('rect', { x: 146, y: 82, width: 16, height: 10, rx: 2, fill: '#f6e3d8' }),
        ],
      },
      'page-spec': {
        background: '#e5ebf3',
        ink: '#394f69',
        scene: () => [
          h('path', { d: 'M25 31v82m-4-76h8m-8 69h8M37 121h96m-93-4v8m89-8v8', stroke: '#8298b5' }),
          h('rect', { x: 44, y: 34, width: 112, height: 76, rx: 6, fill: '#c7d4e5', stroke: 'none' }),
          h('rect', { x: 38, y: 28, width: 112, height: 76, rx: 6, fill: '#fbfcff' }),
          h('path', { d: 'M38 42h112M66 42v62', strokeOpacity: .6 }),
          h('path', { d: 'M46 35h1m5 0h1m5 0h1m-13 19h12m-12 9h9m-9 9h10m18-19h29' }),
          h('rect', { x: 74, y: 62, width: 60, height: 30, rx: 3, fill: '#e9eff7', stroke: '#7892b4', strokeDasharray: '3 3' }),
          h('path', { d: 'M112 67l16-13m-16 36 16 7', stroke: '#6f8bad' }),
          h('rect', { x: 126, y: 51, width: 56, height: 49, rx: 6, fill: '#fffdf8', stroke: '#5275a8', strokeWidth: 2 }),
          h('rect', { x: 133, y: 58, width: 42, height: 14, rx: 3, fill: '#d3e0f2', stroke: 'none' }),
          h('path', { d: 'M134 79h29m-29 5h20', strokeOpacity: .7 }),
          h('rect', { x: 154, y: 88, width: 19, height: 6, rx: 2, fill: '#5275a8', stroke: 'none' }),
        ],
      },
      'ux-proto-g': {
        background: '#e4eeeb',
        ink: '#41665f',
        scene: () => [
          h('rect', { x: 40, y: 37, width: 124, height: 76, rx: 7, fill: '#bfd5ce', stroke: 'none' }),
          h('rect', { x: 34, y: 31, width: 124, height: 76, rx: 7, fill: '#fcfffc' }),
          h('path', { d: 'M34 47h124M60 47v60M43 39h1m5 0h1m5 0h1m-12 19h8m-8 9h10m-10 9h7' }),
          h('rect', { x: 69, y: 57, width: 77, height: 17, rx: 3, fill: '#daebe1', stroke: 'none' }),
          h('path', { d: 'M76 63h37m-37 5h23' }),
          h('rect', { x: 69, y: 81, width: 29, height: 16, rx: 3, fill: '#f0e5cf', stroke: 'none' }),
          h('rect', { x: 105, y: 81, width: 41, height: 16, rx: 3, fill: '#d7e6ee', stroke: 'none' }),
          h('circle', { cx: 155, cy: 94, r: 18, fill: '#fffaf0', stroke: '#658c7c', strokeWidth: 2 }),
          h('path', { d: 'M152 87v14l10-7z', fill: '#658c7c', stroke: 'none' }),
          h('path', { d: 'M172 70v-5m6 10h5m-7-8 4-4', stroke: '#9a7b50' }),
        ],
      },
    }

    function SkillArt({ skillId }) {
      const art = Object.hasOwn(skillArt, skillId) ? skillArt[skillId] : skillArt.uxs
      return h('svg', {
        viewBox: '0 0 200 140',
        'aria-hidden': true,
        preserveAspectRatio: 'xMidYMid meet',
        style: { background: art.background },
      },
        h('rect', { width: 200, height: 140, fill: art.background }),
        h('g', { fill: 'none', stroke: art.ink, strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' },
          ...art.scene()),
      )
    }

    function cardPoses(items) {
      const poses = []
      for (let start = 0; start < items.length; start += 6) {
        const row = items.slice(start, start + 6).map(item => {
          let hash = 2166136261
          for (const char of item.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
          return { rotation: (hash % 601 - 300) / 100, offset: ((hash >>> 16) % 1601 - 800) / 100 }
        })
        const meanRotation = row.reduce((sum, pose) => sum + pose.rotation, 0) / row.length
        const meanOffset = row.reduce((sum, pose) => sum + pose.offset, 0) / row.length
        const rotationScale = Math.max(1, ...row.map(pose => Math.abs(pose.rotation - meanRotation) / 3))
        const offsetScale = Math.max(1, ...row.map(pose => Math.abs(pose.offset - meanOffset) / 8))
        poses.push(...row.map(pose => ({
          '--rot': ((pose.rotation - meanRotation) / rotationScale).toFixed(2) + 'deg',
          '--off': ((pose.offset - meanOffset) / offsetScale).toFixed(2) + 'px',
        })))
      }
      return poses
    }

    function parseMarkdown(content) {
      const lines = String(content ?? '').split(/\r?\n/)
      const blocks = []
      const headings = []
      let paragraph = []
      let list = null
      let table = null
      const flushParagraph = () => {
        if (paragraph.length) { blocks.push(h('p', { key: 'p' + blocks.length }, paragraph.join('\n'))); paragraph = [] }
      }
      const flushList = () => {
        if (!list) return
        blocks.push(h(list.ordered ? 'ol' : 'ul', { key: 'l' + blocks.length },
          ...list.items.map((item, index) => h('li', { key: index }, item))))
        list = null
      }
      const flushTable = () => {
        if (table) { blocks.push(h('pre', { key: 't' + blocks.length, className: 'uxbp-md-table' }, table.join('\n'))); table = null }
      }
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i]
        if (/^```/.test(line)) {
          flushParagraph(); flushList(); flushTable()
          const code = []
          i += 1
          while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i += 1 }
          blocks.push(h('pre', { key: 'c' + blocks.length }, code.join('\n')))
          continue
        }
        if (!line.trim()) { flushParagraph(); flushList(); flushTable(); continue }
        if (/^\|.*\|$/.test(line.trim())) {
          flushParagraph(); flushList()
          table = table ?? []
          table.push(line)
          continue
        }
        flushTable()
        const heading = line.match(/^(#{1,6})\s+(.*)$/)
        if (heading) {
          flushParagraph(); flushList()
          const level = heading[1].length
          const index = blocks.length
          blocks.push(h('h' + level, { key: 'h' + index, 'data-heading-index': index }, heading[2]))
          if (level <= 3 && heading[2].trim()) headings.push({ index, level, label: heading[2].trim() })
          continue
        }
        const bullet = line.match(/^\s*[-*]\s+(.*)$/)
        if (bullet) {
          flushParagraph(); flushTable()
          if (!list || list.ordered) { flushList(); list = { ordered: false, items: [] } }
          list.items.push(bullet[1])
          continue
        }
        const ordered = line.match(/^\s*\d+\.\s+(.*)$/)
        if (ordered) {
          flushParagraph(); flushTable()
          if (!list || !list.ordered) { flushList(); list = { ordered: true, items: [] } }
          list.items.push(ordered[1])
          continue
        }
        flushList()
        paragraph.push(line)
      }
      flushParagraph(); flushList(); flushTable()
      const hasSections = headings.some(heading => heading.level === 2)
      const multipleTopLevels = headings.filter(heading => heading.level === 1).length > 1
      return {
        blocks: blocks.length ? blocks : [h('p', { key: 'empty' }, '—')],
        headings: headings.filter(({ level }) => level === 1 ? multipleTopLevels : level === 2 || !hasSections),
      }
    }

    function MarkdownView({ content, outlineLabel, footer }) {
      const { blocks, headings } = useMemo(() => parseMarkdown(content), [content])
      const readingRef = useRef(null)
      const scrollRef = useRef(null)
      const targetsRef = useRef([])
      const jumpPosition = useRef(null)
      const [hasScroll, setHasScroll] = useState(false)
      const [active, setActive] = useState(null)
      const [hint, setHint] = useState(null)

      function updateActive() {
        const scroll = scrollRef.current
        const targets = targetsRef.current
        if (!targets.length || jumpPosition.current === scroll.scrollTop) return
        jumpPosition.current = null
        const edge = scroll.scrollTop + 12
        const atEnd = scroll.scrollTop > 0 && scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 1
        const target = atEnd ? targets.at(-1) : targets.findLast(item => item.offsetTop <= edge) ?? targets[0]
        setActive(Number(target.dataset.headingIndex))
      }

      useLayoutEffect(() => {
        const scroll = scrollRef.current
        targetsRef.current = headings.map(({ index }) => scroll.querySelector(`[data-heading-index="${index}"]`))
        jumpPosition.current = null
        setHint(null)
        if (!headings.length) {
          setHasScroll(false)
          return
        }
        const measure = () => {
          setHasScroll(scroll.scrollHeight > scroll.clientHeight)
          updateActive()
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(scroll)
        observer.observe(scroll.firstElementChild)
        return () => observer.disconnect()
      }, [headings])

      function showHint(event, label) {
        const reading = readingRef.current.getBoundingClientRect()
        const marker = event.currentTarget.getBoundingClientRect()
        setHint({ label, top: marker.top - reading.top + marker.height / 2 })
      }

      const showOutline = hasScroll && headings.length > 0
      return h('div', { ref: readingRef, className: 'uxbp-artifact-reading', 'data-outline': showOutline },
        h('div', { ref: scrollRef, className: 'uxbp-artifact-scroll', onScroll: updateActive },
          h('div', null, h('div', { className: 'uxbp-md' }, ...blocks), footer)),
        showOutline && h('nav', { className: 'uxbp-artifact-outline', 'aria-label': outlineLabel, onScroll: () => setHint(null) },
          ...headings.map(({ index, level, label }, position) => h('button', {
            key: index, type: 'button', className: 'uxbp-outline-marker', 'data-level': level, 'aria-label': label,
            'aria-current': index === active ? 'location' : undefined,
            onPointerEnter: event => showHint(event, label), onPointerLeave: () => setHint(null),
            onFocus: event => showHint(event, label), onBlur: () => setHint(null),
            onKeyDown: event => { if (event.key === 'Escape') setHint(null) },
            onClick: () => {
              const scroll = scrollRef.current
              scroll.scrollTop = targetsRef.current[position].offsetTop - 8
              jumpPosition.current = scroll.scrollTop
              setActive(index)
            },
          }))),
        showOutline && hint && h('span', { className: 'uxbp-outline-hint', 'aria-hidden': true, style: { top: hint.top } }, hint.label))
    }

    function groupOf(item) {
      if (item.displayGroup === 'foundation') return 3
      if (item.phase === 1) return 0
      if (item.phase === 2) return 1
      return 2
    }

    function Workbench({ translate: t, locale, sessions, uiWorkspace }) {
      const subscribe = callback => locale.subscribe(callback)
      const snapshot = () => locale.getSnapshot()
      useSyncExternalStore(subscribe, snapshot, snapshot)

      const [workspaces, setWorkspaces] = useState([])
      const [catalog, setCatalog] = useState([])
      const [workspace, setWorkspace] = useState('')
      const [conversations, setConversations] = useState([])
      const [tasks, setTasks] = useState([])
      const [task, setTask] = useState(null)
      const [manifest, setManifest] = useState(null)
      const [overview, setOverview] = useState(null)
      const [overviewError, setOverviewError] = useState(false)
      const [latestRun, setLatestRun] = useState(null)
      const [handoff, setHandoff] = useState(null)
      const [sessionId, setSessionId] = useState('')
      const [tab, setTab] = useState('task')
      const [text, setText] = useState('')
      const [files, setFiles] = useState([])
      const [skill, setSkill] = useState('')
      const [error, setError] = useState('')
      const [sending, setSending] = useState(false)
      const [running, setRunning] = useState(false)
      const [search, setSearch] = useState('')
      const [openMenu, setOpenMenu] = useState('')
      const [menuWorkspace, setMenuWorkspace] = useState('')
      const [menuSessions, setMenuSessions] = useState([])
      const [menuLoading, setMenuLoading] = useState(false)
      const [shake, setShake] = useState('')
      const [viewMode, setViewMode] = useState('canvas')
      const [detailSkillId, setDetailSkillId] = useState('prd-review')
      const [skillFromGuide, setSkillFromGuide] = useState(false)
      const [detailOrigin, setDetailOrigin] = useState('task')
      const [artifacts, setArtifacts] = useState([])
      const [selectedArtifactKey, setSelectedArtifactKey] = useState('')
      const [artifactContent, setArtifactContent] = useState('')
      const [artifactLoading, setArtifactLoading] = useState(false)
      const [artifactEditing, setArtifactEditing] = useState(false)
      const [artifactDraft, setArtifactDraft] = useState('')
      const [artifactSaving, setArtifactSaving] = useState(false)
      const [artifactError, setArtifactError] = useState('')
      const [artifactVersion, setArtifactVersion] = useState(null)
      const [shareEnabled, setShareEnabled] = useState(false)
      const [sharePanel, setSharePanel] = useState(null)
      const shareDialog = useRef(null)
      const shareRequest = useRef(null)
      const sharePending = useRef(null)
      const [sharedEnabled, setSharedEnabled] = useState(false)
      const [sharedReviews, setSharedReviews] = useState([])
      const [sharedLoading, setSharedLoading] = useState(false)
      const [sharedError, setSharedError] = useState('')
      const [sharedNotice, setSharedNotice] = useState('')
      const [sharedDetail, setSharedDetail] = useState(null)
      const [sharedArtifactId, setSharedArtifactId] = useState('')
      const sharedDetailRequest = useRef(null)
      const sharedContentRef = useRef(null)
      const sharedListRef = useRef(null)
      const sharedListScroll = useRef(0)
      const sharedCache = useRef(new Map())
      const [sharedComments, setSharedComments] = useState([])
      const [sharedCommentsLoading, setSharedCommentsLoading] = useState(false)
      const [sharedCommentError, setSharedCommentError] = useState('')
      const [sharedCommentText, setSharedCommentText] = useState('')
      const [sharedReplyTo, setSharedReplyTo] = useState('')
      const [sharedCommentBusy, setSharedCommentBusy] = useState(false)
      const [sharedCommentsOpen, setSharedCommentsOpen] = useState(false)
      const sharedCommentsToggle = useRef(null)
      const sharedCommentsClose = useRef(null)
      const sharedCommentInput = useRef(null)
      const [sharedHtmlOpen, setSharedHtmlOpen] = useState({})
      const [pluginVersion, setPluginVersion] = useState('')
      const [updateMenu, setUpdateMenu] = useState(false)
      const [updateChecked, setUpdateChecked] = useState(false)
      const [sharedAuthOpen, setSharedAuthOpen] = useState(false)
      const [sharedCodeDraft, setSharedCodeDraft] = useState('')
      const [sharedAuthError, setSharedAuthError] = useState('')
      const [sharedAuthBusy, setSharedAuthBusy] = useState(false)
      const [sharedConfigured, setSharedConfigured] = useState(false)
      const [sharedBaseUrl, setSharedBaseUrl] = useState('')
      const [sharedAssistantBusy, setSharedAssistantBusy] = useState(false)
      const [sharedAssistantAnswer, setSharedAssistantAnswer] = useState(null)
      const [sharedAssistantOpen, setSharedAssistantOpen] = useState(false)
      const [sharedAssistantQuestion, setSharedAssistantQuestion] = useState('')
      const [sharedAssistantAsked, setSharedAssistantAsked] = useState('')
      const [sharedAssistantMode, setSharedAssistantMode] = useState('summary')
      const [sharedAssistantError, setSharedAssistantError] = useState('')
      const sharedAssistantDialog = useRef(null)
      const sharedAssistantScroll = useRef(null)
      const sharedAssistantBlocks = useMemo(() => sharedAssistantAnswer && parseMarkdown(String(
        sharedAssistantAnswer.answer || sharedAssistantAnswer.error || t('sharedAssistantEmpty'),
      )).blocks, [sharedAssistantAnswer, t])
      const [prototypeOpening, setPrototypeOpening] = useState(false)
      const [prototypeResult, setPrototypeResult] = useState(null)
      const [messageText, setMessageText] = useState('')
      const [messageFiles, setMessageFiles] = useState([])
      const [conversation, setConversation] = useState([])
      const [sentRequest, setSentRequest] = useState(null)
      const [prototypeChoice, setPrototypeChoice] = useState(null)
      const retrySend = useRef(null)
      const [messageSending, setMessageSending] = useState(false)
      const canvasRef = useRef(null)
      const sedimentRef = useRef(null)
      const canvasScroll = useRef({ left: 0, top: 0 })
      const sedimentScroll = useRef(0)
      const inputRef = useRef(null)
      const overviewRefresh = useRef(() => {})
      const loadVersion = useRef(0)
      const requestedTask = useRef('')
      const browseReturn = useRef(null)
      const workspaceRef = useRef(workspace)
      const reuseDialog = useRef(null)
      const reuseResolve = useRef(null)
      const [reusePrompt, setReusePrompt] = useState(null)
      const [reuseChoice, setReuseChoice] = useState('')
      const [reuseSearch, setReuseSearch] = useState('')
      const [reuseAnalysis, setReuseAnalysis] = useState(null)
      const [reuseBusy, setReuseBusy] = useState(false)
      const submitting = useRef(false)
      const drag = useRef({ down: false, moved: false, x: 0, y: 0, left: 0, top: 0 })
      const refreshRef = useRef(() => {})
      const saved = useRef((() => {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') } catch { return null }
      })())
      const restored = useRef(false)
      workspaceRef.current = workspace
      const leftView = viewMode === 'guide' || viewMode === 'skill-detail' ? viewMode
        : viewMode === 'detail' && task ? 'detail'
        : tab === 'sediment' ? 'sediment'
        : tab === 'shared' ? (sharedDetail?.review ? 'shared-detail' : 'shared')
        : 'canvas'

      useLayoutEffect(() => {
        if (leftView === 'canvas') canvasRef.current?.scrollTo(canvasScroll.current)
        if (leftView === 'sediment' && sedimentRef.current) sedimentRef.current.scrollTop = sedimentScroll.current
        if (leftView === 'shared' && sharedListRef.current) sharedListRef.current.scrollTop = sharedListScroll.current
      }, [leftView])

      useLayoutEffect(() => {
        if (leftView === 'shared-detail' && sharedCommentsOpen) sharedCommentsClose.current?.focus()
      }, [leftView, sharedCommentsOpen])

      useLayoutEffect(() => {
        const dialog = sharedAssistantDialog.current
        if (!sharedAssistantOpen || !dialog) return
        dialog.showModal()
        return () => dialog.close()
      }, [leftView, sharedAssistantOpen])

      const nameOf = value => catalog.find(item => item.id === (value === 'uxb' ? 'uxs' : value))?.name ?? value
      const commentText = body => {
        if (typeof body === 'string') return body
        if (!body || !Array.isArray(body.content)) return ''
        return body.content.map(block => Array.isArray(block.children)
          ? block.children.map(child => child?.text ?? '').join('')
          : '').join('\n')
      }
      const sharedAssetOrigin = (() => {
        try { return sharedBaseUrl ? new URL(sharedBaseUrl).origin : '' } catch { return '' }
      })()
      const sharedCsp = [
        "default-src 'none'",
        "script-src 'unsafe-inline' data:" + (sharedAssetOrigin ? ' ' + sharedAssetOrigin : ''),
        "style-src 'unsafe-inline' data:" + (sharedAssetOrigin ? ' ' + sharedAssetOrigin : ''),
        "img-src data: blob:" + (sharedAssetOrigin ? ' ' + sharedAssetOrigin : ''),
        "font-src data:" + (sharedAssetOrigin ? ' ' + sharedAssetOrigin : ''),
        "media-src data:" + (sharedAssetOrigin ? ' ' + sharedAssetOrigin : ''),
        "base-uri 'none'",
        "form-action 'none'",
      ].join('; ')
      const formatWhen = value => {
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return '—'
        return new Intl.DateTimeFormat(undefined, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date)
      }
      const taskId = task?.id ?? ''
      const selectedArtifact = artifacts.find(item => item.key === selectedArtifactKey) ?? null
      const canShareArtifact = shareEnabled && selectedArtifact?.key === 'page-spec' &&
        selectedArtifact.format === 'markdown' && !selectedArtifact.missing && !selectedArtifact.stale &&
        !['waiting_response', 'ready_for_confirmation'].includes(selectedArtifact.reviewStatus) &&
        !artifactEditing && !artifactLoading && !artifactError && !!artifactContent &&
        artifactVersion?.workspace === workspace && artifactVersion?.taskId === taskId &&
        artifactVersion?.key === selectedArtifact.key && artifactVersion?.sha256 === selectedArtifact.sha256
      const latest = overview?.workspace === workspace ? overview.task : null
      const latestSessionId = latest?.sessionId
      const latestRunning = latestRun?.id === latestSessionId ? latestRun?.running : null
      const latestBusy = latestRunning !== false || sending || messageSending
      const canHandoff = handoff?.skill === skill && handoff?.taskId === taskId
      const groups = [
        { label: '探索与定义', items: catalog.filter(item => groupOf(item) === 0) },
        { label: '设计与交付', items: catalog.filter(item => groupOf(item) === 1) },
        { label: '分析与证据', items: catalog.filter(item => groupOf(item) === 2) },
        { label: '基础能力', items: catalog.filter(item => groupOf(item) === 3) },
      ].map(group => ({ ...group, poses: cardPoses(group.items) }))
      const filteredTasks = tasks.filter(item => {
        const query = search.trim().toLowerCase()
        return !query || item.title.toLowerCase().includes(query)
      })

      function save(value) {
        try {
          let current = {}
          try { current = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') } catch {}
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...value }))
        } catch {}
      }

      async function loadWorkspaceData(target = workspace) {
        if (!target) return
        const data = await api({ workspace: target })
        if (workspaceRef.current !== target) return data
        setConversations(data.sessions ?? [])
        setTasks(data.tasks ?? [])
        overviewRefresh.current()
        return data
      }

      async function loadTask(id, artifactKey, background = false) {
        if (background && requestedTask.current !== id) return null
        if (!background) { requestedTask.current = id; loadVersion.current += 1 }
        const version = loadVersion.current
        const data = await api({ workspace, task: id })
        if (version !== loadVersion.current || workspaceRef.current !== workspace) return null
        if (!background && (id !== taskId || (artifactKey && artifactKey !== selectedArtifactKey))) {
          setArtifactContent('')
          setArtifactLoading(Boolean(data.artifacts?.length))
        }
        setTask(data.task)
        setManifest(data.manifest)
        setArtifacts(data.artifacts ?? [])
        setSelectedArtifactKey(current => (data.artifacts ?? []).some(item => item.key === (artifactKey ?? current))
          ? (artifactKey ?? current)
          : (data.artifacts?.[0]?.key ?? ''))
        setSessionId(data.task.sessionId)
        if (!background) save({ workspace, sessionId: data.task.sessionId, activeTaskId: id })
        return data
      }

      async function refreshTask() {
        if (!task?.id) return
        try { await loadTask(task.id, undefined, true) } catch {}
      }

      function clearTask() {
        requestedTask.current = ''
        loadVersion.current += 1
        setTask(null); setManifest(null); setArtifacts([]); setSelectedArtifactKey('')
      }

      useEffect(() => {
        const controller = new AbortController()
        api(null, null, controller.signal).then(data => {
          const list = data.workspaces ?? []
          const stored = saved.current
          const preferred = stored?.workspace && list.some(item => item.id === stored.workspace) ? stored.workspace : list[0]?.id
          setWorkspaces(list)
          setCatalog(data.catalog ?? [])
          setShareEnabled(data.reviewSharingEnabled === true)
          setSharedEnabled(data.sharedReviewEnabled === true)
          setSharedConfigured(data.sharedReviewConfigured === true)
          setSharedBaseUrl(typeof data.sharedReviewBaseUrl === 'string' ? data.sharedReviewBaseUrl : '')
          setPluginVersion(typeof data.pluginVersion === 'string' ? data.pluginVersion : '')
          setWorkspace(current => current || preferred || '')
        }).catch(e => { if (!controller.signal.aborted) setError(e.message) })
        return () => controller.abort()
      }, [])

      useEffect(() => {
        if (!workspace) return
        let disposed = false
        loadWorkspaceData(workspace).then(async data => {
          if (disposed) return
          if (!restored.current) {
            restored.current = true
            const stored = saved.current
            const target = stored?.activeTaskId && (data.tasks ?? []).some(item => item.id === stored.activeTaskId)
              ? stored.activeTaskId
              : ''
            if (target) {
              try {
                await loadTask(target)
              } catch {}
            } else {
              const session = stored?.sessionId && (data.sessions ?? []).some(item => item.id === stored.sessionId)
                ? stored.sessionId
                : ''
              setSessionId(session)
              setViewMode('canvas')
              save({ workspace, sessionId: session, activeTaskId: '', viewMode: 'canvas' })
            }
          }
        }).catch(e => { if (!disposed) setError(e.message) })
        return () => { disposed = true }
      }, [workspace])

      useEffect(() => {
        if (!workspace) return
        setOverview(null)
        setOverviewError(false)
        const controller = new AbortController()
        let loading = false
        const refresh = async () => {
          if (loading || controller.signal.aborted) return
          loading = true
          try {
            const data = await api({ workspace, latest: '1' }, null, controller.signal)
            if (!controller.signal.aborted) { setOverview(data ? { ...data, workspace } : null); setOverviewError(false) }
          } catch {
            if (!controller.signal.aborted) setOverviewError(true)
          } finally {
            loading = false
          }
        }
        overviewRefresh.current = refresh
        void refresh()
        const timer = setInterval(refresh, 2000)
        return () => { controller.abort(); clearInterval(timer) }
      }, [workspace])

      useEffect(() => {
        if (tab === 'shared' && sharedEnabled && workspace) void loadSharedReviews()
      }, [tab, sharedEnabled, workspace])

      useEffect(() => {
        sharedCache.current.clear()
      }, [workspace])

      useEffect(() => {
        setRunning(false)
        if (!sessionId) return
        let disposed = false
        let offEvents
        let offSession
        let ref
        let refreshTimer
        try { ref = sessions.retain(sessionId, { source: 'controllerOperation' }) } catch (e) { setError(e.message); return }
        ref.ready.then(value => {
          if (disposed) return
          const update = () => {
            if (disposed) return
            setRunning(Boolean(value.session.getSnapshot().running))
            clearTimeout(refreshTimer)
            if (taskId) refreshTimer = setTimeout(() => refreshRef.current(), 400)
          }
          offEvents = value.eventSource.subscribe(update)
          offSession = value.session.subscribe(update)
          update()
        }).catch(e => { if (!disposed) setError(e.message) })
        return () => {
          disposed = true
          clearTimeout(refreshTimer)
          if (offEvents) offEvents()
          if (offSession) offSession()
          try { ref?.release() } catch {}
        }
      }, [sessionId, taskId])

      useEffect(() => {
        setLatestRun(null)
        if (!latestSessionId) return
        let disposed = false
        let unsubscribe
        let ref
        try { ref = sessions.retain(latestSessionId, { source: 'controllerOperation' }) } catch { return }
        ref.ready.then(value => {
          if (disposed) return
          const update = () => {
            if (disposed) return
            const running = value.session.getSnapshot().running
            setLatestRun({ id: latestSessionId, running })
            if (running === false) overviewRefresh.current()
          }
          unsubscribe = value.session.subscribe(update)
          update()
        }).catch(() => {})
        return () => { disposed = true; unsubscribe?.(); ref.release() }
      }, [workspace, latestSessionId])

      useEffect(() => {
        setArtifactVersion(null)
        if (!task?.id || !selectedArtifactKey || selectedArtifact?.missing) {
          setArtifactContent('')
          setArtifactLoading(false)
          setArtifactError('')
          return
        }
        if (artifactEditing) return
        let disposed = false
        setArtifactLoading(true)
        setArtifactError('')
        api({ workspace, task: task.id, artifact: selectedArtifactKey }).then(data => {
          if (disposed) return
          setArtifactContent(data.content ?? '')
          setArtifactVersion({ workspace, taskId: task.id, key: data.artifact?.key, sha256: data.artifact?.sha256 })
          setArtifactLoading(false)
        }).catch(e => {
          if (!disposed) { setArtifactError(e.message); setArtifactLoading(false) }
        })
        return () => { disposed = true }
      }, [workspace, task?.id, selectedArtifactKey, selectedArtifact?.missing, manifest?.updatedAt, artifactEditing])

      useEffect(() => {
        if (artifactEditing && selectedArtifact && !selectedArtifact.editable) {
          setArtifactEditing(false)
          setArtifactDraft('')
          setArtifactError('')
        }
      }, [artifactEditing, selectedArtifact?.editable])

      refreshRef.current = refreshTask

      useEffect(() => {
        if (!openMenu) return
        const close = event => { if (!event.target.closest('.uxbp-picker')) setOpenMenu('') }
        const esc = event => { if (event.key === 'Escape') setOpenMenu('') }
        document.addEventListener('pointerdown', close)
        document.addEventListener('keydown', esc)
        return () => {
          document.removeEventListener('pointerdown', close)
          document.removeEventListener('keydown', esc)
        }
      }, [openMenu])

      useEffect(() => {
        if (openMenu !== 'workspace' || !menuWorkspace) return
        let disposed = false
        setMenuLoading(true)
        api({ workspace: menuWorkspace }).then(data => {
          if (disposed) return
          setMenuSessions(data.sessions ?? [])
          setMenuLoading(false)
        }).catch(() => {
          if (!disposed) { setMenuSessions([]); setMenuLoading(false) }
        })
        return () => { disposed = true }
      }, [openMenu, menuWorkspace])

      function openWorkspaceMenu() {
        if (openMenu === 'workspace') { setOpenMenu(''); return }
        const target = workspace || workspaces[0]?.id || ''
        setMenuWorkspace(target)
        setMenuSessions(target === workspace ? conversations : [])
        setOpenMenu('workspace')
      }

      function previewWorkspace(id) {
        setMenuWorkspace(id)
        if (id === workspace) setMenuSessions(conversations)
      }

      function chooseSession(wsId, sid) {
        if (!wsId) return
        if (submitting.current || artifactSaving) return
        if (task && sid !== task.sessionId) {
          clearTask()
          browseReturn.current = null
          setHandoff(null)
        }
        setSentRequest(null)
        setPrototypeChoice(null)
        setTab('task')
        setOpenMenu('')
        if (wsId !== workspace) {
          setWorkspace(wsId)
          clearTask()
          browseReturn.current = null
          setHandoff(null); setTasks([]); setConversations([]); setViewMode('canvas')
          setSessionId(sid || '')
          save({ workspace: wsId, sessionId: sid || '', activeTaskId: '', viewMode: 'canvas' })
        } else {
          setSessionId(sid || '')
          save({ workspace, sessionId: sid || '', activeTaskId: sid === task?.sessionId ? task.id : '' })
        }
      }

      function useSkill(skillId) {
        if (submitting.current) return
        setHandoff(null)
        setSkill(skillId)
        setPrototypeChoice(null)
        if (leftView !== 'detail') setTab('task')
        inputRef.current?.focus()
      }

      function shakeCard(skillId) {
        setShake(skillId)
        setTimeout(() => setShake(current => current === skillId ? '' : current), 240)
      }

      function selectWorkspace(id) {
        if (id === workspace) return
        setWorkspace(id)
        clearTask()
        browseReturn.current = null
        setHandoff(null); setTasks([]); setConversations([]); setSessionId('')
        setViewMode('canvas'); setOpenMenu('')
        save({ workspace: id, sessionId: '', activeTaskId: '', viewMode: 'canvas' })
      }

      async function refreshWorkspaceTasks() {
        setError('')
        try {
          const data = await loadWorkspaceData()
          if (workspaceRef.current !== workspace || !taskId || requestedTask.current !== taskId) return
          if (data.tasks.some(item => item.id === taskId)) {
            await loadTask(taskId, undefined, true)
            return
          }
          clearTask()
          browseReturn.current = null
          setHandoff(null)
          setViewMode('canvas')
          save({ workspace, activeTaskId: '', viewMode: 'canvas' })
        } catch (e) {
          if (workspaceRef.current === workspace) setError(e.message)
        }
      }

      async function ensureSession() {
        if (sessionId) return sessionId
        if (!workspace) throw new Error('请先选择工作区')
        const data = await api(null, { action: 'create-session', workspaceId: workspace })
        setSessionId(data.sessionId)
        setConversations(current => [{ id: data.sessionId, title: t('session'), updatedAt: Date.now() }, ...current])
        return data.sessionId
      }

      async function choosePrototype(taskId, text, files = []) {
        const request = { workspaceId: workspace, taskId, text, files: files.map(file => file.name) }
        const data = await api(null, { ...request, action: 'prototype-options' })
        if (workspaceRef.current !== workspace) return null
        setReusePrompt({ ...data, request, files })
        setReuseChoice('')
        setReuseSearch('')
        setReuseAnalysis(null)
        setReuseBusy(false)
        return new Promise(resolve => {
          reuseResolve.current = resolve
          reuseDialog.current.showModal()
        })
      }

      function closeReuse(choice = null) {
        const resolve = reuseResolve.current
        reuseResolve.current = null
        reuseDialog.current?.close()
        setReusePrompt(null)
        resolve?.(choice)
      }

      async function comparePrototypes() {
        const request = reusePrompt.request
        const resolve = reuseResolve.current
        setReuseBusy(true)
        try {
          let excerpt = ''
          for (const file of reusePrompt.files.filter(file => /\.(md|txt|json|csv)$/i.test(file.name)).slice(0, 3)) {
            const snippet = await file.slice(0, 2048).text()
            excerpt += file.name + '\n' + snippet + '\n'
          }
          if (reuseResolve.current !== resolve) return
          const result = await api(null, { ...request, excerpt, action: 'prototype-compare' })
          if (reuseResolve.current === resolve) setReuseAnalysis(result.recommendations)
        } catch {
          if (reuseResolve.current === resolve) setReuseAnalysis('暂时无法比较，你仍可手动选择。')
        } finally {
          if (reuseResolve.current === resolve) setReuseBusy(false)
        }
      }

      const sharePanelVisible = Boolean(sharePanel && sharePanel.workspaceId === workspace &&
        (sharePanel.mode === 'history' || (sharePanel.taskId === taskId &&
          (sharePanel.mode === 'task' || sharePanel.artifactKey === selectedArtifactKey))))

      useEffect(() => {
        if (sharePanel && !sharePanelVisible) closeSharePanel()
        if (sharePanelVisible && !shareDialog.current?.open) shareDialog.current?.showModal()
      }, [sharePanelVisible, sharePanel?.id])

      function closeSharePanel() {
        shareRequest.current = null
        shareDialog.current?.close()
        setSharePanel(null)
      }

      function openSharePanel(params) {
        const panel = { id: Symbol(), workspaceId: workspace, busy: false, ...params }
        shareRequest.current = panel.id
        setSharePanel(panel)
        return panel
      }

      function updateSharePanel(id, changes) {
        if (shareRequest.current !== id) return
        setSharePanel(previous => previous?.id === id ? { ...previous, ...changes } : previous)
      }

      function openSharePreview() {
        if (!canShareArtifact) return
        openSharePanel({
          mode: 'publish',
          taskId,
          artifactKey: selectedArtifact.key,
          expectedSha256: selectedArtifact.sha256,
          content: artifactContent,
        })
      }

      async function loadShareHistory(panel) {
        try {
          const data = await api(null, { action: 'list-artifact-shares', workspaceId: panel.workspaceId })
          updateSharePanel(panel.id, { shares: data.shares ?? [] })
        } catch (e) {
          updateSharePanel(panel.id, { error: e.message })
        } finally {
          updateSharePanel(panel.id, { busy: false })
        }
      }

      function openShareHistory() {
        void loadShareHistory(openSharePanel({ mode: 'history', shares: [], busy: true }))
      }

      async function loadTaskReview(panel, error = '') {
        updateSharePanel(panel.id, { busy: true, plan: null, error })
        try {
          const plan = await api(null, { action: 'preview-task-review', workspaceId: panel.workspaceId, taskId: panel.taskId })
          updateSharePanel(panel.id, { plan, invalid: false })
        } catch (e) {
          updateSharePanel(panel.id, { error: e.message })
        } finally {
          updateSharePanel(panel.id, { busy: false })
        }
      }

      async function publishSharedArtifact() {
        const panel = sharePanel
        const taskReview = panel?.mode === 'task'
        if (!panel || !sharePanelVisible || panel.busy || panel.invalid || panel.result ||
          (taskReview && (!panel.plan?.items?.length || panel.plan.blocked)) ||
          sharePending.current === panel.id) return
        sharePending.current = panel.id
        updateSharePanel(panel.id, { busy: true, error: '', notice: '' })
        try {
          const result = await api(null, {
            workspaceId: panel.workspaceId, taskId: panel.taskId, confirmed: true,
            ...(taskReview ? { action: 'publish-task-review', expectedDigest: panel.plan.digest } :
              { action: 'publish-artifact', artifactKey: panel.artifactKey, expectedSha256: panel.expectedSha256 }),
          })
          updateSharePanel(panel.id, { result })
        } catch (e) {
          updateSharePanel(panel.id, { error: e.message, invalid: e.code === 'ARTIFACT_CHANGED' })
          if (e.code === 'ARTIFACT_CHANGED' && shareRequest.current === panel.id) {
            if (taskReview) await loadTaskReview(panel, e.message)
            else {
              setArtifactVersion(null)
              await refreshTask()
            }
          }
        } finally {
          if (sharePending.current === panel.id) sharePending.current = null
          updateSharePanel(panel.id, { busy: false })
        }
      }

      async function revokeShare(item) {
        const panel = sharePanel
        if (!panel || panel.busy || sharePending.current === panel.id || !window.confirm(t('shareRevokeConfirm'))) return
        sharePending.current = panel.id
        const shares = panel.shares.map(record => record.id === item.id
          ? { ...record, state: 'revoking', url: null } : record)
        updateSharePanel(panel.id, { shares, busy: true, error: '', notice: '' })
        try {
          await api(null, { action: 'revoke-artifact-share', workspaceId: panel.workspaceId, shareId: item.id })
        } catch (e) {
          updateSharePanel(panel.id, { error: e.message })
        } finally {
          await loadShareHistory(panel)
          if (sharePending.current === panel.id) sharePending.current = null
        }
      }

      async function copyShareLink(url) {
        const id = sharePanel?.id
        try {
          await navigator.clipboard.writeText(url)
          updateSharePanel(id, { notice: t('shareCopied') })
        } catch {
          updateSharePanel(id, { notice: t('shareCopyManually') })
        }
      }

      function openSharedAuth() {
        setSharedAuthError('')
        setSharedCodeDraft('')
        setSharedAuthOpen(true)
      }

      function markSharedUnconfigured() {
        setSharedConfigured(false)
      }

      function isAuthError(error) {
        return error?.code === 'ACCESS_DENIED' || error?.code === 'ACCESS_CODE_REQUIRED'
      }

      async function saveSharedCode() {
        const code = sharedCodeDraft.trim()
        if (!code) {
          setSharedAuthError(t('sharedAuthRequired'))
          return
        }
        setSharedAuthBusy(true)
        setSharedAuthError('')
        try {
          const data = await api(null, { action: 'save-shared-code', workspaceId: workspace, code })
          setSharedConfigured(true)
          setSharedReviews(data.reviews ?? [])
          setSharedAuthOpen(false)
        } catch (e) {
          setSharedAuthError(isAuthError(e) ? t('sharedAuthInvalid') : e.message)
        } finally {
          setSharedAuthBusy(false)
        }
      }

      async function loadSharedReviews() {
        if (!sharedEnabled || !workspace) return
        if (!sharedConfigured) {
          openSharedAuth()
          return
        }
        setSharedLoading(true)
        setSharedError('')
        try {
          const data = await api(null, { action: 'list-shared-reviews', workspaceId: workspace })
          setSharedReviews(data.reviews ?? [])
        } catch (e) {
          if (isAuthError(e)) {
            markSharedUnconfigured()
            openSharedAuth()
          } else {
            setSharedError(e.message)
          }
        } finally {
          setSharedLoading(false)
        }
      }

      function rememberShared(id, detail, comments) {
        const cache = sharedCache.current
        cache.delete(id)
        cache.set(id, { detail, comments: comments ?? [], at: Date.now() })
        while (cache.size > 3) cache.delete(cache.keys().next().value)
      }

      async function openSharedReview(id, force = false) {
        if (!sharedConfigured) {
          openSharedAuth()
          return
        }
        setSharedAssistantOpen(false)
        setSharedAssistantQuestion('')
        setSharedAssistantAsked('')
        setSharedAssistantMode('summary')
        setSharedAssistantAnswer(null)
        setSharedAssistantError('')
        if (sharedListRef.current) sharedListScroll.current = sharedListRef.current.scrollTop
        if (sharedDetail?.review?.id !== id) {
          setSharedArtifactId('')
          setSharedCommentsOpen(false)
        }
        setSharedCommentError('')
        const request = Symbol()
        sharedDetailRequest.current = request
        const isCurrent = () => sharedDetailRequest.current === request && workspaceRef.current === workspace
        const cached = !force ? sharedCache.current.get(id) : null
        if (cached) {
          setSharedError('')
          setSharedNotice('')
          setSharedDetail(cached.detail)
          setSharedComments(cached.comments)
          setSharedCommentsLoading(false)
          setSharedReplyTo('')
          setSharedHtmlOpen({})
          setSharedAssistantAnswer(null)
          return
        }
        setSharedError('')
        setSharedNotice('')
        setSharedComments([])
        setSharedCommentsLoading(false)
        setSharedReplyTo('')
        setSharedHtmlOpen({})
        setSharedAssistantAnswer(null)
        const row = sharedReviews.find(review => review.id === id)
        setSharedDetail({
          review: row ? { ...row } : { id, title: t('loading'), state: 'active', created_at: '' },
          items: [], loading: true,
        })
        try {
          const data = await api(null, { action: 'shared-review-detail', workspaceId: workspace, reviewId: id })
          if (!isCurrent()) return
          setSharedDetail(data)
          setSharedCommentsLoading(true)
          try {
            const comments = await api(null, { action: 'shared-review-comments', workspaceId: workspace, reviewId: id })
            const threads = comments.threads ?? []
            if (isCurrent()) {
              setSharedComments(threads)
              rememberShared(id, data, threads)
            }
          } catch (e) {
            if (!isCurrent()) return
            if (isAuthError(e)) markSharedUnconfigured()
            setSharedCommentError(isAuthError(e) ? t('sharedAuthInvalid') : e.message)
          } finally {
            if (isCurrent()) setSharedCommentsLoading(false)
          }
        } catch (e) {
          if (!isCurrent()) return
          if (isAuthError(e)) {
            markSharedUnconfigured()
            openSharedAuth()
          } else {
            setSharedDetail(null)
            setSharedError(e.message)
          }
        }
      }

      function backToSharedList() {
        sharedDetailRequest.current = null
        setSharedDetail(null)
        setSharedArtifactId('')
        setSharedComments([])
        setSharedCommentsLoading(false)
        setSharedCommentError('')
        setSharedCommentsOpen(false)
        setSharedCommentText('')
        setSharedReplyTo('')
        setSharedHtmlOpen({})
        setSharedNotice('')
        setSharedError('')
      }

      async function publishSharedCurrentTask() {
        if (!task?.id || !sharedEnabled) return
        if (!sharedConfigured) {
          openSharedAuth()
          return
        }
        setSharedError('')
        setSharedNotice('')
        try {
          const plan = await api(null, { action: 'preview-shared-review', workspaceId: workspace, taskId: task.id })
          if (plan.blocked) throw new Error(plan.excluded?.[0]?.reason || '任务产物不可发布')
          if (!window.confirm(t('sharedPublishConfirm'))) return
          const result = await api(null, {
            action: 'publish-shared-review', workspaceId: workspace, taskId: task.id,
            confirmed: true, expectedDigest: plan.digest,
          })
          setSharedNotice(t('sharedPublished'))
          setTab('shared')
          setViewMode('canvas')
          await loadSharedReviews()
          if (result.review?.id) await openSharedReview(result.review.id)
        } catch (e) {
          if (isAuthError(e)) {
            markSharedUnconfigured()
            openSharedAuth()
          } else {
            setSharedError(e.message)
          }
        }
      }

      async function sendSharedComment() {
        const text = sharedCommentText.trim()
        const id = sharedDetail?.review?.id
        if (!id || !text || sharedCommentBusy) return
        if (!sharedConfigured) {
          openSharedAuth()
          return
        }
        const request = sharedDetailRequest.current
        const isCurrent = () => sharedDetailRequest.current === request && workspaceRef.current === workspace
        setSharedCommentBusy(true)
        setSharedCommentError('')
        try {
          await api(null, {
            action: 'add-shared-review-comment', workspaceId: workspace,
            reviewId: id, body: text,
            ...(sharedReplyTo ? { threadId: sharedReplyTo } : {}),
          })
          if (!isCurrent()) return
          setSharedCommentText('')
          setSharedReplyTo('')
          const comments = await api(null, { action: 'shared-review-comments', workspaceId: workspace, reviewId: id })
          const threads = comments.threads ?? []
          if (isCurrent()) {
            setSharedComments(threads)
            rememberShared(id, sharedDetail, threads)
          }
        } catch (e) {
          if (isAuthError(e)) {
            markSharedUnconfigured()
            openSharedAuth()
          } else if (isCurrent()) {
            setSharedCommentError(e.message)
          }
        } finally {
          setSharedCommentBusy(false)
        }
      }

      function renderSharePanel() {
        if (!sharePanelVisible) return null
        const panel = sharePanel
        const history = panel.mode === 'history'
        const taskReview = panel.mode === 'task'
        const plan = panel.plan
        const shareLink = url => h('div', { className: 'uxbp-share-link' },
          h('input', { readOnly: true, value: url, 'aria-label': t('shareCopy'), onFocus: event => event.target.select() }),
          h('button', { type: 'button', className: 'uxbp-btn', onClick: () => void copyShareLink(url) }, t('shareCopy')))
        return h('dialog', {
          ref: shareDialog, className: 'uxbp-finish-dialog uxbp-share-dialog', 'aria-labelledby': 'uxbp-share-title',
          onCancel: event => { event.preventDefault(); closeSharePanel() },
        }, h('h2', { id: 'uxbp-share-title' }, t(history ? 'shareHistory' : taskReview ? 'shareTaskTitle' : 'shareForReview')),
        history ? h('div', { className: 'uxbp-share-list', 'aria-busy': panel.busy },
          !panel.busy && !panel.error && !panel.shares.length ? h('p', null, t('shareEmpty')) : null,
          ...panel.shares.map(item => h('section', { key: item.id, className: 'uxbp-share-record' },
            h('strong', null, item.title),
            h('small', null, [t(item.kind === 'task' ? 'shareTaskTitle' : 'shareKindArtifact'),
              t('share_' + item.state), formatWhen(item.publishedAt || item.createdAt)].join(' · ')),
            item.url ? shareLink(item.url) : null,
            item.state !== 'revoked' && h('button', {
              type: 'button', className: 'uxbp-btn', disabled: panel.busy, onClick: () => void revokeShare(item),
            }, t(item.state === 'revoking' ? 'shareRetryRevoke' : 'shareRevoke'))))) :
          h(Fragment, null,
            h('p', null, t('shareAccess')),
            taskReview ? plan && h('div', { className: 'uxbp-share-preview' },
              h('strong', null, plan.title),
              plan.items.length ? h(Fragment, null, h('p', null, t('shareIncluded')),
                h('ol', null, ...plan.items.map(item => h('li', { key: item.key }, item.title))))
                : h('p', null, t('shareNoArtifacts')),
              plan.excluded.length > 0 && h(Fragment, null, h('p', null, t('shareExcluded')),
                h('ul', null, ...plan.excluded.map(item => h('li', { key: item.key }, item.title + ' · ' + item.reason))))) :
              h('div', { className: 'uxbp-share-preview' },
                h(MarkdownView, { content: panel.content, outlineLabel: t('documentOutline') })),
            panel.result?.url ? shareLink(panel.result.url) : null),
        panel.busy && h('p', { role: 'status' }, t('loading')),
        panel.error && h('p', { role: 'alert', className: 'uxbp-artifact-error' }, panel.error),
        panel.notice && h('p', { role: 'status' }, panel.notice),
        h('div', { className: 'uxbp-share-actions' },
          h('button', { type: 'button', className: 'uxbp-btn', onClick: closeSharePanel }, t('cancel')),
          taskReview && !plan && !panel.busy && h('button', {
            type: 'button', className: 'uxbp-btn', onClick: () => void loadTaskReview(panel),
          }, t('shareRefreshPlan')),
          !history && !panel.result && h('button', {
            type: 'button', className: 'uxbp-btn uxbp-primary',
            disabled: panel.busy || panel.invalid || (taskReview && (!plan?.items.length || plan.blocked)),
            onClick: () => void publishSharedArtifact(),
          }, t('confirmShare'))))
      }

      function renderReuseOptions() {
        const results = Array.isArray(reuseAnalysis) ? reuseAnalysis : []
        const byId = new Map(results.map(({ id, reason }) => [id, reason]))
        const candidates = (reusePrompt?.candidates ?? []).filter(item =>
          (item.title + ' ' + item.id).toLowerCase().includes(reuseSearch.trim().toLowerCase()))
        candidates.sort((a, b) => Number(byId.has(b.id)) - Number(byId.has(a.id)))
        const selected = reusePrompt?.candidates.find(item => item.id === reuseChoice)
        const option = (id, title, description, reason) => h('label', { key: id, className: 'uxbp-reuse-option' },
          h('input', { type: 'radio', name: 'uxbp-prototype-choice', checked: reuseChoice === id,
            onChange: () => setReuseChoice(id) }),
          h('span', null, title, description && h('small', null, description), reason && h('small', null, reason)))
        return h('dialog', { ref: reuseDialog, className: 'uxbp-finish-dialog uxbp-reuse-dialog',
          'aria-labelledby': 'uxbp-reuse-title', onCancel: event => { event.preventDefault(); closeReuse() } },
          h('h2', { id: 'uxbp-reuse-title' }, '选择页面生成的起点'),
          h('p', null, reusePrompt?.fork ? '本次会开启新任务，保留原任务和原型。' : '可以从空白开始，也可以选一个历史原型作为底稿。'),
          option('new', '从空白开始'),
          reusePrompt?.candidates.length ? h(Fragment, null,
            h('input', { className: 'uxbp-reuse-search', type: 'search', value: reuseSearch,
              'aria-label': '搜索历史原型', placeholder: '搜索历史原型', onChange: event => setReuseSearch(event.target.value) }),
            h('div', { className: 'uxbp-reuse-list' }, candidates.length ? candidates.map(item =>
              option(item.id, item.title, item.stale ? '上游已更新，可作底稿' : '', byId.get(item.id)))
              : h('small', null, '没有找到匹配的原型')),
            h('button', { type: 'button', className: 'uxbp-btn', disabled: reuseBusy,
              title: '使用当前模型比较本轮输入、文本节选和近期候选摘要',
              onClick: () => void comparePrototypes() }, reuseBusy ? '正在比较…' : 'AI 比较近期候选'),
            typeof reuseAnalysis === 'string' && h('p', { role: 'status' }, reuseAnalysis),
            Array.isArray(reuseAnalysis) && !results.length && h('p', { role: 'status' }, '目前资料不足以推荐近期原型。'))
            : h('p', null, '当前工作区没有可选的历史原型。'),
          h('div', { className: 'uxbp-finish-actions' },
            h('button', { type: 'button', className: 'uxbp-btn', onClick: () => closeReuse() }, '取消'),
            h('button', { type: 'button', className: 'uxbp-btn uxbp-primary', disabled: !reuseChoice,
              onClick: () => closeReuse(selected ? { mode: 'reuse', sourceId: selected.id, version: selected.version }
                : { mode: 'new' }) }, '确认并执行')))
      }


      async function sendConversation(detail = false) {
        const draft = detail ? messageText : text
        const attachments = detail ? messageFiles : files
        if (submitting.current || !workspace || (!draft.trim() && !attachments.length && (detail || !canHandoff))) return
        const target = detail || canHandoff ? task : null
        const picked = detail ? '' : skill
        submitting.current = true
        const setBusy = detail ? setMessageSending : setSending
        setBusy(true)
        setError('')
        try {
          const sid = target?.sessionId || await ensureSession()
          const prototype = picked === 'ux-proto-g' ? prototypeChoice : null
          const signature = JSON.stringify([workspace, sid, target?.id, picked, draft, prototype])
          let attempt = retrySend.current
          if (attempt?.signature !== signature || attempt?.attachments !== attachments) {
            attempt = { signature, attachments, id: crypto.randomUUID(), uploaded: [], prototype }
            retrySend.current = attempt
          }
          for (let i = attempt.uploaded.length; i < attachments.length; i++) {
            attempt.uploaded.push(await uploadFile(sid, attachments[i]))
          }
          const { instruction } = await api(null, { action: 'prepare-send', workspaceId: workspace,
            sessionId: sid, requestId: attempt.id, taskId: target?.id, text: draft, skill: picked,
            artifactKey: detail ? selectedArtifactKey : undefined, files: attachments.map(file => file.name),
            prototype: attempt.prototype })
          const ref = sessions.retain(sid, { source: 'controllerOperation' })
          try {
            const value = await ref.ready
            const result = await value.session.prompt([...attempt.uploaded, { type: 'text', text: instruction }],
              'queue', undefined, attempt.id)
            if (result?.ok === false) throw new Error(result.error?.message || t('sendFailed'))
          } finally { ref.release() }
          retrySend.current = null
          if (workspaceRef.current !== workspace) return
          setSentRequest({ workspace, sessionId: sid, id: attempt.id, origin: detail ? detailOrigin : 'task' })
          if (detail) { setMessageText(''); setMessageFiles([]) }
          else { setText(''); setFiles([]); setSkill(''); setHandoff(null); setPrototypeChoice(null) }
          save({ workspace, sessionId: sid })
        } catch (e) {
          if (workspaceRef.current === workspace) setError(e.message)
        } finally { submitting.current = false; setBusy(false) }
      }

      useEffect(() => {
        setConversation([])
        if (!workspace || !sessionId) return
        const request = sentRequest?.workspace === workspace && sentRequest.sessionId === sessionId ? sentRequest : null
        const controller = new AbortController()
        let loading = false
        let opened = false
        const refresh = async () => {
          if (loading || controller.signal.aborted) return
          loading = true
          try {
            const data = await api({ workspace, conversation: sessionId,
              ...(request ? { request: request.id } : {}), ...(taskId ? { conversationTask: taskId } : {}) },
              null, controller.signal)
            if (controller.signal.aborted) return
            setConversation(data.messages ?? [])
            const id = data.binding?.taskId
            if (id && request && !opened && (requestedTask.current !== id || viewMode !== 'detail')) {
              opened = true
              if (!await loadTask(id) || controller.signal.aborted) return
              setDetailOrigin(request.origin)
              setViewMode('detail')
              save({ workspace, sessionId, activeTaskId: id, viewMode: 'detail', detailOrigin: request.origin })
              await loadWorkspaceData(workspace)
            }
          } catch { /* a transient read failure is retried on the next refresh */ }
          finally { loading = false }
        }
        void refresh()
        const timer = setInterval(refresh, 1500)
        return () => { controller.abort(); clearInterval(timer) }
      }, [workspace, sessionId, taskId, sentRequest])

      function renderConversation() {
        if (!conversation.length) return null
        return h('div', { className: 'uxbp-conversation', 'aria-label': t('conversation') },
          ...conversation.map((message, i) => h('div', { key: i, 'data-role': message.role },
            h('strong', null, t(message.role === 'user' ? 'you' : 'assistant')),
            h('p', null, message.text))))
      }

      async function action(name, payload = {}, target = task) {
        if (!target) return false
        try {
          await api(null, { action: name, workspaceId: workspace, taskId: target.id, ...payload })
          if (workspaceRef.current !== workspace) return true
          if (target.id === requestedTask.current) await loadTask(target.id, undefined, true)
          await loadWorkspaceData(workspace)
          return true
        } catch (e) { setError(e.message); return false }
      }

      async function rename() {
        if (!task) return
        const title = window.prompt(t('rename'), task.title)
        if (title && title.trim()) await action('rename', { title: title.trim() })
      }

      async function openTask(item, artifactKey, origin = 'sediment') {
        if (artifactSaving || messageSending || sending) return
        if (artifactEditing && artifactDraft !== artifactContent && !window.confirm('放弃未保存的修改？')) return
        try {
          setSentRequest(null)
          if (!await loadTask(item.id, artifactKey)) return
          browseReturn.current ??= { taskId, sessionId }
          cancelEdit()
          setMessageText('')
          setMessageFiles([])
          setHandoff(null)
          setDetailOrigin(origin)
          setViewMode('detail')
          save({ workspace, activeTaskId: item.id, viewMode: 'detail', detailOrigin: origin })
        } catch (e) { setError(e.message) }
      }

      async function viewPrototype() {
        if (!task || prototypeOpening) return
        const id = task.id
        setPrototypeOpening(true)
        setPrototypeResult(null)
        try {
          const result = await api(null, { action: 'open-prototype', workspaceId: workspace, taskId: id })
          if (result.opened === 'folder') setPrototypeResult({ id, workspace, text: t('prototypeFolderOpened') })
        } catch (error) {
          setPrototypeResult({ id, workspace, text: error.message, error: true })
        } finally { setPrototypeOpening(false) }
      }

      async function prepareHandoff(item) {
        if (!latest || latestBusy || artifactSaving) return
        if (artifactEditing && artifactDraft !== artifactContent && !window.confirm('放弃未保存的修改？')) return
        const draftTaskId = browseReturn.current?.taskId ?? taskId
        if (draftTaskId !== latest.id && (text.trim() || files.length) && !window.confirm('切换任务并清空当前输入？')) return
        try {
          if (!await loadTask(latest.id)) return
          if (draftTaskId !== latest.id) { setText(''); setFiles([]) }
          browseReturn.current = null
          cancelEdit()
          setHandoff({ skill: item.id, taskId: latest.id })
          setSkill(item.id)
          setTab('task')
          setViewMode('canvas')
          save({ tab: 'task', viewMode: 'canvas' })
          requestAnimationFrame(() => inputRef.current?.focus())
        } catch (e) { setError(e.message) }
      }

      async function backToCanvas() {
        if (artifactEditing && artifactDraft !== artifactContent && !window.confirm('放弃未保存的修改？')) return
        cancelEdit()
        setSentRequest(null)
        const returnTo = browseReturn.current
        if (returnTo) {
          browseReturn.current = null
          if (returnTo.taskId && returnTo.taskId !== taskId) {
            try { if (!await loadTask(returnTo.taskId)) return } catch (e) { setError(e.message); return }
          } else if (!returnTo.taskId) {
            clearTask()
            setSessionId(returnTo.sessionId)
          }
        }
        const nextTab = detailOrigin === 'sediment' ? 'sediment' : 'task'
        setTab(nextTab)
        setViewMode('canvas')
        save({ viewMode: 'canvas', detailOrigin, tab: nextTab,
          ...(returnTo ? { activeTaskId: returnTo.taskId, sessionId: returnTo.sessionId } : {}) })
      }

      function selectArtifact(key) {
        if (key === selectedArtifactKey) return
        if (artifactEditing && artifactDraft !== artifactContent && !window.confirm('放弃未保存的修改？')) return
        setArtifactEditing(false)
        setArtifactDraft('')
        setArtifactError('')
        setArtifactContent('')
        setArtifactLoading(true)
        setSelectedArtifactKey(key)
      }

      function startEdit() {
        if (!selectedArtifact?.editable) return
        setArtifactDraft(artifactContent)
        setArtifactEditing(true)
        setArtifactError('')
      }

      function cancelEdit() {
        setArtifactEditing(false)
        setArtifactDraft('')
        setArtifactError('')
      }

      async function saveArtifact() {
        if (!task || !selectedArtifact || artifactSaving) return
        if (!artifactDraft.trim()) { setArtifactError('产物不能为空'); return }
        setArtifactSaving(true)
        setArtifactError('')
        try {
          await api(null, {
            action: 'update-artifact', workspaceId: workspace, taskId: task.id,
            artifactKey: selectedArtifact.key, markdown: artifactDraft, baseSha: selectedArtifact.sha256,
          })
          setArtifactEditing(false)
          setArtifactContent(artifactDraft)
          await loadTask(task.id)
        } catch (e) {
          setArtifactError(e.message)
        } finally {
          setArtifactSaving(false)
        }
      }

      async function confirmOutput() {
        if (!task || !selectedArtifact || artifactSaving || running || messageSending) return
        setArtifactSaving(true)
        try {
          await api(null, { action: 'confirm-artifact', workspaceId: workspace, taskId: task.id,
            artifactKey: selectedArtifact.key, baseSha: selectedArtifact.sha256 })
          await loadTask(task.id, undefined, true)
          overviewRefresh.current()
        } catch (e) { setArtifactError(e.message) }
        finally { setArtifactSaving(false) }
      }

      function onPointerDown(event) {
        if (event.button !== 0) return
        const canvas = canvasRef.current
        if (!canvas) return
        drag.current = { down: true, moved: false, x: event.clientX, y: event.clientY, left: canvas.scrollLeft, top: canvas.scrollTop }
        canvas.dataset.drag = 'true'
      }

      function onPointerMove(event) {
        if (!drag.current.down) return
        const canvas = canvasRef.current
        if (!canvas) return
        const dx = event.clientX - drag.current.x
        const dy = event.clientY - drag.current.y
        if (Math.abs(dx) + Math.abs(dy) > 5) drag.current.moved = true
        if (drag.current.moved) {
          if (!canvas.hasPointerCapture(event.pointerId)) canvas.setPointerCapture(event.pointerId)
          event.preventDefault()
          canvas.scrollLeft = drag.current.left - dx
          canvas.scrollTop = drag.current.top - dy
        }
      }

      function onPointerUp(event) {
        if (!drag.current.down) return
        drag.current.down = false
        const canvas = canvasRef.current
        if (canvas) {
          delete canvas.dataset.drag
          if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
        }
      }

      function cardClick(item) {
        if (drag.current.moved) return
        if (Object.hasOwn(skillDetails, item.id)) {
          setDetailSkillId(item.id)
          setSkillFromGuide(false)
          setViewMode('skill-detail')
          return
        }
        shakeCard(item.id)
        useSkill(item.id)
      }

      function renderWorkflowGuide() {
        const guideSkill = id => {
          const canOpen = Object.hasOwn(skillDetails, id)
          return h(canOpen ? 'button' : 'div', {
            key: id, className: 'uxbp-guide-skill', 'data-skill': id,
            ...(canOpen ? { type: 'button', onClick: () => {
              setDetailSkillId(id)
              setSkillFromGuide(true)
              setViewMode('skill-detail')
            } } : {}),
          }, h('span', { className: 'uxbp-art', 'aria-hidden': true }, h(SkillArt, { skillId: id })), h('span', null, nameOf(id)))
        }
        const arrow = key => h('span', { key, className: 'uxbp-guide-arrow', 'aria-hidden': true },
          h(Icon, { path: 'M4 12h15m-5-5 5 5-5 5' }))
        const rail = (first, middle, last, fanIn = false) => h('div', { className: 'uxbp-guide-rail' }, first,
          fanIn ? h('span', { className: 'uxbp-guide-fan-in', 'aria-hidden': true },
            h('svg', { viewBox: '0 0 24 121', preserveAspectRatio: 'none' },
              h('path', { d: 'M0 18.5C13 18.5 9 60.5 17 60.5M0 60.5H21M0 102.5C13 102.5 9 60.5 17 60.5M17 56.5l4 4-4 4',
                fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' }))) : arrow('first'),
          middle, arrow('second'), last)
        const skillRow = ids => h('div', { className: 'uxbp-guide-skill-row' }, ...ids.map(guideSkill))
        const branch = (label, ids) => h('div', { className: 'uxbp-guide-branch' }, h('h3', null, t(label)), skillRow(ids))
        const crossing = (ids, reason) => h('div', { className: 'uxbp-guide-crossing' },
          rail(...ids.map(guideSkill)), h('p', null, t(reason)))
        const entries = h('div', { className: 'uxbp-guide-entry-stack' },
          ...['objective-data-analysis', 'subjective-feedback-analysis', 'experience-heuristic-analysis'].map(guideSkill))
        return h('section', { className: 'uxbp-guide', 'aria-labelledby': 'uxbp-guide-title' },
          h('div', { className: 'uxbp-guide-inner' },
            h('header', { className: 'uxbp-guide-head' },
              h('button', { type: 'button', className: 'uxbp-detail-back', onClick: () => setViewMode('canvas') },
                h(Icon, { path: 'M20 12H4m6-6-6 6 6 6' }), t('backToWorkbench')),
              h('h1', { id: 'uxbp-guide-title' }, t('workflowGuide')),
              h('p', null, t('guideLead'))),
            h('div', { className: 'uxbp-guide-lanes' },
              h('section', { className: 'uxbp-guide-lane', 'data-evidence': false },
                h('header', null, h('h2', null, t('guideDesign')), h('p', null, t('guideDesignLead'))),
                rail(guideSkill('prd-review'), guideSkill('page-spec'), guideSkill('ux-proto-g')),
                branch('guideBeforeSpec', ['uxs', 'stories', 'journey-analysis']),
                branch('guideAfterSpec', ['solution-swimlane', 'edge', 'board'])),
              h('section', { className: 'uxbp-guide-lane', 'data-evidence': true },
                h('header', null, h('h2', null, t('guideEvidence')), h('p', null, t('guideEvidenceLead'))),
                rail(entries, guideSkill('evidence-govern'), guideSkill('root-cause-synthesis'), true),
                h('div', { className: 'uxbp-guide-branch' },
                  h('p', null, t('guideReviewLoop')),
                  h('div', { className: 'uxbp-guide-return' }, guideSkill('outcome-validation-recheck'), arrow('review'), guideSkill('evidence-govern'))),
                branch('guideAfterEvidence', ['business-impact', 'evidence-archive']))),
            h('section', { className: 'uxbp-guide-crossings' },
              h('h2', null, t('guideCrossings')),
              crossing(['root-cause-synthesis', 'problem-framing', 'page-spec'], 'guideAnalysisToDesign'),
              crossing(['page-spec', 'journey-metrics', 'objective-data-analysis'], 'guideDesignToAnalysis')),
            h('section', { className: 'uxbp-guide-support' },
              h('h2', null, t('guideSupport')),
              skillRow(['data-visualization', 'knowledge-wiki']))))
      }

      function renderSkillDetail() {
        const [when, input, output] = skillDetails[detailSkillId]
        const detail = detailExtensions[detailSkillId]
        const reviewView = detailSkillId === 'prd-review'
        const strategyView = detailSkillId === 'uxs'
        const flowCard = (id, position) => {
          const current = id === detailSkillId
          const canOpen = !current && Object.hasOwn(skillDetails, id)
          return h(canOpen ? 'button' : 'div', {
            key: id, className: 'uxbp-flow-card ' + (position ? 'uxbp-flow-' + position : 'uxbp-related-current'), 'data-current': current,
            'aria-current': current ? 'page' : undefined,
            ...(canOpen ? { type: 'button', onClick: () => setDetailSkillId(id) } : {}),
          }, h('span', { className: 'uxbp-art', 'aria-hidden': true }, h(SkillArt, { skillId: id })),
          h('strong', null, nameOf(id)))
        }
        const edgeCaption = (label, reason) => h('span', { className: 'uxbp-flow-caption' },
          h('b', null, t(label) + t('skillFlowSeparator')), t(reason))
        const flowEdge = (position, label, reason, curve) => h('div', { className: 'uxbp-flow-edge uxbp-flow-' + position },
          curve && h('svg', { className: 'uxbp-flow-curve', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true },
            h('path', { d: curve, fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke' })),
          edgeCaption(label, reason), h('i', { 'aria-hidden': true }))
        const relatedMap = () => {
          const currentRow = strategyView || Math.max(detail?.before?.length ?? 0, detail?.after?.length ?? 0) === 3 ? 2 : 1
          const rows = currentRow === 2 ? [2, 1, 3] : [1, 2]
          const configuredRoutes = direction => (detail?.[direction] ?? []).map(([id, , , label], index, group) => ({
            id, row: rows[index], before: direction === 'before', fan: group.length > 1,
            label, primary: label === 'skillFlowPrimary', reason: `${detailSkillId}.${direction}.${id}`,
          }))
          const routes = detail ? [...configuredRoutes('before'), ...configuredRoutes('after')] : strategyView ? [
            { id: 'prd-review', row: 2, before: true, reason: 'uxsBeforePrd' },
            { id: 'journey-analysis', row: 2, primary: true, fan: true, reason: 'uxsAfterJourney' },
            { id: 'stories', row: 1, fan: true, reason: 'uxsAfterStories' },
            { id: 'page-spec', row: 3, fan: true, reason: 'uxsAfterPageSpec' },
          ] : [
            { id: 'prd-review', row: 1, before: true, reason: 'pageSpecBeforePrd' },
            { id: 'uxs', row: 2, before: true, reason: 'pageSpecBeforeUxs' },
            { id: 'ux-proto-g', row: 1, primary: true, reason: 'pageSpecAfterPrototype' },
          ]
          return h('div', { className: 'uxbp-related-map', role: 'group', 'aria-labelledby': 'uxbp-skill-workflow-title',
            style: { '--current-row': currentRow } },
          flowCard(detailSkillId),
          ...routes.map(({ id, row, before, primary, fan, label, reason }) => {
            const fromY = row === currentRow ? 50 : row > currentRow ? 25 : 75
            const toY = 100 - fromY
            const curve = fan ? `C15 ${fromY} 13 ${toY} 38 ${toY} H100` : `C52 ${fromY} 48 ${toY} 100 ${toY}`
            const path = fromY === toY ? 'M0 50H100' : `M0 ${fromY} ${curve}`
            return h('div', { key: id, className: 'uxbp-related-route', 'data-before': Boolean(before),
              style: { '--card-row': row, '--edge-rows': `${Math.min(row, currentRow)} / ${Math.max(row, currentRow) + 1}`,
                '--target-y': toY + '%' } },
            h('div', { className: 'uxbp-related-edge', 'data-primary': Boolean(primary), 'data-fan': Boolean(fan),
              'data-slope': row < currentRow ? 'up' : row > currentRow ? 'down' : undefined },
              h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true },
                h('path', { d: path, fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke' })),
              h('i', { 'aria-hidden': true }),
              edgeCaption(label ?? (before ? 'skillFlowBefore' : primary ? 'skillFlowPrimary' : 'skillFlowOptional'), reason)),
            flowCard(id, 'target'))
          }))
        }
        return h('section', { className: 'uxbp-task-detail' },
          h('header', { className: 'uxbp-skill-detail-header' },
            h('button', { type: 'button', className: 'uxbp-detail-back', onClick: () => setViewMode(skillFromGuide ? 'guide' : 'canvas') },
              h(Icon, { path: 'M20 12H4m6-6-6 6 6 6' }), t(skillFromGuide ? 'backToGuide' : 'backToSkills')),
            h('div', { className: 'uxbp-skill-detail-intro' },
              h('div', { className: 'uxbp-art', 'aria-hidden': true }, h(SkillArt, { skillId: detailSkillId })),
              h('h1', null, nameOf(detailSkillId)),
              h('button', { type: 'button', className: 'uxbp-btn uxbp-primary',
                onClick: () => {
                  setViewMode('canvas')
                  useSkill(detailSkillId)
                  requestAnimationFrame(() => inputRef.current?.focus())
                },
              }, t('useSkill')))),
          h('div', { className: 'uxbp-skill-detail-content', key: detailSkillId },
            h('section', null, h('h2', null, t('skillWhen')), h('p', null, t(when))),
            h('section', null, h('h2', null, t('skillInput')), h('p', null, t(input))),
            h('section', null, h('h2', null, t('skillOutput')), h('p', null, t(output))),
            h('section', { className: 'uxbp-skill-workflow' },
              h('h2', { id: 'uxbp-skill-workflow-title' }, t(detail?.support ? 'skillSupport' : 'skillNext')),
              detail?.support ? h('div', { className: 'uxbp-detail-support' },
                ...detail.support.map(([, , , , ids], index) => {
                  const key = `${detailSkillId}.support.${index}`
                  return h('div', { key }, h('h3', null, t(key + '.title')), h('p', null, t(key + '.copy')),
                    h('div', { className: 'uxbp-detail-support-nodes' }, ...ids.map(id => flowCard(id, 'support'))))
                })) : reviewView ? h('div', { className: 'uxbp-flow', role: 'group', 'aria-labelledby': 'uxbp-skill-workflow-title' },
                flowCard('prd-review', 'source'),
                flowEdge('main', 'skillFlowPrimary', 'prdNextPage'),
                flowCard('page-spec', 'spec'),
                flowEdge('next', 'skillFlowPrimary', 'prdNextPrototype'),
                flowCard('ux-proto-g', 'prototype'),
                flowEdge('optional', 'skillFlowOptional', 'prdNextStrategy', 'M0 0 C55 0 45 100 100 100'),
                flowCard('uxs', 'strategy'),
                flowEdge('return', 'skillFlowBackToSpec', 'uxsAfterPageSpec', 'M58 100 C58 56 44 44 44 0')) : relatedMap())))
      }

      function isPending(item) {
        return ['waiting_response', 'ready_for_confirmation'].includes(item?.reviewStatus)
      }

      function renderOverview() {
        const pending = overview?.pending
        const closed = latest?.status === 'completed'
        const paused = latest?.status === 'paused'
        const [recommendation, ...alternatives] = overview?.next ?? []
        const currentSkill = latest?.round?.skill || latest?.lastSkill
        const recorded = (overview?.artifacts ?? []).filter(item => !item.missing)
        const reviewRecord = recorded.find(item => item.key === 'prd-review-record')
        const steps = (latest?.skills ?? []).flatMap(id => {
          const artifact = recorded.find(item => item.key !== 'prd-review-record' && item.skill === id)
          const current = !closed && id === currentSkill
          const executing = current && !paused && latestRunning === true
          const waiting = (pending?.skill ?? (pending?.key === 'prd-review-record' ? 'prd-review' : pending?.key)) === id
          const awaitingRound = current && latest.round && !overview.output
          const done = Boolean(artifact && !artifact.stale && !isPending(artifact) && !executing && !awaitingRound)
          const status = executing ? 'workingOn' : waiting ? 'awaiting' : done ? 'completed'
            : artifact?.stale ? 'needsReview' : current && paused ? 'paused' : 'awaitingOutput'
          const skillStep = { id, label: artifact?.key === 'prd-review' ? artifact.label
            : id === 'prd-review' && reviewRecord ? t('requirementsBaseline') : nameOf(id), current, done, status }
          if (id !== 'prd-review' || !reviewRecord) return [skillStep]
          const replied = overview.reviewReplyReceived
          return [
            { id: reviewRecord.key, label: reviewRecord.label, done: !reviewRecord.stale, status: reviewRecord.stale ? 'needsReview' : 'completed' },
            ...(replied || isPending(reviewRecord)
              ? [{ id: 'prd-review-reply', label: t('userReply'), done: replied,
              current: current && !executing && !replied && !artifact, status: replied ? 'completed' : 'awaiting' }]
              : []),
            { ...skillStep, current: current && (executing || !(isPending(reviewRecord) && !replied && !artifact)) },
          ]
        })
        const origin = leftView === 'detail' ? detailOrigin : tab
        const done = (overview?.artifacts ?? []).filter(item => item.missing || !isPending(item) ||
          (item.key === 'prd-review-record' && recorded.some(artifact => artifact.key === 'prd-review')))
        return h('aside', { className: 'uxbp-aside', 'aria-label': t('latestTask') },
          h('header', { className: 'uxbp-panel-head' },
            h('div', { className: 'uxbp-overview-top' },
              h('div', { className: 'uxbp-taskline' },
                h('h2', null, latest?.title ?? t('latestTask')),
                latest && h('span', { className: 'uxbp-status' }, t('latestTask')))),
            latest && h('div', { className: 'uxbp-overview-meta' },
              h('div', { className: 'uxbp-meta' },
                h('time', { dateTime: latest.createdAt }, formatWhen(latest.createdAt)))),
            latest && (leftView !== 'detail' || taskId !== latest.id) &&
              h('button', { type: 'button', className: 'uxbp-use uxbp-view-task', disabled: sending || artifactSaving || messageSending,
                onClick: () => void openTask(latest, undefined, origin) }, t('viewTaskDetail'))),
          h('div', { className: 'uxbp-overview-body' },
            overviewError && h('p', { className: 'uxbp-empty', role: 'status' }, t('overviewUnavailable')),
            !latest && !overviewError && h('p', { className: 'uxbp-empty' }, t('noTask')),
            steps.length > 0 && h('section', { className: 'uxbp-overview-section' },
              h('h3', null, t('currentStage')),
              h('ol', { className: 'uxbp-step-list', role: 'list' },
                ...steps.map(step => h('li', {
                  key: step.id, 'data-done': step.done, 'aria-current': step.current ? 'step' : undefined,
                  title: t(step.status), 'aria-label': step.label + ' · ' + t(step.status),
                }, step.status === 'workingOn'
                  ? h('span', { className: 'uxbp-step-spinner', 'aria-hidden': true })
                  : h(Icon, { path: step.done ? 'm5 12 4 4L19 6' : 'M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z' }),
                h('span', null, step.label))))),
            latest && !closed && (pending || recommendation) && h('section', { className: 'uxbp-overview-section' },
              h('h3', null, t('next')),
              h('div', { className: 'uxbp-next-card' },
                !pending && h('div', { className: 'uxbp-art' }, h(SkillArt, { skillId: recommendation.id })),
                h('div', { className: 'uxbp-card-body' },
                  h('strong', null, pending?.label ?? recommendation.name),
                  !pending && h('p', null, recommendation.reason)),
                h('div', { className: 'uxbp-card-foot' },
                  !pending && h('code', null, '/' + recommendation.id),
                  h('button', { type: 'button', className: pending ? 'uxbp-use' : 'uxbp-use uxbp-next-start', disabled: !pending && latestBusy,
                    onClick: () => pending ? void openTask(latest, pending.key, origin) : void prepareHandoff(recommendation) },
                  t(pending ? 'viewPending' : 'startNextSkill')))),
              !pending && alternatives.length > 0 && h('ul', { className: 'uxbp-next-alternatives', 'aria-label': t('skillFlowOptional') },
                ...alternatives.map(item => h('li', { key: item.id },
                  h('div', { className: 'uxbp-art', 'aria-hidden': true }, h(SkillArt, { skillId: item.id })),
                  h('div', { className: 'uxbp-next-alternative-label' }, h('span', null, item.name), h('code', null, item.id)),
                  h('button', { type: 'button', className: 'uxbp-use uxbp-next-start', disabled: latestBusy,
                    'aria-label': t('startNextSkill') + ' ' + item.name, onClick: () => void prepareHandoff(item) },
                  t('startNextSkill')))))),
            latest && h('section', { className: 'uxbp-overview-section' },
              h('h3', null, t('taskFiles')),
              done.length === 0 ? h('p', { className: 'uxbp-empty' }, t('noArtifacts'))
                : h('ul', { className: 'uxbp-done-list', role: 'list' },
                    ...done.map(item => h('li', { key: item.key },
                      h('button', { type: 'button', className: 'uxbp-output-row', title: item.missing ? t('artifactMissing') : item.stale ? t('needsReview') : undefined,
                        onClick: () => void openTask(latest, item.key, origin) },
                        h(Icon, { path: item.stale || item.missing ? 'M12 7v5m0 4h.1' : 'm5 12 4 4L19 6' }),
                        h('span', null, item.label, item.missing ? ' · ' + t('artifactMissing') : ''),
                        h(Icon, { path: 'm9 6 6 6-6 6' }))))))))
      }

      function renderArtifactSteps(items, selectedKey, onSelect) {
        return items.length > 0 && h('ol', { className: 'uxbp-artifact-steps', role: 'list', 'aria-label': t('artifactSteps') },
          ...items.map((item, index) => h('li', { key: item.key },
            index > 0 && h(Icon, { path: 'm9 6 6 6-6 6' }),
            h('button', {
              type: 'button', className: 'uxbp-artifact-step', 'aria-pressed': item.key === selectedKey,
              onClick: () => onSelect(item.key),
            }, h('span', { className: 'uxbp-artifact-step-number', 'aria-hidden': true }, index + 1), h('span', null, item.label)))))
      }

      function renderTaskDetail() {
        if (!task) return null
        const meta = selectedArtifact
        const executing = task.status === 'active' && task.sessionId === sessionId && (running || sending || messageSending)
        const showExecutionInBody = executing && !artifactEditing && (artifacts.length === 0 || !artifactContent.trim())
        const canOpenPrototype = Boolean(window.dshDesktop?.fileActions) && meta?.key === 'ux-proto-g' && !meta.stale && !meta.missing
        const prototypeFooter = canOpenPrototype && h('div', { className: 'uxbp-prototype-footer' },
          h('button', { type: 'button', className: 'uxbp-btn', disabled: prototypeOpening,
            onClick: () => void viewPrototype() }, prototypeOpening ? t('loading') : t('viewPrototype')),
          prototypeResult?.id === task.id && prototypeResult.workspace === workspace &&
            h('p', { className: 'uxbp-prototype-notice', role: prototypeResult.error ? 'alert' : 'status' }, prototypeResult.text))
        const executionLink = task.sessionId && h('button', { type: 'button', className: 'uxbp-session-link',
          onClick: () => uiWorkspace.openSession(task.sessionId) }, t('enter'))
        const executionState = showExecutionInBody && h('div', { className: 'uxbp-running-state' },
          h('svg', { className: 'uxbp-running-art', viewBox: '0 0 92 74', fill: 'none', 'aria-hidden': true },
            h('rect', { x: 19, y: 5, width: 49, height: 62, rx: 8, fill: 'var(--soft)', stroke: 'var(--line-strong)' }),
            h('path', { d: 'M29 19h27M29 29h16M29 54h26', stroke: 'var(--faint)', strokeWidth: 1.8, strokeLinecap: 'round' }),
            h('path', { d: 'M30 47l7-7 7 3 10-8', stroke: 'var(--accent)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }),
            h('g', { className: 'uxbp-analysis-lens' },
              h('circle', { cx: 58, cy: 33, r: 11, fill: 'var(--card)', fillOpacity: .7, stroke: 'var(--accent)', strokeWidth: 2 }),
              h('path', { d: 'm66 41 8 8', stroke: 'var(--accent)', strokeWidth: 2.5, strokeLinecap: 'round' }))),
          h('strong', { role: 'status' }, t('runningTask')),
          executionLink && h('p', { className: 'uxbp-running-note' }, t('followExecution'), ' ', executionLink))
        const canConfirm = task.status === 'active' && meta?.reviewStatus === 'ready_for_confirmation' && !meta.stale && !meta.missing
        const detailStatus = meta?.missing ? t('artifactMissing') : meta?.manualLock
          ? t('manualEdited')
          : [isPending(meta) ? t('needsReview') : meta?.reviewStatus, meta?.stale ? t('stale') : ''].filter(Boolean).join(' · ')
        const artifactPanel = artifacts.length === 0
          ? h('div', { className: 'uxbp-artifact-panel' }, executionState || h('p', { className: 'uxbp-empty' }, t('noArtifacts')))
          : h('div', { className: 'uxbp-artifact-panel' },
              h('div', { className: 'uxbp-artifact-toolbar' },
                h('div', { className: 'uxbp-artifact-meta' },
                  h('strong', null, meta?.label ?? ''),
                  detailStatus && h('span', null, detailStatus),
                  meta?.origin === 'user' && !meta?.manualLock && h('span', null, t('manualEdited'))),
                h('div', { className: 'uxbp-artifact-actions' },
                  artifactEditing
                    ? h('button', { type: 'button', className: 'uxbp-btn', disabled: artifactSaving, onClick: () => void saveArtifact() }, artifactSaving ? t('loading') : t('save'))
                    : meta?.editable && h('button', { type: 'button', className: 'uxbp-btn', onClick: startEdit }, t('editArtifact')),
                  canShareArtifact && h('button', { type: 'button', className: 'uxbp-btn uxbp-primary',
                    'aria-label': t('shareArtifactLabel'), onClick: openSharePreview }, t('shareForReview')),
                  canConfirm && h('button', { type: 'button', className: 'uxbp-btn uxbp-primary',
                    disabled: artifactSaving || artifactLoading || Boolean(artifactError) || running || messageSending,
                    onClick: () => void confirmOutput() }, t('confirmOutput')),
                  artifactEditing && h('button', { type: 'button', className: 'uxbp-btn', disabled: artifactSaving, onClick: cancelEdit }, t('cancel')))),
              artifactError && h('p', { className: 'uxbp-artifact-error', role: 'alert' }, artifactError),
              artifactEditing
                ? h('textarea', {
                    className: 'uxbp-artifact-edit', value: artifactDraft, spellCheck: false,
                    onChange: event => setArtifactDraft(event.target.value),
                  })
                : meta?.missing ? null : executionState || (artifactLoading
                  ? h('div', { className: 'uxbp-artifact-scroll' }, h('p', { className: 'uxbp-empty' }, t('loading')))
                  : meta?.format === 'html' && !artifactError && artifactContent
                    ? h('iframe', { className: 'uxbp-artifact-html', title: meta.label, sandbox: 'allow-scripts allow-downloads', referrerPolicy: 'no-referrer',
                        srcDoc: artifactContent.replace(/^\s*<!doctype html>/i, '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; base-uri \'none\'; form-action \'none\'">') })
                    : h(MarkdownView, { key: selectedArtifactKey, content: artifactContent, outlineLabel: t('documentOutline'), footer: prototypeFooter })))

        return h('section', { className: 'uxbp-task-detail' },
          h('div', { className: 'uxbp-detail-head' },
            h('div', { className: 'uxbp-detail-controls' },
              h('button', { type: 'button', className: 'uxbp-detail-back', onClick: backToCanvas },
                h(Icon, { path: 'M20 12H4m6-6-6 6 6 6' }),
                detailOrigin === 'sediment' ? t('backToSediment') : t('backToTasks')),
              h('div', { className: 'uxbp-detail-actions' },
                sharedEnabled && h('button', { type: 'button', className: 'uxbp-btn',
                  onClick: () => void publishSharedCurrentTask() }, t('sharedPublish')),
                shareEnabled && h('button', { type: 'button', className: 'uxbp-btn uxbp-primary',
                  'aria-label': t('shareTaskLabel'), onClick: () => void loadTaskReview(openSharePanel({
                    mode: 'task', taskId, busy: true,
                  })) }, t('shareForReview')),
                h('button', { type: 'button', className: 'uxbp-btn', onClick: () => void rename() }, t('rename')))),
            h('div', { className: 'uxbp-detail-summary' },
              h('div', { className: 'uxbp-detail-heading' },
                h('h1', null, task.title || t('taskName')),
                h('p', null, formatWhen(task.createdAt))),
              renderArtifactSteps(artifacts, selectedArtifactKey, selectArtifact)),
            executing && !showExecutionInBody && h('p', { className: 'uxbp-running-note uxbp-running-summary', role: 'status' },
              t('runningTask'), ' ', executionLink)),
          artifactPanel,
          renderConversation(),
          messageFiles.length > 0 && h('div', { className: 'uxbp-composer-tags' },
            ...messageFiles.map((file, i) => h('span', { className: 'uxbp-chip', key: i }, file.name,
              h('button', { type: 'button', disabled: messageSending, 'aria-label': t('remove') + ' ' + file.name,
                onClick: () => setMessageFiles(items => items.filter((_, index) => i !== index)) }, '×')))),
          h('div', { className: 'uxbp-detail-composer' },
            h('label', { className: 'uxbp-btn uxbp-up' }, t('attach'),
              h('input', { type: 'file', multiple: true, disabled: messageSending, onChange: event => {
                const picked = Array.from(event.currentTarget.files ?? [])
                setMessageFiles(items => [...items, ...picked])
                event.currentTarget.value = ''
              } })),
            h('textarea', {
              rows: 1, 'aria-label': t('detailPlaceholder'),
              value: messageText, placeholder: t('detailPlaceholder'),
              disabled: messageSending,
              onChange: event => setMessageText(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void sendConversation(true)
                }
              },
            }),
            h('button', {
              type: 'button', className: 'uxbp-btn uxbp-primary uxbp-run', title: t('send'), 'aria-label': t('send'),
              disabled: messageSending || (!messageText.trim() && !messageFiles.length),
              onClick: () => void sendConversation(true),
            }, h(Icon, { path: 'M12 19V5m-6 6 6-6 6 6' }))))
      }

      async function runSharedAssistant(modeOverride) {
        const reviewId = sharedDetail?.review?.id
        const items = sharedDetail?.items ?? []
        const item = items.find(value => value.id === sharedArtifactId) ?? items[0]
        const mode = modeOverride || sharedAssistantMode
        const typed = sharedAssistantQuestion.trim()
        const question = typed || (mode === 'diagnose'
          ? '诊断当前评审：总结评审文档和评论回复，指出信息缺口、矛盾和风险。'
          : '总结当前评审：按评审文档、评论回复、结论三部分给出简短总结。')
        if (!reviewId || !item || sharedAssistantBusy) return
        const request = sharedDetailRequest.current
        const isCurrent = () => sharedDetailRequest.current === request && workspaceRef.current === workspace
        setSharedAssistantMode(mode)
        setSharedAssistantAsked(typed || t(mode === 'diagnose' ? 'sharedAssistantDiagnosis' : 'sharedAssistantSummary'))
        setSharedAssistantBusy(true)
        setSharedAssistantError('')
        setSharedAssistantAnswer(null)
        if (sharedAssistantScroll.current) sharedAssistantScroll.current.scrollTop = 0
        try {
          const result = await api(null, {
            action: 'ask-shared-review', workspaceId: workspace, reviewId, artifactId: item.id, question, mode,
          }, undefined)
          if (isCurrent()) {
            setSharedAssistantAnswer(result)
            setSharedAssistantQuestion('')
          }
        } catch (e) {
          if (isCurrent()) setSharedAssistantError(e.message + (e.code ? ' · ' + e.code : ''))
        } finally {
          setSharedAssistantBusy(false)
        }
      }

      async function revokeSharedReview() {        const id = sharedDetail?.review?.id
        if (!id || sharedDetail.review.state !== 'active') return
        if (!window.confirm(t('shareRevokeConfirm'))) return
        const request = sharedDetailRequest.current
        try {
          const data = await api(null, { action: 'revoke-shared-review', workspaceId: workspace, reviewId: id })
          sharedCache.current.delete(id)
          if (workspaceRef.current !== workspace) return
          if (sharedDetailRequest.current === request) {
            setSharedDetail(previous => previous ? { ...previous, review: data.review } : previous)
            setSharedComments([])
            setSharedNotice(t('sharedRevoked'))
          }
          await loadSharedReviews()
        } catch (e) {
          if (isAuthError(e)) {
            markSharedUnconfigured()
            openSharedAuth()
          } else if (sharedDetailRequest.current === request && workspaceRef.current === workspace) {
            setSharedError(e.message)
          }
        }
      }

      function renderSharedAssistant() {
        if (leftView !== 'shared-detail' || !sharedDetail?.review) return null
        const items = sharedDetail.items ?? []
        const artifact = items.find(item => item.id === sharedArtifactId) ?? items[0]
        const close = () => {
          sharedAssistantDialog.current?.close()
          setSharedAssistantOpen(false)
        }
        const choices = compact => [
          ['summary', 'sharedAssistantSummary', 'sharedAssistantSummaryHint'],
          ['diagnose', 'sharedAssistantDiagnosis', 'sharedAssistantDiagnosisHint'],
        ].map(([mode, label, hint]) => h('button', {
          key: mode, type: 'button', className: 'uxbp-assistant-mode',
          'data-on': compact && sharedAssistantMode === mode,
          disabled: sharedAssistantBusy || !artifact, onClick: () => void runSharedAssistant(mode),
        }, h('strong', null, t(label)), !compact && h('span', null, t(hint))))

        return [
          h('button', {
            key: 'assistant-fab', type: 'button', className: 'uxbp-assistant-fab',
            title: t('sharedAssistant'), 'aria-label': t('sharedAssistant'), 'aria-haspopup': 'dialog',
            disabled: !artifact,
            onClick: () => { setSharedAssistantOpen(true); setSharedAssistantError('') },
          }, h(Icon, { path: assistantIconPath })),
          sharedAssistantOpen && h('dialog', {
            key: 'assistant-panel', ref: sharedAssistantDialog, className: 'uxbp-assistant-panel', 'aria-labelledby': 'uxbp-assistant-title',
            onCancel: event => { event.preventDefault(); if (!sharedAssistantBusy) close() },
            onClick: event => { if (event.target === event.currentTarget && !sharedAssistantBusy) close() },
          },
            h('header', { className: 'uxbp-assistant-head' },
              h('span', { className: 'uxbp-assistant-mark' }, h(Icon, { path: assistantIconPath })),
              h('div', { className: 'uxbp-assistant-title' },
                h('h2', { id: 'uxbp-assistant-title' }, t('sharedAssistant')),
                h('p', { title: artifact?.title ?? sharedDetail.review.title }, artifact?.title ?? sharedDetail.review.title)),
              h('button', { type: 'button', className: 'uxbp-btn uxbp-icon', disabled: sharedAssistantBusy,
                title: t('sharedAssistantClose'), 'aria-label': t('sharedAssistantClose'), onClick: close },
              h(Icon, { path: 'm6 6 12 12M18 6 6 18' }))),
            h('div', { ref: sharedAssistantScroll, className: 'uxbp-assistant-scroll' },
              sharedAssistantAsked
                ? h('p', { className: 'uxbp-assistant-question' }, sharedAssistantAsked)
                : h(Fragment, null,
                  h('p', { className: 'uxbp-assistant-greeting' }, t('sharedAssistantGreeting')),
                  h('div', { className: 'uxbp-assistant-modes' }, ...choices(false))),
              sharedAssistantError && h('p', { className: 'uxbp-error', role: 'alert' }, sharedAssistantError),
              sharedAssistantBusy && h('p', { className: 'uxbp-assistant-status', role: 'status' }, t('sharedAssistantPending')),
              sharedAssistantBlocks && h('div', { className: 'uxbp-assistant-answer uxbp-md', 'aria-live': 'polite' }, ...sharedAssistantBlocks),
              sharedAssistantAnswer?.knowledgeSources?.length
                ? h('p', { className: 'uxbp-assistant-sources' },
                  '知识来源：' + sharedAssistantAnswer.knowledgeSources.map(item => item.title).join('、'))
                : null),
            h('form', { className: 'uxbp-assistant-compose', onSubmit: event => {
              event.preventDefault()
              if (sharedAssistantQuestion.trim()) void runSharedAssistant()
            } },
              sharedAssistantAsked && h('div', { className: 'uxbp-assistant-shortcuts' }, ...choices(true)),
              h('div', { className: 'uxbp-assistant-input' },
                h('textarea', {
                  rows: 2, value: sharedAssistantQuestion, disabled: sharedAssistantBusy,
                  placeholder: t('sharedAssistantPrompt'), 'aria-label': t('sharedAssistantPrompt'),
                  onChange: event => setSharedAssistantQuestion(event.target.value),
                  onKeyDown: event => {
                    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                    event.preventDefault()
                    event.currentTarget.form.requestSubmit()
                  },
                }),
                h('button', { type: 'submit', className: 'uxbp-assistant-send',
                  disabled: sharedAssistantBusy || !sharedAssistantQuestion.trim(),
                  title: t('send'), 'aria-label': t('send'),
                }, h(Icon, { path: 'M12 19V5m-6 6 6-6 6 6' })))))
        ]
      }

      function renderSharedAuth() {
        if (!sharedAuthOpen) return null
        return h('div', {
          className: 'uxbp-auth-backdrop',
          onClick: event => { if (event.target === event.currentTarget && !sharedAuthBusy) setSharedAuthOpen(false) },
        },
          h('div', { className: 'uxbp-auth-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'uxbp-shared-auth-title' },
            h('h2', { id: 'uxbp-shared-auth-title' }, t('sharedAuthTitle')),
            h('p', null, t('sharedAuthHint')),
            h('input', {
              type: 'text', autoFocus: true, value: sharedCodeDraft,
              placeholder: t('sharedAuthPlaceholder'),
              disabled: sharedAuthBusy,
              onChange: event => setSharedCodeDraft(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void saveSharedCode()
                }
              },
            }),
            sharedAuthError && h('p', { className: 'uxbp-auth-error', role: 'alert' }, sharedAuthError),
            h('div', { className: 'uxbp-auth-actions' },
              h('button', { type: 'button', className: 'uxbp-btn', disabled: sharedAuthBusy, onClick: () => setSharedAuthOpen(false) }, t('cancel')),
              h('button', { type: 'button', className: 'uxbp-btn uxbp-primary', disabled: sharedAuthBusy, onClick: () => void saveSharedCode() }, t('sharedAuthSave')))))
      }

      function closeSharedComments() {
        setSharedCommentsOpen(false)
        sharedCommentsToggle.current?.focus()
      }

      function renderSharedComments() {
        const loading = sharedDetail.loading || sharedCommentsLoading
        return h('aside', {
          id: 'uxbp-shared-comments', className: 'uxbp-shared-comments',
          'aria-labelledby': 'uxbp-shared-comments-title', 'data-open': sharedCommentsOpen,
          onKeyDown: event => {
            if (event.key === 'Escape' && sharedCommentsOpen) closeSharedComments()
          },
        },
          h('header', { className: 'uxbp-shared-comments-head' },
            h('h2', { id: 'uxbp-shared-comments-title' }, t('sharedComments')),
            h('button', { type: 'button', className: 'uxbp-btn uxbp-icon uxbp-shared-comment-close', ref: sharedCommentsClose,
              'aria-label': t('sharedCloseComments'), onClick: closeSharedComments },
              h(Icon, { path: 'm6 6 12 12M18 6 6 18' }))),
          h('div', { className: 'uxbp-shared-comment-list' },
            loading && h('p', { className: 'uxbp-empty', role: 'status' }, t('loading')),
            !loading && !sharedCommentError && sharedComments.length === 0 && h('p', { className: 'uxbp-empty' }, t('sharedNoComments')),
            ...sharedComments.map(thread => h('article', { key: thread.id, className: 'uxbp-shared-thread' },
              ...(thread.comments ?? []).map(comment => h('div', { key: comment.id, className: 'uxbp-shared-comment' },
                h('small', null, String(comment.userId ?? '').replace(/^dsh-/, '')),
                h('p', null, commentText(comment.body)))),
              h('button', {
                type: 'button', className: 'uxbp-btn uxbp-shared-reply',
                onClick: () => {
                  setSharedReplyTo(thread.id)
                  setSharedCommentText('')
                  sharedCommentInput.current?.focus()
                },
              }, t('sharedReply'))))),
          !sharedDetail.loading && h('div', { className: 'uxbp-shared-compose' },
            sharedCommentError && h('p', { className: 'uxbp-error', role: 'alert' }, sharedCommentError),
            sharedReplyTo && h('button', { type: 'button', className: 'uxbp-chip', onClick: () => setSharedReplyTo('') }, '× ' + t('sharedReply')),
            h('textarea', {
              ref: sharedCommentInput, rows: 3, value: sharedCommentText, disabled: sharedCommentBusy,
              'aria-label': t(sharedReplyTo ? 'sharedReplyPlaceholder' : 'sharedCommentPlaceholder'),
              placeholder: t(sharedReplyTo ? 'sharedReplyPlaceholder' : 'sharedCommentPlaceholder'),
              onChange: event => setSharedCommentText(event.target.value),
            }),
            h('button', {
              type: 'button', className: 'uxbp-btn uxbp-primary',
              disabled: sharedCommentBusy || !sharedCommentText.trim(),
              onClick: () => void sendSharedComment(),
            }, t('sharedSend'))))
      }

      function renderSharedPage() {
        if (!sharedEnabled) {
          return h('section', { className: 'uxbp-sediment-page' },
            h('p', { className: 'uxbp-empty' }, t('sharedEmpty')))
        }
        if (sharedDetail?.review) {
          const review = sharedDetail.review
          const items = sharedDetail.items ?? []
          const item = items.find(artifact => artifact.id === sharedArtifactId) ?? items[0]
          const heading = h('div', { className: 'uxbp-detail-heading' },
            h('h1', null, review.title),
            review.created_at && h('p', null, [t('share_' + review.state), formatWhen(review.created_at)].join(' · ')))
          if (sharedDetail.loading) {
            return h('section', { className: 'uxbp-task-detail' },
              h('div', { className: 'uxbp-shared-head' },
                h('button', { type: 'button', className: 'uxbp-detail-back', onClick: backToSharedList },
                  h(Icon, { path: 'M20 12H4m6-6-6 6 6 6' }), t('sharedBack'))),
              h('div', { className: 'uxbp-detail-summary' }, heading),
              h('div', { className: 'uxbp-shared-content' },
                h('p', { className: 'uxbp-empty', role: 'status' }, t('loading'))))
          }
          return h('section', { className: 'uxbp-task-detail' },
            h('div', { className: 'uxbp-shared-head' },
              h('button', { type: 'button', className: 'uxbp-detail-back', onClick: backToSharedList },
                h(Icon, { path: 'M20 12H4m6-6-6 6 6 6' }), t('sharedBack')),
              h('div', { className: 'uxbp-shared-actions' },
                h('button', { type: 'button', className: 'uxbp-btn uxbp-shared-comment-toggle', ref: sharedCommentsToggle,
                  'aria-controls': 'uxbp-shared-comments', 'aria-expanded': sharedCommentsOpen,
                  onClick: () => setSharedCommentsOpen(true) }, t('sharedComments')),
                review.state === 'active' && h('button', { type: 'button', className: 'uxbp-btn', onClick: () => void revokeSharedReview() }, t('sharedRevoke')),
                h('button', { type: 'button', className: 'uxbp-btn', onClick: () => void openSharedReview(review.id, true) }, t('sharedRefresh')))),
            h('div', { className: 'uxbp-detail-summary' },
              heading,
              items.length > 1 && renderArtifactSteps(items.map(({ id, title }) => ({ key: id, label: title })), item.id, id => {
                if (id === item.id) return
                setSharedArtifactId(id)
                if (sharedContentRef.current) sharedContentRef.current.scrollTop = 0
              })),
            h('div', { className: 'uxbp-shared-content', ref: sharedContentRef },
              sharedNotice && h('p', { className: 'uxbp-shared-notice', role: 'status' }, sharedNotice),
              sharedError && h('p', { className: 'uxbp-error', role: 'alert' }, sharedError),
              item && h('article', { key: item.id, className: 'uxbp-shared-item' },
                h('h2', null, item.title),
                item.format === 'html'
                  ? (sharedHtmlOpen[item.id]
                    ? h('iframe', {
                        className: 'uxbp-shared-html', title: item.title,
                        sandbox: 'allow-scripts allow-downloads', referrerPolicy: 'no-referrer',
                        srcDoc: String(item.content ?? '').replace(/^\s*<!doctype html>/i, '<!doctype html><meta http-equiv="Content-Security-Policy" content="' + sharedCsp + '">'),
                      })
                    : h('button', {
                        type: 'button', className: 'uxbp-btn',
                        onClick: () => setSharedHtmlOpen(current => ({ ...current, [item.id]: true })),
                      }, t('sharedLoadPrototype')))
                  : h(MarkdownView, { content: String(item.content ?? ''), outlineLabel: t('documentOutline') }))))
        }
        return h('section', { className: 'uxbp-sediment-page', 'aria-label': t('shared') },
          h('div', { className: 'uxbp-sediment-head' },
            h('button', { type: 'button', className: 'uxbp-btn', disabled: sharedLoading,
              onClick: () => void loadSharedReviews() }, t('sharedRefresh'))),
          sharedNotice && h('p', { className: 'uxbp-shared-notice', role: 'status' }, sharedNotice),
          sharedError && h('p', { className: 'uxbp-error', role: 'alert' }, sharedError),
          h('div', { className: 'uxbp-sediment-table', ref: sharedListRef,
            onScroll: event => { sharedListScroll.current = event.currentTarget.scrollTop } },
            h('div', { className: 'uxbp-sediment-table-head' },
              h('span', null, t('shared')),
              h('span', null, t('sediment')),
              h('span', null, t('recordedAt'))),
            sharedReviews.length === 0
              ? !sharedError && h('p', { className: 'uxbp-empty', role: 'status' }, t(sharedLoading ? 'loading' : 'sharedEmpty'))
              : sharedReviews.map(review => h('button', {
                  key: review.id, type: 'button', className: 'uxbp-sediment-row', onClick: () => void openSharedReview(review.id),
                },
                  h('span', { className: 'uxbp-sediment-task' },
                    h('strong', null, review.title),
                    h('span', null, t('share_' + review.state))),
                  h('span', { className: 'uxbp-sediment-skill' }, (review.items ?? []).length + ' ' + t('sediment')),
                  h('span', { className: 'uxbp-sediment-time' }, formatWhen(review.created_at))))))
      }

      function renderSedimentPage() {
        return h('section', { className: 'uxbp-sediment-page' },
          h('div', { className: 'uxbp-sediment-head' },
            shareEnabled && workspace && h('button', { type: 'button', className: 'uxbp-btn', onClick: openShareHistory }, t('shareHistory')),
            h('label', { className: 'uxbp-search' },
              h(Icon, { path: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.4-4.4' }),
              h('input', { placeholder: t('searchTasks'), value: search, onChange: event => setSearch(event.target.value) }))),
          h('div', {
            className: 'uxbp-sediment-table', ref: sedimentRef,
            onScroll: event => { sedimentScroll.current = event.currentTarget.scrollTop },
          },
            h('div', { className: 'uxbp-sediment-table-head' },
              h('span', null, t('taskName')),
              h('span', null, t('skill')),
              h('span', null, t('recordedAt'))),
            filteredTasks.length === 0
              ? h('p', { className: 'uxbp-empty' }, t('emptySediment'))
              : filteredTasks.map(item => h('button', {
                  key: item.id, type: 'button', className: 'uxbp-sediment-row', onClick: () => void openTask(item),
                },
                h('span', { className: 'uxbp-sediment-task' },
                  h('strong', null, item.title)),
                h('span', { className: 'uxbp-sediment-skill' }, (item.skills ?? []).map(nameOf).join(' → ') || '—'),
                h('span', { className: 'uxbp-sediment-time' }, formatWhen(item.updatedAt || item.createdAt))))))
      }


      const sessionTitle = conversations.find(item => item.id === sessionId)?.title ?? (sessionId ? t('session') : t('newSession'))

      return h('main', { className: 'uxbp-root' },
        h('style', null, styles),
        (leftView === 'canvas' || leftView === 'sediment' || leftView === 'shared') && h('header', { className: 'uxbp-top' },
          h('div', { className: 'uxbp-brand' },
            h('div', { className: 'uxbp-tabs', role: 'group' },
              h('button', { type: 'button', className: 'uxbp-tab', 'data-on': tab === 'task', onClick: () => setTab('task') }, t('skillsTab')),
              h('button', { type: 'button', className: 'uxbp-tab', 'data-on': tab === 'sediment', onClick: () => setTab('sediment') }, t('sediment')),
              sharedEnabled && h('button', { type: 'button', className: 'uxbp-tab', 'data-on': tab === 'shared', onClick: () => { setTab('shared'); setViewMode('canvas') } }, t('shared')))),
          h('div', { className: 'uxbp-right-top' },
            h('button', { type: 'button', className: 'uxbp-btn uxbp-guide-entry', disabled: sending || !catalog.length,
              onClick: () => { setOpenMenu(''); setViewMode('guide') } }, t('workflowGuide')),
            h('div', { className: 'uxbp-picker' },
              h('button', { type: 'button', className: 'uxbp-btn', 'aria-expanded': openMenu === 'workspace', title: sessionTitle, onClick: openWorkspaceMenu },
                h(Icon, { path: 'M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z M3 9h18' }),
                h('span', null, workspaces.find(item => item.id === workspace)?.title ?? t('workspace')),
                h(Icon, { path: 'm7 10 5 5 5-5' })),
              openMenu === 'workspace' && h('div', { className: 'uxbp-menu uxbp-wsmenu' },
                h('div', { className: 'uxbp-wspane' },
                  h('div', { className: 'uxbp-menu-title' }, t('workspace')),
                  ...workspaces.map(item => h('button', {
                    key: item.id, type: 'button', className: 'uxbp-option', 'data-on': item.id === menuWorkspace,
                    onMouseEnter: () => previewWorkspace(item.id),
                    onClick: () => previewWorkspace(item.id),
                  }, item.title))),
                h('div', { className: 'uxbp-sessionpane' },
                  h('div', { className: 'uxbp-menu-title' }, t('session')),
                  h('button', {
                    type: 'button', className: 'uxbp-option uxbp-new-session', disabled: submitting.current,
                    onClick: () => chooseSession(menuWorkspace, ''),
                  }, '+ ' + t('newSession')),
                  menuLoading && h('p', { className: 'uxbp-empty' }, '…'),
                  !menuLoading && menuSessions.length === 0 && h('p', { className: 'uxbp-empty' }, t('noSessions')),
                  ...menuSessions.map(item => h('button', {
                    key: item.id, type: 'button', className: 'uxbp-option',
                    'data-on': menuWorkspace === workspace && item.id === sessionId,
                    disabled: submitting.current,
                    onClick: () => chooseSession(menuWorkspace, item.id),
                  }, item.title))))),
            h('button', { type: 'button', className: 'uxbp-btn uxbp-icon', title: t('refreshTasks'), 'aria-label': t('refreshTasks'),
              disabled: !workspace || sending || messageSending || artifactSaving, onClick: () => void refreshWorkspaceTasks() },
              h(Icon, { path: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v6h-6' })),
            h('div', {
              className: 'uxbp-update-wrap',
              onMouseEnter: () => setUpdateMenu(true),
              onMouseLeave: () => setUpdateMenu(false),
            },
              h('button', {
                type: 'button', className: 'uxbp-btn uxbp-icon',
                title: t('updatePlugin'), 'aria-label': t('updatePlugin'),
                'aria-expanded': updateMenu,
                onClick: () => setUpdateMenu(value => !value),
              }, h(Icon, { path: 'M12 3v12m0 0 5-5m-5 5-5-5M5 21h14' })),
              updateMenu && h('div', { className: 'uxbp-menu uxbp-update-menu', role: 'menu' },
                h('div', { className: 'uxbp-menu-title' }, t('updatePlugin')),
                h('div', { className: 'uxbp-update-version', 'data-checked': updateChecked },
                  t('currentVersion') + '：' + (pluginVersion || '—')),
                h('button', {
                  type: 'button', className: 'uxbp-option', role: 'menuitem',
                  onClick: () => setUpdateChecked(true),
                }, t('checkUpdate')),
                h('a', {
                  className: 'uxbp-option uxbp-update-link', role: 'menuitem',
                  href: 'https://github.com/A5356263/UX-Blueprinting/releases/latest',
                  target: '_blank', rel: 'noopener noreferrer',
                  onClick: () => setUpdateMenu(false),
                }, t('openGithub')))))),

        error && h('p', { className: 'uxbp-error', role: 'alert' }, error),

        h('div', { className: 'uxbp-body', 'data-view': leftView },
            h('section', { className: 'uxbp-left', 'data-view': leftView },
              leftView === 'canvas' && h('div', {
                ref: canvasRef, className: 'uxbp-canvas',
                onScroll: event => {
                  canvasScroll.current = { left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }
                },
                onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp,
                onClickCapture: event => {
                  if (!drag.current.moved) return
                  drag.current.moved = false
                  event.preventDefault()
                  event.stopPropagation()
                },
              },
              h('div', { className: 'uxbp-plane' },
                ...groups.map((group, groupIndex) => h('section', { key: group.label, className: 'uxbp-group' },
                  h('h2', null, group.label + '  ' + group.items.length),
                  h('div', { className: 'uxbp-cards' }, ...group.items.map((item, index) => {
                    return h('button', {
                      key: item.id, type: 'button', className: 'uxbp-card',
                      style: group.poses[index],
                      'data-shake': shake === item.id,
                      'data-selected': skill === item.id,
                      onClick: () => cardClick(item),
                      onFocus: () => shakeCard(item.id),
                      onDoubleClick: Object.hasOwn(skillDetails, item.id) ? undefined : () => useSkill(item.id),
                    },
                    h('span', { className: 'uxbp-art' }, h(SkillArt, { skillId: item.id })),
                    h('span', { className: 'uxbp-card-body' },
                      h('strong', null, item.name),
                      h('p', null, item.description)),
                    h('span', { className: 'uxbp-card-foot' },
                      h('code', null, '/' + item.id),
                      h('span', { className: 'uxbp-use', role: 'button', tabIndex: 0, onClick: event => { event.stopPropagation(); shakeCard(item.id); useSkill(item.id) } }, t('useSkill'))))
                  }))))),
              ),
              leftView === 'canvas' && h('div', { className: 'uxbp-composer' },
                 canHandoff && h('p', { className: 'uxbp-handoff' }, t('handoff') + task.title),
                (skill || files.length > 0) && h('div', { className: 'uxbp-chips' },
                  skill && h('span', { className: 'uxbp-chip' },
                    h('span', null, t('skill') + ': ' + nameOf(skill)),
                    h('button', { type: 'button', 'aria-label': t('remove') + ' ' + nameOf(skill), title: t('remove'), onClick: () => setSkill('') }, '×')),
                  ...files.map((file, index) => h('span', { key: index, className: 'uxbp-chip uxbp-file' },
                    h('span', { title: file.name }, file.name),
                    h('button', {
                      type: 'button', 'aria-label': t('remove') + ' ' + file.name, title: t('remove'),
                      onClick: () => setFiles(items => items.filter((_, i) => i !== index)),
                    }, '×')))),
                renderConversation(),
                h('textarea', {
                  ref: inputRef, className: 'uxbp-input', value: text, placeholder: t('placeholder'), disabled: sending,
                  onChange: event => setText(event.target.value),
                  onKeyDown: event => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault(); void sendConversation()
                    }
                  },
                }),
                h('div', { className: 'uxbp-tools' },
                  h('div', { className: 'uxbp-tools-left' },
                    h('label', { className: 'uxbp-btn uxbp-up', title: t('attach'), 'aria-label': t('attach') },
                      h('input', { type: 'file', multiple: true, onChange: event => {
                        const picked = Array.from(event.currentTarget.files ?? [])
                        setFiles(items => [...items, ...picked])
                        event.currentTarget.value = ''
                      } }),
                      h('span', null, t('attach'))),
                    h('button', { type: 'button', className: 'uxbp-btn', disabled: !sessionId, onClick: () => sessionId && uiWorkspace.openSession(sessionId) }, t('enter'))),
                  h('div', { className: 'uxbp-tools-right' },
                    skill === 'ux-proto-g' && h('button', { type: 'button', className: 'uxbp-btn', disabled: sending,
                      onClick: async () => {
                        try { setPrototypeChoice(await choosePrototype(task?.id, text, files)) }
                        catch (e) { setError(e.message) }
                      } }, prototypeChoice?.sourceId ? t('reusePrototype') + ' ✓' : t('reusePrototype')),
                    h('button', { type: 'button', className: 'uxbp-btn uxbp-primary uxbp-run',
                      title: t('send'), 'aria-label': t('send'),
                      disabled: sending || !workspace || (!text.trim() && !files.length && !canHandoff),
                      onClick: () => void sendConversation(),
                    }, h(Icon, { path: 'M12 19V5m-6 6 6-6 6 6' }))))),
              leftView === 'skill-detail' && renderSkillDetail(),
              leftView === 'detail' && renderTaskDetail(),
              leftView === 'guide' && renderWorkflowGuide(),
              leftView === 'sediment' && renderSedimentPage(),
              (leftView === 'shared' || leftView === 'shared-detail') && renderSharedPage()
            ),
            leftView === 'shared-detail' ? renderSharedComments() : h(Fragment, null,
              h('div', { className: 'uxbp-divider', 'aria-hidden': true }),
              renderOverview())),
        renderReuseOptions(), renderSharePanel(), renderSharedAuth(), renderSharedAssistant())
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const disposers = [
          ctx.locale.register(NS, 'en', en),
          ctx.locale.register(NS, 'zh', zh),
        ]
        ctx.effect(() => () => { for (const dispose of disposers) dispose() })
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id, order: 20, label: () => t('title') }, PanelIcon))
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: id }, (props) =>
            h(Workbench, { ...props, translate: t, locale: ctx.locale, sessions: ctx.sessions, uiWorkspace: ctx.uiWorkspace })))
      },
    }
  },
})
