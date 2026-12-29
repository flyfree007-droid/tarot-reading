/*
 * 命运之轮 · 大阿卡纳牌义数据（22 张）
 * 字段说明：
 *   keywords / keywordsR  正位 / 逆位关键词
 *   upright / reversed    正位 / 逆位牌义（沿用原版文案）
 *   advice / adviceR      正位 / 逆位的行动建议（C2 新增）
 *   reflection            给自己的反思提问（C2 新增）
 *   element / astro       元素与占星对应（C2 新增，通用对应体系，仅供联想）
 */
window.TAROT_CARDS = [
  {
    id: 0, name: '愚者', en: 'The Fool', roman: '0', element: '风', astro: '天王星',
    keywords: '开始 · 冒险 · 天真', keywordsR: '鲁莽 · 轻率 · 风险',
    upright: '新的旅程即将开启。保持开放的心态，勇敢迈出第一步。命运的齿轮已为你转动，相信直觉，无畏前行。',
    reversed: '冲动之举可能带来风险。暂停脚步，审视方向，莫让天真变成鲁莽。',
    advice: '把想法拆成一个小到不能再小的第一步，今天就迈出去。',
    adviceR: '先别急着出发，把最坏的情况写下来，看看自己是否承受得起。',
    reflection: '我是在追随直觉，还是在逃避准备？'
  },
  {
    id: 1, name: '魔术师', en: 'The Magician', roman: 'I', element: '风', astro: '水星',
    keywords: '创造力 · 意志 · 掌控', keywordsR: '欺骗 · 滥用 · 失控',
    upright: '你拥有实现目标所需的一切力量。集中意志，善用资源，此刻正是将愿景化为现实的时刻。',
    reversed: '才能被浪费或滥用。警惕操纵与欺骗，确认你手中的工具是否真的为你所用。',
    advice: '列出你手头已有的资源，选一件今天就能落地的去用。',
    adviceR: '检查一下：你是否被漂亮的说辞绕晕了？回到事实本身。',
    reflection: '我手里已经握着哪些还没用起来的牌？'
  },
  {
    id: 2, name: '女祭司', en: 'The High Priestess', roman: 'II', element: '水', astro: '月亮',
    keywords: '直觉 · 潜意识 · 神秘', keywordsR: '沉默 · 封闭 · 忽视',
    upright: '答案不在外界，而在你内心深处。静下来，倾听直觉的低语。有些真相需要时间去浮现。',
    reversed: '忽略了内心的声音。表面的喧嚣掩盖了真相，你需要独处，重新连接内在智慧。',
    advice: '先不表态，给自己留一段安静时间，答案会在里面浮现。',
    adviceR: '别再用忙碌盖过内心的声音，找个独处的晚上听一听。',
    reflection: '我在回避哪一个其实早已知道的答案？'
  },
  {
    id: 3, name: '皇后', en: 'The Empress', roman: 'III', element: '土', astro: '金星',
    keywords: '丰饶 · 滋养 · 创造', keywordsR: '依赖 · 窒息 · 停滞',
    upright: '丰盛的季节到了。无论是事业、情感还是创意，大地母亲将赐予你丰厚的回报。拥抱生命的美好。',
    reversed: '过度依赖或停滞。注意平衡给予与接受，不要让滋养变成窒息。',
    advice: '好好照顾身体和日常，创造力会从被滋养的地方长出来。',
    adviceR: '检查一下你的付出：是在滋养对方，还是在用照顾换控制？',
    reflection: '我最近有好好地被照顾、也好好照顾自己吗？'
  },
  {
    id: 4, name: '皇帝', en: 'The Emperor', roman: 'IV', element: '火', astro: '白羊座',
    keywords: '权威 · 秩序 · 掌控', keywordsR: '专制 · 混乱 · 失控',
    upright: '秩序与纪律将带来稳定。以坚定的意志建立你的王国，承担责任，成为自己的主宰。',
    reversed: '专制或失控。权力被滥用，或是你过于抗拒规则。寻找灵活与纪律之间的平衡。',
    advice: '把目标写成清晰的规则和时间表，先立框架再谈变通。',
    adviceR: '试着松开一点控制，问问身边人真正需要的是什么。',
    reflection: '我是在建立秩序，还是在用控制掩饰不安？'
  },
  {
    id: 5, name: '教皇', en: 'The Hierophant', roman: 'V', element: '土', astro: '金牛座',
    keywords: '传统 · 指引 · 信仰', keywordsR: '反叛 · 质疑 · 突破',
    upright: '寻求导师的指引，或遵循传统的智慧。有时候，答案就在被验证过的道路之上。',
    reversed: '打破常规，质疑权威。你不需要别人的许可来走自己的路。',
    advice: '找一位走过这条路的人聊聊，或回头看看被时间验证过的方法。',
    adviceR: '这条规则还适用于你吗？如果不适用，你可以温和地换一条路。',
    reflection: '我坚持的是信念，还是习惯？'
  },
  {
    id: 6, name: '恋人', en: 'The Lovers', roman: 'VI', element: '风', astro: '双子座',
    keywords: '选择 · 关系 · 和谐', keywordsR: '冲突 · 错误 · 分裂',
    upright: '重要的抉择即将到来。跟随真心，选择与你的价值观相契合的道路。真诚的关系将带来成长。',
    reversed: '价值观冲突或错误的选择。审视内心的真正渴望，不要被表象迷惑。',
    advice: '把选项摊开，问自己：哪一个更贴近我真正看重的东西？',
    adviceR: '先别替对方做决定，把彼此的期待说清楚。',
    reflection: '这个选择，是在靠近我，还是让我远离自己？'
  },
  {
    id: 7, name: '战车', en: 'The Chariot', roman: 'VII', element: '水', astro: '巨蟹座',
    keywords: '胜利 · 意志 · 征服', keywordsR: '失控 · 冒进 · 翻车',
    upright: '克服万难，势如破竹。强大的意志力将带你冲破一切阻碍。保持专注，胜利在望。',
    reversed: '失控或方向错误。急躁冒进只会翻车，你需要停下来重新掌控缰绳。',
    advice: '定好方向，然后把注意力收回来，一次只推进一件事。',
    adviceR: '停一停，看看你是在前进，还是只是在用力？',
    reflection: '我到底想去哪里，而不是只想赢过谁？'
  },
  {
    id: 8, name: '力量', en: 'Strength', roman: 'VIII', element: '火', astro: '狮子座',
    keywords: '勇气 · 耐心 · 内在力', keywordsR: '恐惧 · 软弱 · 失控',
    upright: '真正的力量来自内心。用温柔与耐心驯服内心的猛兽，你比想象中更强大。',
    reversed: '自我怀疑或失控。内心的恐惧正在吞噬你的力量，你需要重新找回自信。',
    advice: '对最难的那部分自己温柔一点，耐心比强硬更有力量。',
    adviceR: '承认害怕并不丢人，先照顾好情绪，再处理事情。',
    reflection: '我对自己，是不是太严厉了一点？'
  },
  {
    id: 9, name: '隐士', en: 'The Hermit', roman: 'IX', element: '土', astro: '处女座',
    keywords: '内省 · 孤独 · 智慧', keywordsR: '孤僻 · 逃避 · 迷失',
    upright: '退一步，寻找内心的灯塔。独处的时光将带来深刻的洞见，答案就在你的灵魂深处。',
    reversed: '过度孤立或逃避。孤独变成了孤僻，你需要重新与世界建立连接。',
    advice: '从热闹里退后半步，一个人待一会儿，把问题想透。',
    adviceR: '独处已经变成了躲藏——今天主动联系一个你信任的人。',
    reflection: '我是在沉淀，还是在躲开人群？'
  },
  {
    id: 10, name: '命运之轮', en: 'Wheel of Fortune', roman: 'X', element: '火', astro: '木星',
    keywords: '转折 · 宿命 · 循环', keywordsR: '厄运 · 抗拒 · 停滞',
    upright: '命运之轮正在转动！好运将至，抓住时机。人生有起有落，此刻正是上升的节点。',
    reversed: '厄运或抗拒改变。与其对抗命运之流，不如顺势而为。转折终会到来。',
    advice: '变化已经在路上，抓住那个正在出现的窗口，别等万事俱备。',
    adviceR: '有些事不由你控制，把力气花在你能改变的那一小块上。',
    reflection: '这次变化里，有什么是我可以选的？'
  },
  {
    id: 11, name: '正义', en: 'Justice', roman: 'XI', element: '风', astro: '天秤座',
    keywords: '公正 · 真相 · 因果', keywordsR: '不公 · 逃避 · 偏见',
    upright: '真相终将大白，公正必会降临。每一个选择都有其结果，相信因果法则的运作。',
    reversed: '不公正或逃避责任。真相被掩盖，或是你拒绝面对自己的过错。',
    advice: '把事实和感受分开写下来，做完决定就承担它的结果。',
    adviceR: '先别急着指责，检查一下自己有没有回避该负的那部分责任。',
    reflection: '如果换成对方的位置，我会怎么判断？'
  },
  {
    id: 12, name: '倒吊人', en: 'The Hanged Man', roman: 'XII', element: '水', astro: '海王星',
    keywords: '牺牲 · 放手 · 新视角', keywordsR: '固执 · 无谓 · 卡住',
    upright: '换个角度看世界。暂时的停滞不是终点，而是一种更高层次的洞察。放手即是获得。',
    reversed: '无谓的牺牲或固执。你卡住了，却不愿改变视角。是时候挣脱自我设限的绳索了。',
    advice: '先暂停用力，换个角度重看这件事，答案可能完全不同。',
    adviceR: '这种等待还有意义吗？如果没有，就别再耗下去了。',
    reflection: '这份等待，是主动的选择，还是不敢放手？'
  },
  {
    id: 13, name: '死神', en: 'Death', roman: 'XIII', element: '水', astro: '天蝎座',
    keywords: '终结 · 重生 · 蜕变', keywordsR: '抗拒 · 停滞 · 恐惧',
    upright: '不必恐惧——这不是肉体的死亡，而是旧我的终结。告别过去，迎接新生，蜕变已在发生。',
    reversed: '抗拒改变或停滞不前。你死死抓住已经死去的东西，请放手，让生命自然流动。',
    advice: '允许一件已经结束的事情结束，给新的东西留出位置。',
    adviceR: '你还在抓住什么不放？试着先松开一小步。',
    reflection: '我害怕失去的，究竟是什么？'
  },
  {
    id: 14, name: '节制', en: 'Temperance', roman: 'XIV', element: '火', astro: '射手座',
    keywords: '平衡 · 调和 · 耐心', keywordsR: '失衡 · 过度 · 极端',
    upright: '中庸之道带来和谐。融合对立的力量，寻找恰到好处的平衡点。一切都在正确的时间发生。',
    reversed: '失衡或过度。某一方面已经失控，你需要重新校准自己的生活节奏。',
    advice: '在两种极端之间找中间值，慢慢调，不用一步到位。',
    adviceR: '看看最近是哪一件事过了头，把它往回调一点点。',
    reflection: '我生活的哪一部分，最近失去了节奏？'
  },
  {
    id: 15, name: '恶魔', en: 'The Devil', roman: 'XV', element: '土', astro: '摩羯座',
    keywords: '欲望 · 束缚 · 阴影', keywordsR: '觉醒 · 挣脱 · 自由',
    upright: '审视你的欲望与执念。那些看似无法挣脱的枷锁，其实钥匙就在你手中。面对阴影，你才能自由。',
    reversed: '挣脱束缚，觉醒的时刻。你终于看清了那些控制你的力量，解脱就在眼前。',
    advice: '看清是什么在牵着你——习惯、关系还是欲望，然后拿回选择权。',
    adviceR: '你比想象中自由。今天就做一件挣脱束缚的小事。',
    reflection: '我离不开的，是它，还是它给我的感觉？'
  },
  {
    id: 16, name: '高塔', en: 'The Tower', roman: 'XVI', element: '火', astro: '火星',
    keywords: '崩塌 · 觉醒 · 突变', keywordsR: '勉强 · 延迟 · 恐惧',
    upright: '旧有的结构正在崩塌。看似灾难，实则是解放。当高塔倾倒，你才能看见真正的天空。',
    reversed: '勉强维持或延迟崩溃。你在极力阻止不可避免的改变，但裂缝已经出现。',
    advice: '别急着修补，先看看这次动荡拆掉了哪堵本就不该存在的墙。',
    adviceR: '问题不会因为不看就消失，早点面对，代价更小。',
    reflection: '如果旧的结构倒了，我最想重建的是什么？'
  },
  {
    id: 17, name: '星星', en: 'The Star', roman: 'XVII', element: '风', astro: '水瓶座',
    keywords: '希望 · 疗愈 · 灵感', keywordsR: '失望 · 怀疑 · 迷失',
    upright: '黑暗中闪耀的星光。疗愈已经开始，希望重燃。相信自己，宇宙正在为你指引方向。',
    reversed: '希望破灭或自我怀疑。你暂时看不到光，但它从未消失。请继续相信。',
    advice: '给自己定一个温柔的长期目标，每天靠近一点。',
    adviceR: '希望只是被遮住了，不是没有。先做一件让自己恢复的小事。',
    reflection: '什么让我相信，明天会好一点？'
  },
  {
    id: 18, name: '月亮', en: 'The Moon', roman: 'XVIII', element: '水', astro: '双鱼座',
    keywords: '幻象 · 恐惧 · 潜意识', keywordsR: '消退 · 明朗 · 真相',
    upright: '在月光下，一切都不似表面所见。直面内心的恐惧与幻象，穿过迷雾，方能抵达真相。',
    reversed: '恐惧消退，迷雾散去。混乱即将结束，真相正从黑暗中浮现。',
    advice: '先别急着下结论，把猜测和事实分开，等迷雾散一些。',
    adviceR: '让你害怕的那件事，真的发生了吗？还是只发生在脑子里？',
    reflection: '我担心的，是事实，还是想象？'
  },
  {
    id: 19, name: '太阳', en: 'The Sun', roman: 'XIX', element: '火', astro: '太阳',
    keywords: '喜悦 · 成功 · 活力', keywordsR: '阴霾 · 过度 · 自负',
    upright: '阳光普照！这是充满喜悦、成功与活力的时刻。一切都清晰明朗，尽情享受这份温暖。',
    reversed: '短暂的阴霾或过分乐观。快乐被遮蔽，但太阳终会出来。保持信心。',
    advice: '大大方方地被看见，也把这份开心分给身边的人。',
    adviceR: '不必强装开心，允许自己偶尔低落，阳光会再回来。',
    reflection: '我有多久没有认真地、单纯地开心过了？'
  },
  {
    id: 20, name: '审判', en: 'Judgement', roman: 'XX', element: '火', astro: '冥王星',
    keywords: '觉醒 · 召唤 · 重生', keywordsR: '逃避 · 懊悔 · 停滞',
    upright: '觉醒的号角已经吹响。回应内心深处的召唤，拥抱全新的使命。这是灵魂重生的时刻。',
    reversed: '逃避召唤或自我审判。你拒绝听到内心的声音，或是沉溺于过去的懊悔之中。',
    advice: '回应那个你一直在心里听到的召唤，给过去一个交代。',
    adviceR: '对自己宽容一点，别把复盘变成反复审判自己。',
    reflection: '如果不再责备自己，我会怎么重新开始？'
  },
  {
    id: 21, name: '世界', en: 'The World', roman: 'XXI', element: '土', astro: '土星',
    keywords: '圆满 · 完成 · 整合', keywordsR: '未竟 · 延迟 · 遗憾',
    upright: '一个完整周期的终结。旅途圆满，收获满满。庆祝你的成就，准备迎接新的冒险。',
    reversed: '未完成或延迟的圆满。你还差最后一步，不要在此刻放弃。',
    advice: '好好庆祝这个阶段的完成，再启程去下一段。',
    adviceR: '就差最后一里路了，回头看看还缺哪一块。',
    reflection: '这段旅程教会了我什么，我又想带着什么出发？'
  }
];
