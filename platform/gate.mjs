import {snapshot} from './snapshot.mjs'
// Browser and CLI use the same result. No access to Drive or TTS is needed.
export const subjects = ['chinese','mathematics','english','physics','chemistry','biology','geography','history','civics']
export const stages = {brief:'备课包', digital:'数字教材', audio:'五轨复听', video:'无配乐归档'}
export const components = {
  graph:'知识图谱', diagnosis:'前置诊断', interactive:'交互演示', explanation:'知识讲解',
  worked:'典型例题', mistakes:'错因反馈', mastery:'通关测试', mobile:'移动端记录',
  tests:'自动化测试', review:'独立审查记录'
}
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const filled = value => typeof value === 'string' && value.trim().length > 0 &&
  !/^(待核|未核|未完成|待补|未知|TODO|TBD|N\/A|[-—])$/i.test(value.trim())
const key = value => filled(value) && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value)
const unique = xs => new Set(xs).size === xs.length
const strings = xs => Array.isArray(xs) && xs.length > 0 && xs.every(filled)
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const time = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/.test(value)
  ? Date.parse(value) : NaN
const independent = (author, other) => key(author) && key(other) && author.toLowerCase() !== other.toLowerCase()
function publicSource(href) {
  try {
    const u = new URL(href)
    return u.protocol === 'https:' && !u.username && !u.password &&
      !/cn-math-taxonomy|drive\.google\.com|[?&](token|signature|x-amz-signature)=/i.test(href)
  } catch { return false }
}

function shape(course) {
  if (!record(course) || course.schema !== 1 || !['course','example'].includes(course.mode) ||
      !(course.mode === 'course' ? subjects.includes(course.subject) : course.subject === 'demo') ||
      !key(course.version) || typeof course.terminal !== 'boolean') throw Error('需要 v1 学科清单、版本和结课标记')
  for (const field of ['sources','lessons']) {
    const rows = course[field]
    if (!Array.isArray(rows) || !rows.every(r => record(r) && key(r.id)) ||
        !unique(rows.map(r => r.id))) throw Error(field+' 必须是有唯一编号的对象列表')
  }
  if (!course.lessons.length) throw Error('清单中没有课程')
}

function plan(course, lesson, next, earlier, sources) {
  const notes = []
  const {title,grade,term,chapter,prerequisites,points,preview} = lesson
  if (!filled(title) || ![7,8,9].includes(grade) || !['上','下','全'].includes(term) || !filled(chapter))
    notes.push('缺标题或年级、册次、章节')
  if (!Array.isArray(prerequisites) || !unique(prerequisites) || !prerequisites.every(id => earlier.has(id)))
    notes.push('先修课须在本课之前且不重复')
  if (!Array.isArray(points) || !points.length || !points.every(p => record(p) && key(p.id) && filled(p.name)) ||
      !unique(points.map(p => p.id))) notes.push('缺知识点编号与名称或编号重复')
  for (const [kind,name] of [['standard','课标'],['book','教材']]) {
    const ref = lesson[kind], source = sources.get(ref?.id)
    if (source?.kind !== kind || !filled(source.edition) || !filled(ref?.locator) ||
        !publicSource(source.url) || source.verified !== true || !filled(source.evidence))
      notes.push(name+'版本、出处、定位或核验证据不足')
  }
  if (next ? preview?.id !== next.id || !filled(preview?.question)
           : !course.terminal || preview !== null) notes.push('预告须指向紧邻下一课，末课须声明结课')
  return notes
}

function brief(lesson) {
  const {opening,focus,boundary,materials,exercise} = lesson
  const notes = []
  if (!filled(opening) || !/[？?]$/.test(opening.trim())) notes.push('缺开场核心疑问')
  if (!strings(focus) || !filled(boundary) || !filled(materials)) notes.push('缺要点、易错边界或素材要求')
  if (exercise?.original !== true || ![exercise.question,exercise.answer,exercise.reason].every(filled))
    notes.push('缺原创新题、答案或依据')
  return notes
}

function digital(d) {
  const notes = []
  for (const [k,label] of Object.entries(components)) if (!filled(d?.[k])) notes.push(label)
  if (!strings(d?.levels) || d.levels.length !== 5 || !unique(d.levels)) notes.push('五级变式须逐级给出证据')
  if (!independent(d?.author,d?.reviewer) || d?.passed !== true) notes.push('待独立审查通过')
  return notes
}

function audio(lesson,version,previous,seen) {
  const {script:s, audio:a, drive:d, review:r} = lesson
  const notes = []
  if (!s || s.provider !== 'Gemini' || s.skill !== '@oral-script-anti-hedge' ||
      !digest(s.sha256) || s.version !== version || !key(s.operator)) notes.push('缺同版本 Gemini 稿、技能或经办人')
  if (!a || a.provider !== 'Gemini TTS' || !digest(a.sha256) || !key(a.operator) ||
      a.scriptSha256 !== s?.sha256 || a.noBgm !== true) notes.push('缺对应 Gemini TTS 纯人声')
  if (!key(d?.receipt) || d.audioSha256 !== a?.sha256 || d.scriptSha256 !== s?.sha256)
    notes.push('缺 Google Drive 稿音交付凭据')
  if (!r || !independent(a?.operator,r.reviewer) || !independent(s?.operator,r.reviewer) ||
      r.audioSha256 !== a?.sha256 || !filled(r.record) || r.passed !== true ||
      !['polyphones','slips','phrasing','alignment'].every(k => r[k] === true))
    notes.push('待独立复听多音字、口误、断句和稿音一致性')
  const dates = [previous,time(s?.at),time(a?.at),time(d?.at),time(r?.at)]
  if (dates.slice(1).some((date,i) => !(date >= dates[i]))) notes.push('须按前批通过、成稿、配音、交付、复听顺序留时标')
  for (const hash of [s?.sha256,a?.sha256]) {
    if (!digest(hash)) continue
    if (seen.has(hash)) notes.push('稿音摘要重复，排查错绑')
    seen.add(hash)
  }
  return notes
}

