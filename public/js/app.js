// 全局变量
const toast = document.querySelector('.toast')
let themes = []
let currentTheme = 'all'
let currentHtml = ''
let currentStyle = 'default'

// DOM元素
const elements = {
  ruleStyle: document.getElementById('rule-style'),
  input: document.getElementById('input'),
  preview: document.getElementById('preview'),
  ruleTitle: document.getElementById('rule-title'),
  ruleTheme: document.getElementById('rule-theme'),
  themeList: document.getElementById('theme-list'),
  themeFilter: document.getElementById('theme-filter'),
  themeSections: document.getElementById('theme-sections'),
  ruleSearch: document.getElementById('rule-search'),
  convertBtn: document.getElementById('convert-btn'),
  saveBtn: document.getElementById('save-btn'),
  copyTextBtn: document.getElementById('copy-text-btn'),
  copyHtmlBtn: document.getElementById('copy-html-btn'),
  searchBtn: document.getElementById('search-btn'),
  tabs: document.querySelectorAll('.tab'),
  panels: document.querySelectorAll('.main-panel > .panel'),
}

// 初始化
window.addEventListener('DOMContentLoaded', () => {
  loadThemes()

  // 事件监听
  elements.ruleStyle.addEventListener('change', function () {
    currentStyle = this.value
    if (currentHtml) {
      applyStyle(currentHtml)
    }
  })

  elements.tabs.forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab))
  })

  elements.input.addEventListener('paste', () => {
    setTimeout(convertContent, 100)
  })

  elements.ruleSearch.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') searchRules()
  })

  elements?.convertBtn?.addEventListener('click', convertContent)
  elements?.saveBtn?.addEventListener('click', saveRule)
  elements?.copyTextBtn?.addEventListener('click', copyContent)
  elements?.copyHtmlBtn?.addEventListener('click', copyHtml)
  elements?.searchBtn?.addEventListener('click', searchRules)
})

// 标签页切换
function switchTab(tabName) {
  try {
    elements.tabs.forEach((t) => t.classList.remove('active'))
    elements.panels.forEach((p) => p.classList.remove('active'))
    console.log(tabName)
    document.querySelector(`.tab[data-tab="${tabName}"]`).classList.add('active')
    document.querySelector(`.main-panel > .panel#${tabName}-panel`).classList.add('active')
    console.log(document.getElementById(`${tabName}-panel`))
    if (tabName === 'library') loadRulesByTheme()
    if (tabName === 'activity') loadActivities()
  } catch (error) {
    console.log(error)
  }
}

// 主题相关功能
async function loadThemes() {
  try {
    const response = await fetch('/api/themes')
    themes = await response.json()
    updateThemeList()
    renderThemeFilters()
  } catch (error) {
    showToast('加载主题失败：' + error.message)
  }
}

function updateThemeList() {
  elements.themeList.innerHTML = ''
  themes.forEach((theme) => {
    const option = document.createElement('option')
    option.value = theme
    elements.themeList.appendChild(option)
  })
}

function renderThemeFilters() {
  elements.themeFilter.innerHTML = ''

  const allTag = document.createElement('div')
  allTag.className = 'theme-tag active'
  allTag.dataset.theme = 'all'
  allTag.textContent = '全部'
  allTag.addEventListener('click', () => filterRulesByTheme('all'))
  elements.themeFilter.appendChild(allTag)

  themes.forEach((theme) => {
    const themeTag = document.createElement('div')
    themeTag.className = 'theme-tag'
    themeTag.dataset.theme = theme
    themeTag.textContent = theme
    themeTag.addEventListener('click', () => filterRulesByTheme(theme))
    elements.themeFilter.appendChild(themeTag)
  })
}

// 规则过滤
function filterRulesByTheme(theme) {
  currentTheme = theme

  document.querySelectorAll('.theme-tag').forEach((tag) => {
    tag.classList.remove('active')
    if (tag.dataset.theme === theme) tag.classList.add('active')
  })

  loadRulesByTheme()
}

