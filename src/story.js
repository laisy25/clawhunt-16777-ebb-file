/* 退潮档案 / The Ebb File — 原创叙事文本与分支数据。 */
(function () {
  'use strict';

  window.STORY = {
    meta: {
      title: '退潮档案',
      latin: 'THE EBB FILE',
      caseNo: '雾岬港 · 潮汐-17',
      tagline: '有些档案不是被封存，是被海水反复抄写。',
      start: 'arrival',
      endingTotal: 5,
      evidenceTotal: 6
    },

    evidence: {
      stub: {
        name: '潮汐-17 存根（半张）',
        kind: '纸质存根',
        numeral: '01',
        detail:
          '只有右半张，撕口整齐。编号「潮汐-17」的铅字已经磨淡，背面写着 1998.9.16。纸边的折痕和 17 号柜封条残胶可以对上。',
        finding: '这只箱子确实存在过，而且入库时间早于白鹭号沉没。'
      },
      log: {
        name: '1998 年入库登记簿',
        kind: '登记副本',
        numeral: '02',
        detail:
          '9 月 16 日 23:20，潮汐-17 入库，登记人沈若岚，备注「未核验，待查」。9 月 18 日，周既明取走。系统历史记录却写：9 月 17 日，已销毁。',
        finding: '销毁日期比取走日期早了一天。记录至少有一处是后来补写的。'
      },
      manifest: {
        name: '白鹭号载客名单',
        kind: '纸质名单',
        numeral: '03',
        detail:
          '核定 32 人，实载 41 人。页边补录 9 个名字，墨迹和正文不同，旁边只有一个签名：周。名单抬头日期是 1998-09-17。',
        finding: '这不是「登记漏了」，是有人把九个人塞进了核载人数之外。'
      },
      tape: {
        name: '磁带《知微》',
        kind: '录音带',
        numeral: '04',
        detail:
          '标签上只有「知微」两个字。把磁带放进机器，先是很长的海浪声，然后是周既明的声音：他承认补录了九个名字，也承认「箱子明晚来拿」。',
        finding: '名单不是孤证。磁带把「谁签的字」和「为什么改记录」连在了一起。',
        lockedText: '标签上写着「知微」。磁带还没有播放——在知道里面是什么之前，它只是一盘旧磁带。'
      },
      photo: {
        name: '码头合影',
        kind: '照片',
        numeral: '05',
        detail:
          '沈若岚、周既明和一个七八岁的女孩，站在白鹭号旁。背面有一行铅笔字：「如果我不在了，别让知微打开箱子。」',
        finding: '沈若岚不是唯一知道箱子的人。她把「不要让谁打开」写在了照片背面。'
      },
      key: {
        name: '铜钥匙「24」',
        kind: '实物',
        numeral: '06',
        detail:
          '钥匙很小，柄上刻着「24」。旧码头已经拆了，但二十四号储物柜还在档案室的地图室里。它可能装过另一份名单的原件。',
        finding: '箱内的名单也许只是副本。原件还有机会被找到。'
      }
    },

    nodes: {
      arrival: {
        act: '第一幕',
        kicker: '23:10 · 雾岬港旧档室',
        title: '半张存根',
        text: [
          '盐雾从窗缝里钻进来。旧风扇转一下，停一下，像在清点屋里的东西。',
          '你是临时派来的夜班代管。明天——准确地说，五个小时后——这间旧档室会被整体清空，柜号、封条和那些没人再翻的纸，都会一起装车。',
          '门铃响了一声。',
          '她站在门外，肩上落着雨，手里捏着半张泛黄的存根。边缘撕得很整齐。',
          '“我来取一只箱子。”她说，“潮汐-17 号。”',
          '你低头看登记台。今天的移交清单上，17 号柜后面只有两个字：空箱。'
        ],
        choices: [
          { id: 'verify', label: '接过存根，核对编号与登记簿', to: 'verify_stub' },
          { id: 'ask_name', label: '先问她的名字', to: 'ask_name' },
          { id: 'refuse', label: '按清单处理：请她离开', to: 'refuse' }
        ]
      },

      verify_stub: {
        act: '第一幕',
        kicker: '23:16 · 登记台',
        title: '两个日期',
        text: [
          '存根只有一半。编号、纸边和撕口都对得上 17 号柜的封条残胶。你把它翻过来，背面是一个日期：1998.9.16。',
          '你抽出 1998 年的入库登记簿。那一页被潮气泡得发皱，字迹却还清楚。',
          '9 月 16 日，23:20：潮汐-17 入库，登记人沈若岚。备注：未核验，待查。',
          '9 月 18 日：周既明取走。',
          '可系统里的历史记录写着：9 月 17 日，潮汐-17 已销毁。',
          '9 月 17 日，白鹭号沉没。你在本地新闻里见过这个日期。',
          '如果箱子在 9 月 17 日就被销毁了，为什么 9 月 18 日还有人把它取走？'
        ],
        onEnter: {
          addEvidence: ['stub', 'log'],
          flags: { stubVerified: true }
        },
        choices: [
          { id: 'back', label: '把存根和登记簿收回证物袋，回到登记台', to: 'desk' },
          { id: 'ask_name', label: '先问她：沈若岚是谁', to: 'ask_name' }
        ]
      },

      desk: {
        act: '第一幕',
        kicker: '23:24 · 登记台',
        title: '登记台后面',
        text: [
          '登记台后面，17 号柜贴着新封条。她站在门边，没有催你。雨顺着伞尖往下滴，在地上积了一小摊。',
          '你已经知道，系统的「销毁」记录和登记簿对不上。'
        ],
        choices: [
          {
            id: 'verify',
            label: '核对存根与入库登记',
            to: 'verify_stub',
            showIfNotFlag: 'stubVerified'
          },
          {
            id: 'open_box',
            label: '撕开封条，打开 17 号箱',
            to: 'open_box',
            showIfFlag: 'stubVerified'
          },
          {
            id: 'ask_name',
            label: '问她为什么现在才来',
            to: 'ask_name',
            showIfNotFlag: 'knowsClaim'
          },
          {
            id: 'ask_zhou',
            label: '问周既明是谁',
            to: 'ask_zhou',
            showIfNotFlag: 'knowsZhou'
          },
          { id: 'refuse', label: '请她离开', to: 'refuse' }
        ]
      },

      ask_name: {
        act: '第一幕',
        kicker: '23:20 · 门边',
        title: '沈知微',
        text: [
          '“沈知微。”她顿了顿，补了一句，“沈若岚的女儿。”',
          '她说母亲在 1998 年那班白鹭号上做检票员。船沉后，13 个人没有回来，港务局把责任压在母亲一个人身上。母亲第二年离开雾岬港，再也没有回来。',
          '“她临走前让我有机会就取回那只箱子。她没说里面是什么。”',
          '你注意到，她说「母亲第二年离开」时，眼睛看向登记簿上的 9 月 18 日。'
        ],
        onEnter: { flags: { knowsClaim: true } },
        choices: [{ id: 'back', label: '回到登记台', to: 'desk' }]
      },

      ask_zhou: {
        act: '第一幕',
        kicker: '23:22 · 门边',
        title: '周既明',
        text: [
          '“周既明。以前是港务局的调度员。”她说，“白鹭号出事那年，他负责排班。后来他升了职，退休后还住在港区。”',
          '“每年九月，他都会来问 17 号柜。”她把手收回袖子里，“今年，他让我不要来。”'
        ],
        onEnter: { flags: { knowsZhou: true } },
        choices: [{ id: 'back', label: '回到登记台', to: 'desk' }]
      },

      refuse: {
        act: '第一幕',
        kicker: '23:25 · 门口',
        title: '按清单办事',
        text: [
          '“我按清单办事。”你把存根推回去，“这里没有 17 号箱。”',
          '她没有接。雨从门缝里吹进来，存根在桌面上轻轻动了一下。'
        ],
        choices: [
          {
            id: 'reconsider',
            label: '叫住她，重新核对存根',
            to: 'verify_stub',
            showIfNotFlag: 'stubVerified'
          },
          {
            id: 'reopen',
            label: '把她叫回来，打开箱子',
            to: 'desk',
            showIfFlag: 'stubVerified'
          },
          { id: 'refuse_hard', label: '坚持：这里没有她要的东西', to: 'ending_refuse' }
        ]
      },

      open_box: {
        act: '第二幕',
        kicker: '23:31 · 17 号柜',
        title: '空箱不空',
        text: [
          '封条比想象中松。你撕开它，里面的铁皮箱比编号看起来要重。',
          '箱子没有锁。锁扣一掀就开了。',
          '最上面是一张名单。纸边发脆，蓝黑墨水已经洇开。',
          '“白鹭号 1998-09-17 载客名单”：名单一共 41 人，页脚印着「核定 32 人」。',
          '名单末尾，是九个后补的名字，挤在页边。旁边有一个签名：周。',
          '名单下面，是一盘磁带、一张合影、一把小铜钥匙。磁带的标签上写着两个字：知微。',
          '电话在登记台角落里响了起来。窗外，后门的灯亮了一下，又灭了。'
        ],
        onEnter: {
          addEvidence: ['manifest', 'tape', 'photo', 'key'],
          flags: { opened: true, readManifest: true }
        },
        choices: [
          { id: 'continue', label: '把箱子转向灯下，看看还有什么', to: 'after_open' }
        ]
      },

      after_open: {
        act: '第二幕',
        kicker: '23:34 · 17 号箱前',
        title: '三样东西',
        text: [
          '沈知微没有动。她在看你手里的名单。',
          '电话还在响。后门外有人轻轻敲了一下，像怕惊动屋里的什么。',
          '箱底还有几件东西。你把它们一件件摆在灯下。'
        ],
        choices: [
          {
            id: 'play_tape',
            label: '播放磁带',
            to: 'tape',
            showIfNotFlag: 'heardTape'
          },
          {
            id: 'inspect_photo',
            label: '看合影和铜钥匙',
            to: 'photo_key',
            showIfNotFlag: 'seenPhoto'
          },
          {
            id: 'answer_phone',
            label: '接起电话',
            to: 'phone_call',
            showIfNotFlag: 'phoneDone'
          },
          {
            id: 'visit_journalist',
            label: '去后门看看',
            to: 'journalist',
            showIfNotFlag: 'journalistDone'
          },
          { id: 'decide', label: '合上箱子，做决定', to: 'decision' }
        ]
      },

      tape: {
        act: '第二幕',
        kicker: '23:38 · 录音机前',
        title: '海浪声',
        text: [
          '磁带转起来。先是一段很长很长的海浪声，像有人把录音机放在窗边，录下了整个夜晚。',
          '然后，一个男人的声音响起来，带着老式磁带特有的沙沙声。',
          '“若岚，那九个人是港务上的临时工，名单我补的，字我签的。”',
          '“你明天照常售票。谁问，就说姓名是你登记漏了。”',
          '停顿。',
          '“箱子明晚我来拿。你什么都不知道。”',
          '磁带转到头，「咔」地一声停住。窗外正好闪过一道远处航标的灯。',
          '你分不清那个声音是从磁带里来的，还是从你身后的黑暗里来的。'
        ],
        onEnter: {
          addEvidence: ['tape'],
          flags: { heardTape: true }
        },
        choices: [
          { id: 'back', label: '把磁带收好，回到箱前', to: 'after_open' }
        ]
      },

      photo_key: {
        act: '第二幕',
        kicker: '23:40 · 灯下',
        title: '照片背面',
        text: [
          '照片是在码头拍的。沈若岚站在左边，穿一件洗得发白的工作服；周既明站在右边，手里拿着一顶制服帽。两个人中间，是一个七八岁的女孩，手里举着一只纸折的船。',
          '照片背面有一行铅笔字：“如果我不在了，别让知微打开箱子。”',
          '铜钥匙很小，柄上刻着「24」。你想起旧码头已经拆了，但二十四号储物柜还留在档案室的地图室里。'
        ],
        onEnter: { flags: { seenPhoto: true } },
        choices: [
          { id: 'back', label: '把照片和钥匙放回箱中', to: 'after_open' }
        ]
      },

      phone_call: {
        act: '第二幕',
        kicker: '23:42 · 登记台',
        title: '来电',
        text: [
          '你拿起听筒。对面没有寒暄。',
          '“我是周既明。”老人的声音很慢，“17 号箱，今晚会有人来取。你只要把门打开，剩下的事不用你管。”',
          '背景里有潮水声，还有一辆车没有熄火。',
          '“那箱子里的东西，对沈家是伤口，对你是麻烦。”',
          '你看向沈知微。她站在原处，没有回避你的目光。'
        ],
        choices: [
          {
            id: 'confront_tape',
            label: '把磁带里的声音念给他听',
            to: 'phone_confront',
            showIfFlag: 'heardTape'
          },
          {
            id: 'confront_dates',
            label: '质问他：销毁记录写 9 月 17 日，登记簿却写 9 月 18 日取走',
            to: 'phone_confront',
            showIfFlag: 'stubVerified'
          },
          {
            id: 'ask_moral',
            label: '问沈若岚当年到底做了什么',
            to: 'phone_ask'
          },
          {
            id: 'hangup',
            label: '先把电话挂断',
            to: 'after_open',
            setFlags: { phoneDone: true }
          }
        ]
      },

      phone_ask: {
        act: '第二幕',
        kicker: '23:44 · 登记台',
        title: '没拦住',
        text: [
          '对面沉默了几秒。',
          '“她没做错什么。”周既明说，“她只是没拦住我。”',
          '车子发动机的声音近了。',
          '“年轻人，记录不是真相，是留下来的那部分。你手里那点纸，改不了海。”'
        ],
        onEnter: { flags: { phoneDone: true } },
        choices: [{ id: 'back', label: '挂断，回到箱前', to: 'after_open' }]
      },

      phone_confront: {
        act: '第二幕',
        kicker: '23:45 · 登记台',
        title: '呼吸声',
        text: [
          '你把磁带的标签念给他听，又报出 9 月 16 日和 9 月 18 日两个日期。',
          '听筒里只剩下呼吸声。',
          '“沈若岚把箱子放进去的时候，就已经想好要看谁倒霉了。”他说，“你以为她在等一个公道？她在等一个能替她把话说出口的人。”',
          '“箱子你留不住。留给记者，她会拿去卖；留给沈家，她们只会拿走对自己有用的那一页。”',
          '“你选一个吧。”'
        ],
        onEnter: { flags: { phoneDone: true, zhouWarned: true } },
        choices: [{ id: 'back', label: '挂断，回到箱前', to: 'after_open' }]
      },

      journalist: {
        act: '第二幕',
        kicker: '23:47 · 后门',
        title: '口述史',
        text: [
          '后门的铁门虚掩着。一个年轻女人站在雨棚下，背包外面套着透明雨衣，手里攥着一支录音笔。',
          '“许澄，做港口口述史的。”她先出示了一张记者证，“我找了白鹭号十年。不是为新闻，是为我外婆——她那天本来要上船。”',
          '她看见你身后的沈知微，停了一下。',
          '“她手里是 17 号箱的存根？”'
        ],
        choices: [
          {
            id: 'play_for_her',
            label: '让她听磁带',
            to: 'journalist_tape',
            needFlag: 'heardTape',
            needHint: '需要先听完磁带'
          },
          {
            id: 'contact',
            label: '只记下她的联系方式',
            to: 'journalist_contact'
          },
          {
            id: 'dismiss',
            label: '让她离开',
            to: 'after_open',
            setFlags: { journalistDone: true, journalistRefused: true }
          }
        ]
      },

      journalist_tape: {
        act: '第二幕',
        kicker: '23:50 · 后门',
        title: '底噪',
        text: [
          '许澄把耳机戴上，只听了十几秒就摘下一边。',
          '“这盘带子的底噪和港务局 1998 年的会议录音一样。”她说，“我手里有一份当年的调度记录副本，能对上这段话的时间。”',
          '她把录音笔递给你：“你可以不把原件给我。但至少让我把复制件带走。它需要离开这间屋子，否则明天早上，它会跟旧柜子一起消失。”'
        ],
        onEnter: { flags: { journalistInformed: true, journalistDone: true } },
        choices: [{ id: 'back', label: '回到箱前', to: 'after_open' }]
      },

      journalist_contact: {
        act: '第二幕',
        kicker: '23:49 · 后门',
        title: '一个号码',
        text: [
          '她写下一个号码，压在门框边的玻璃罐下。',
          '“如果你改变主意，打这个电话。天亮前我都在港口。”'
        ],
        onEnter: { flags: { journalistContact: true, journalistDone: true } },
        choices: [{ id: 'back', label: '回到箱前', to: 'after_open' }]
      },

      decision: {
        act: '第三幕',
        kicker: '04:32 · 退潮之前',
        title: '五分钟后',
        text: [
          '凌晨四点半。移交车还有三十分钟到。',
          '雨停了。海面在窗外退下去，露出一条脏兮兮的堤岸。',
          '沈知微站着。许澄在后门外等。周既明派来的人还没到，但车灯已经照进了巷口。',
          '你可以把箱子交给其中一个人，也可以让它留在柜子里。',
          '但你只能选一次。'
        ],
        choices: [
          {
            id: 'home',
            label: '把原件交给沈知微，让她带走',
            to: 'ending_home',
            needFlag: 'opened',
            needHint: '需要先打开箱子'
          },
          {
            id: 'truth',
            label: '把复制件交给许澄，原件留在档案室，写进移交清单',
            to: 'ending_truth',
            needFlags: ['heardTape', 'journalistInformed'],
            needHint: '还需要：听完磁带、让许澄确认磁带内容'
          },
          {
            id: 'seal',
            label: '按制度封存，只提交一份异常报告',
            to: 'ending_seal'
          },
          {
            id: 'silence',
            label: '把箱子交给周既明派来的人',
            to: 'ending_silence'
          }
        ]
      },

      ending_truth: {
        ending: {
          code: 'A',
          title: '潮水会记得',
          kicker: '结局 A · 凌晨五点',
          note: '证物链完整，记录被留了下来。'
        },
        text: [
          '你没有把原件交出去。你从旧复印机里抽出温热的纸，把名单、存根、登记簿的对应页复印了三份。',
          '许澄把复制件放进防水袋。沈知微看着你，没有问为什么。',
          '你写了一份《潮汐-17 号箱异常移交记录》：9 月 16 日入库，9 月 17 日记录销毁，9 月 18 日被周既明取走。你签上名字，把原件重新封好，但没有把它放回待移交的推车。',
          '五点钟，移交车开走。十七号柜没有上车。',
          '一个月后，许澄的报道刊出。周既明否认录音的真实性，但港务局退休职工的联名信送到了市档案馆。',
          '沈若岚的名字被恢复了。恢复说明上写着：“其及时上报行为未获当时记录支持，现予以更正。”',
          '你失去了那份临时工作。沈知微说，那是你欠她的；许澄说，那是你给自己留的。',
          '只有那只箱子知道，你其实什么都没欠。你只是没有让它变成一只空箱。'
        ],
        choices: [{ id: 'restart', label: '重新值班', restart: true }]
      },

      ending_home: {
        ending: {
          code: 'B',
          title: '归航',
          kicker: '结局 B · 凌晨五点',
          note: '箱子回到了沈家，原件离开了记录。'
        },
        text: [
          '沈知微没有打开箱子。她抱着它，像抱着一只很轻、又很怕惊动的东西。',
          '“我不会拿它去卖。”她说，“我只要我母亲名字前面，不再有‘责任’两个字。”',
          '你帮她把雨衣的帽子拉上。她走进巷子时，路灯亮了一下。箱子在她怀里，四角硬硬地抵着雨衣。',
          '三个月后，雾岬港的地方报纸登了一篇小文章：《白鹭号：一份迟到的名单》。没有掀起什么风浪。',
          '第二年，沈知微寄来一张照片。照片里，沈若岚的名字被重新刻在一面纪念墙上；旁边的说明写着：“检票员，曾试图阻止超载。”',
          '箱子的原件，你再也没有见过。'
        ],
        choices: [{ id: 'restart', label: '重新值班', restart: true }]
      },

      ending_seal: {
        ending: {
          code: 'C',
          title: '封存',
          kicker: '结局 C · 凌晨五点',
          note: '箱子还在，问题被推迟了。'
        },
        text: [
          '你把箱盖合上，把封条重新贴平。章盖下去的时候，声音很轻。',
          '异常报告写了两页。三天后，它被夹进一摞更厚的卷宗里，封面贴着一张蓝色标签：待核。',
          '沈知微在门口站了很久。她问：“它什么时候会有结果？”',
          '你说：“等通知。”',
          '移交车来的时候，雨已经停了。17 号箱被抬上车，像一个不会再被打开的词。',
          '三年后，你在一份数字化清单里又看见它。状态栏还是那两个字：待核。',
          '箱子还在。真相没有出来。'
        ],
        choices: [{ id: 'restart', label: '重新值班', restart: true }]
      },

      ending_silence: {
        ending: {
          code: 'D',
          title: '静默',
          kicker: '结局 D · 凌晨五点',
          note: '记录从柜子里消失，你留了下来。'
        },
        text: [
          '来人没有上楼。你把箱子交到楼下，他放下一张收据，转身上车。',
          '收据上印着“代收：港务资产”，没有签名。你把它夹进移交清单，像夹进一片空白。',
          '第二天，你接到电话。对方说，旧档室的临时编制空出一个位置，问你要不要。',
          '你说好。',
          '沈知微来过两次。第一次她站在雨里，第二次她站在太阳底下。你都说，17 号柜是空的。',
          '她最后一次来，带走了那张 1998 年的存根。她没有再问。',
          '又过了几年，你在新办公室的玻璃柜里看见一只铁皮箱。标签上写着“潮汐-17”，锁扣上落了一层灰。',
          '它看起来确实是一只空箱。'
        ],
        choices: [{ id: 'restart', label: '重新值班', restart: true }]
      },

      ending_refuse: {
        ending: {
          code: 'E',
          title: '空箱',
          kicker: '结局 E · 凌晨五点',
          note: '你没有接过那张存根。'
        },
        text: [
          '你没有接那张存根。',
          '沈知微在门外站了一会儿。雨越下越大，她的伞被风吹得翻过去，又翻回来。',
          '你低头继续整理移交清单。17 号柜，空箱。你在备注栏里写了一个“无”。',
          '凌晨五点，车来了。旧档室的灯一盏一盏灭掉。',
          '三个月后，一个叫许澄的年轻女人找到你，问你有没有见过一张 1998 年的存根。',
          '你说，没有印象。',
          '她走后，你在抽屉底层摸到一张被雨打湿的纸。上面有半行铅字：潮汐-17。',
          '你不知道它什么时候在那里。'
        ],
        choices: [{ id: 'restart', label: '重新值班', restart: true }]
      }
    }
  };
})();