function video(subject, lesson, release, seen) {
  const v = lesson.video
  if (!v) return ['待归档无配乐成片']
  const notes = []
  const dir = subject+'/episodes/'+lesson.id+'/'
  if (!filled(v.path) || !v.path.startsWith(dir) || !/^[\w.-]+\.mp4$/i.test(v.path.slice(dir.length)) ||
      !key(v.version) || !v.path.slice(dir.length).includes(v.version) ||
      v.oldPreserved !== true || !digest(v.sha256) || seen.has(v.sha256))
    notes.push('缺独立版本路径、成片摘要或旧版保留记录')
  seen.add(v.sha256)
  if (!(time(v.at) >= release) || v.audioSha256 !== lesson.audio?.sha256 ||
      v.noBgm !== true || ![v.timecodes,v.subtitles,v.decode,v.visualReview].every(filled))
    notes.push('核对整批放行时间、音轨、无配乐、时间码、字幕、解码与画面')
  return notes
}

export function audit(course) {
  shape(course)
  const sources = new Map(course.sources.map(s => [s.id,s]))
  const seen = new Set(), earlier = new Set(), batches = []
  let previous = 0
  for (let i=0; i<course.lessons.length; i+=5) {
    const items = course.lessons.slice(i,i+5)
    const errors = []
    if (course.mode === 'example') errors.push('教学示例禁止送制')
    if (items.length !== 5) errors.push('本批不足五课，不生成制作包')
    if (!Number.isFinite(previous)) errors.push('前批复听未通过，暂停后续送制')
    const rows = items.map((l,j) => {
      const common = plan(course,l,course.lessons[i+j+1],earlier,sources)
      const manifest=snapshot[course.subject]
      const pinned=manifest?.items?.[String(l.id).toUpperCase()]
      const review=[],production=[]
      if(course.snapshotSha!=null&&(!pinned||course.snapshotSha!==manifest?.sha))
        common.push('未找到匹配的集成提交和课号')
      if(Array.isArray(pinned)){
        const [edition,hold,local,exam]=pinned
        if(edition)common.push(edition)
        if(hold)production.push(hold)
        if(!local)review.push('该快照缺逐课五级题组')
        if(!exam)review.push('该快照缺对应章测')
      }
      earlier.add(l.id)
      return {id:l.id, brief:[...common,...production,...brief(l)],digital:[...common,...review,...digital(l.digital)],
              audio:audio(l,course.version,previous,seen)}
    })
    const lastDelivery = Math.max(...items.map(l => time(l.drive?.at)))
    rows.forEach((row,j) => {
      if (items[j].review && !(time(items[j].review.at) >= lastDelivery))
        row.audio.push('须先交齐五课，再独立复听')
    })
    const ready = {
      brief: !errors.length && rows.every(r => !r.brief.length),
      digital: course.mode === 'course' && rows.every(r => !r.digital.length)
    }
    ready.audio = ready.brief && rows.every(r => !r.audio.length)
    previous = ready.audio ? Math.max(...items.map(l => time(l.review.at))) : Infinity
    rows.forEach((row,j) => {
      row.video = video(course.subject,items[j],previous,seen)
      if (items[j].video && !ready.audio) row.video.unshift('整批复听通过前不可制作视频')
    })
    ready.video = ready.audio && rows.every(r => !r.video.length)
    batches.push({number:batches.length+1,errors,rows,ready})
  }
  return batches
}

// Positive allowlist keeps operator names, Drive receipts and media records out of writing briefs.
export function packet(course, number) {
  const batch = audit(course)[number-1]
  if (!batch?.ready.brief) throw Error('本批资料或前批验收未就绪')
  const lines = [course.subject+' / '+course.version+' / 第 '+number+' 批',
    '仅请 Gemini 使用 @oral-script-anti-hedge 起草五课。逐课以疑问开场，按证据讲解，末尾预告真实下一课。',
    '先核已有版本，避免重制。定稿后只用 Gemini TTS 无配乐配音。五课稿音交 Google Drive 后，待独立复听通过。']
  for (let i=(number-1)*5;i<number*5;i++) {
    const l = course.lessons[i]
    lines.push('',l.id+' · '+l.title, l.grade+'年级'+l.term+' · '+l.chapter)
    for (const ref of [l.standard,l.book]) {
      const s = course.sources.find(r => r.id === ref.id)
      lines.push(s.edition+' · '+ref.locator+' · '+s.url)
    }
    lines.push('先修　'+(l.prerequisites.join('、')||'无'), '知识点　'+l.points.map(p=>p.name).join('、'),
      '核心疑问　'+l.opening,'要点　'+l.focus.join(' / '),'易错边界　'+l.boundary,'素材　'+l.materials,
      '原创新题　'+l.exercise.question,'答案　'+l.exercise.answer,'依据　'+l.exercise.reason,
      l.preview ? '下课　'+course.lessons[i+1].title+' · '+l.preview.question : '全课结束，不预告新课')
  }
  return lines.join('\n')
}