// 活动数据加载
async function loadActivities() {
  try {
    const response = await fetch('/api/activities')
    const activities = await response.json()
    initActivityFilters(activities) // 新增初始化筛选
    renderActivities(activities)
  } catch (error) {
    showToast('加载活动数据失败：' + error.message)
  }
}

// 活动渲染
function renderActivities(activities) {
  const container = document.getElementById('activity-sections')
  container.innerHTML = ''

  // 1. 按主题分组
  const themeGroups = activities.reduce((acc, activity) => {
    const theme = activity.theme || '未分类'
    if (!acc[theme]) acc[theme] = []
    acc[theme].push(activity)
    return acc
  }, {})

  // 2. 渲染每个主题分组
  Object.entries(themeGroups).forEach(([theme, items], index) => {
    const themeSection = document.createElement('div')
    themeSection.className = 'theme-section'
    themeSection.dataset.theme = theme

    // 3. 在每个主题下按secondType二次分组
    const typeGroups = items[0].activities.reduce((acc, activity) => {
      const type = activity.secondType || '其他类型'
      if (!acc[type]) acc[type] = []
      acc[type].push(activity)
      return acc
    }, {})
    console.log(theme, items, typeGroups)
    // 构建HTML结构
    themeSection.innerHTML = `
            <h3>${theme}
            <span>${activities[index].startTime} - ${activities[index].endTime}</span>
            </h3>
            ${Object.entries(typeGroups)
              .map(
                ([type, subItems]) => `
                <div class="subgroup">
                    <div class="subgroup-header">
                        <span class="subgroup-title">${type}</span>
                        <span class="subgroup-count">${subItems.length}项</span>
                    </div>
                    <div class="activity-list">
                        ${subItems
                          .map(
                            (activity) => `
                            <div class="activity-card">
                                <div class="activity-meta">
                                    <span>类型：${activity.activityType}</span>
                                </div>
                                <h4>${activity.name}</h4>
                                <div class="rule-preview">${activity.rule[0].html}</div>
                            </div>
                        `
                          )
                          .join('')}
                    </div>
                </div>
            `
              )
              .join('')}
        `

    container.appendChild(themeSection)
  })
}
// 添加主题过滤功能（与规则库相同逻辑）
function initActivityFilters(activities) {
  const filterContainer = document.getElementById('activity-theme-filter')

  // 获取所有主题
  const themes = [...new Set(activities.map((a) => a.theme || '未分类'))]

  // 清空现有标签
  filterContainer.innerHTML = `
        <span style="margin-right: 10px;font-weight: 500;">活动主题：</span>
        <div class="theme-tag active" data-theme="all">全部</div>
        ${themes
          .map(
            (theme) => `
            <div class="theme-tag" data-theme="${theme}">${theme}</div>
        `
          )
          .join('')}
    `

  // 绑定点击事件
  filterContainer.querySelectorAll('.theme-tag').forEach((tag) => {
    tag.addEventListener('click', () => {
      const theme = tag.dataset.theme
      document.querySelectorAll('.theme-section').forEach((section) => {
        section.style.display =
          theme === 'all' || section.dataset.theme === theme ? 'block' : 'none'
      })
      filterContainer.querySelectorAll('.theme-tag').forEach((t) => t.classList.remove('active'))
      tag.classList.add('active')
    })
  })
}

// 活动搜索
function searchActivities() {
  const query = document.getElementById('activity-search').value.toLowerCase()
  const filtered = document.querySelectorAll('.activity-item')
  filtered.forEach((item) => {
    const text = item.textContent.toLowerCase()
    item.style.display = text.includes(query) ? 'block' : 'none'
  })
}

// 规则预览和样式
function applyStyle(html) {
  elements.preview.classList.remove('style-default', 'style-blue', 'style-orange')
  elements.preview.innerHTML = html
  currentHtml = html
}

// 剪贴板功能
async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (err) {
    console.error('复制到剪贴板失败: ', err)
    return false
  }
}

async function copyContent() {
  const content = elements.input.value.trim()
  if (!content) {
    showToast('没有可复制的内容')
    return
  }

  if (await copyTextToClipboard(content)) {
    showToast('文本已复制到剪贴板')
  } else {
    showToast('复制失败，请手动复制')
  }
}

async function copyHtml() {
  if (!currentHtml) {
    showToast('请先生成预览')
    return
  }

  if (await copyTextToClipboard(currentHtml)) {
    showToast('HTML已复制到剪贴板')
  } else {
    showToast('复制失败，请手动复制')
  }
}

// 规则转换和保存
async function convertContent() {
  const text = elements.input.value
  if (!text.trim()) {
    showToast('请先输入规则内容')
    return
  }

  try {
    const response = await fetch('/convert', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-Rule-Style': currentStyle,
      },
      body: text,
    })
    const html = await response.text()
    applyStyle(html)
    showToast('预览已生成')
  } catch (error) {
    showToast('转换失败：' + error.message)
  }
}

async function saveRule() {
  const title = elements.ruleTitle.value.trim()
  const theme = elements.ruleTheme.value.trim()
  const content = elements.input.value.trim()
  const style = currentStyle

  if (!title) return showToast('请输入活动名称')
  if (!content) return showToast('请输入规则内容')

  try {
    const response = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, theme, content, style }),
    })

    if (response.ok) {
      const result = await response.json()

      if (theme && !themes.includes(theme)) {
        themes.push(theme)
        updateThemeList()
        renderThemeFilters()
      }

      elements.ruleTitle.value = ''
      elements.input.value = ''
      elements.preview.innerHTML = ''
      currentHtml = ''

      showToast(result.updated ? '规则已更新' : '规则已保存到库中')
    } else {
      const error = await response.json()
      showToast('保存失败：' + error.error)
    }
  } catch (error) {
    showToast('保存失败：' + error.message)
  }
}

// 规则库管理
async function loadRulesByTheme() {
  try {
    const response = await fetch('/api/rules')
    const rules = await response.json()

    if (rules.length === 0) {
      elements.themeSections.innerHTML = `
                <div class="empty-state">
                    <p>暂无保存的规则</p>
                    <p>可以在"编辑规则"标签页中创建规则</p>
                </div>
            `
      return
    }

    const rulesByTheme = groupRulesByTheme(rules, currentTheme)
    renderThemeSections(rulesByTheme, currentTheme)
  } catch (error) {
    showToast('加载规则失败：' + error.message)
  }
}

function groupRulesByTheme(rules, filterTheme) {
  const rulesByTheme = {}

  rules.forEach((rule) => {
    if (filterTheme !== 'all' && rule.theme !== filterTheme) return

    const theme = rule.theme || '未分类'
    if (!rulesByTheme[theme]) rulesByTheme[theme] = []
    rulesByTheme[theme].push(rule)
  })

  return rulesByTheme
}

function renderThemeSections(rulesByTheme, currentTheme) {
  elements.themeSections.innerHTML = ''

  if (currentTheme !== 'all') {
    const themeRules = rulesByTheme[currentTheme] || []
    if (themeRules.length === 0) {
      elements.themeSections.innerHTML = `
                <div class="empty-state">
                    <p>当前主题下暂无规则</p>
                </div>
            `
      return
    }

    renderThemeSection(currentTheme, themeRules)
  } else {
    Object.keys(rulesByTheme)
      .sort()
      .forEach((theme) => {
        renderThemeSection(theme, rulesByTheme[theme])
      })
  }
}

function renderThemeSection(theme, rules) {
  const themeSection = document.createElement('div')
  themeSection.className = 'theme-section'
  themeSection.innerHTML = `
        <h3>${theme} (${rules.length})</h3>
        <div class="rule-list" id="rule-list-${theme.replace(/\s+/g, '-')}"></div>
    `

  elements.themeSections.appendChild(themeSection)

  const ruleList = themeSection.querySelector('.rule-list')
  rules.forEach((rule) => renderRuleCard(rule, ruleList))
}

function renderRuleCard(rule, container) {
  const ruleElement = document.createElement('div')
  ruleElement.className = 'rule-item'
  ruleElement.dataset.style = rule.style || 'default'

  const date = new Date(rule.createdAt).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  const previewContent =
    rule.content.length > 80 ? rule.content.substring(0, 80) + '...' : rule.content

  ruleElement.innerHTML = `
        <div class="rule-title">${rule.title}</div>
        <div class="rule-theme">${rule.theme || '未分类'}</div>
        <div class="rule-content">${previewContent}</div>
        <div class="rule-date">创建时间: ${date}</div>
        <div class="rule-actions">
            <button onclick="loadRule('${rule.id}')">使用此规则</button>
            <div class="copy-buttons">
                <button class="secondary icon-button" onclick="copyRuleText('${rule.id}')">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    复制文本
                </button>
                <button class="success icon-button" onclick="copyRuleHtml('${rule.id}')">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    复制HTML
                </button>
            </div>
            <button class="danger" onclick="deleteRule('${rule.id}')">删除</button>
        </div>
    `

  container.appendChild(ruleElement)
}

// 规则操作
async function loadRule(id) {
  try {
    const response = await fetch(`/api/rules/${id}`)
    const rule = await response.json()

    elements.ruleTitle.value = rule.title
    elements.ruleTheme.value = rule.theme || ''
    elements.input.value = rule.content

    if (rule.style) {
      currentStyle = rule.style
      elements.ruleStyle.value = rule.style
    }

    applyStyle(rule.html)
    switchTab('editor')
    showToast('规则已加载')
  } catch (error) {
    showToast('加载规则失败：' + error.message)
  }
}

async function deleteRule(id) {
  if (!confirm('确定要删除这条规则吗？')) return

  try {
    const response = await fetch(`/api/rules/${id}`, { method: 'DELETE' })

    if (response.ok) {
      showToast('规则已删除')
      loadRulesByTheme()
      loadThemes()
    } else {
      const error = await response.json()
      showToast('删除失败：' + error.error)
    }
  } catch (error) {
    showToast('删除失败：' + error.message)
  }
}

// 搜索功能
async function searchRules() {
  const searchText = elements.ruleSearch.value.trim().toLowerCase()
  if (!searchText) {
    loadRulesByTheme()
    return
  }

  try {
    const response = await fetch('/api/rules')
    const rules = await response.json()

    const filteredRules = rules.filter(
      (rule) =>
        rule.title.toLowerCase().includes(searchText) ||
        rule.content.toLowerCase().includes(searchText)
    )

    const rulesByTheme = groupRulesByTheme(filteredRules, 'all')
    renderThemeSections(rulesByTheme, 'all')
  } catch (error) {
    showToast('搜索失败：' + error.message)
  }
}

// 辅助功能
function showToast(content) {
  toast.innerText = content
  toast.style.display = 'block'
  setTimeout(() => {
    toast.style.display = 'none'
  }, 2000)
}

// 全局函数（需要在HTML中直接调用的）
window.copyRuleText = async function (id) {
  try {
    const response = await fetch(`/api/rules/${id}`)
    const rule = await response.json()

    if (await copyTextToClipboard(rule.content)) {
      showToast('文本已复制到剪贴板')
    } else {
      showToast('复制失败，请手动复制')
    }
  } catch (error) {
    showToast('获取规则失败：' + error.message)
  }
}

window.copyRuleHtml = async function (id) {
  try {
    const response = await fetch(`/api/rules/${id}`)
    const rule = await response.json()

    if (await copyTextToClipboard(rule.html)) {
      showToast('HTML已复制到剪贴板')
    } else {
      showToast('复制失败，请手动复制')
    }
  } catch (error) {
    showToast('获取规则失败：' + error.message)
  }
}

window.loadRule = loadRule
window.deleteRule = deleteRule
