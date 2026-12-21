/**
 * Data Model Configuration Manager
 * Manages the dynamic configuration of sensors and controls.
 */

// 新用户默认不预置任何设备，由用户自行添加（传感器/控制器/视频数据均为空）
const DEFAULT_DATA_MODEL = {
    sensors: [],
    controls: [],
    videoData: []
};

// Common FontAwesome icons for the user to select (FA 6 Free / solid)
const ICON_GROUPS = [
    { name: '环境天气', icons: [
        ['fa-thermometer', '温度 温度计'], ['fa-thermometer-empty', '低温 冰冷'],
        ['fa-thermometer-quarter', '温度 偏低'], ['fa-thermometer-half', '温度 适中'],
        ['fa-thermometer-three-quarters', '温度 偏高'], ['fa-thermometer-full', '高温 过热'],
        ['fa-droplet', '湿度 水滴 水位'], ['fa-droplet-slash', '缺水 干燥'],
        ['fa-water', '水位 液体 河流'], ['fa-cloud', '云 天气'],
        ['fa-cloud-rain', '下雨 降雨'], ['fa-cloud-sun', '多云 晴间多云'],
        ['fa-cloud-sun-rain', '阵雨 天气'], ['fa-sun', '阳光 光照 明亮'],
        ['fa-moon', '夜间 夜晚'], ['fa-snowflake', '低温 雪花 寒冷'],
        ['fa-wind', '风 风速 通风'], ['fa-smog', '烟雾 雾霾 空气质量'],
        ['fa-bolt', '闪电 电力 电能'], ['fa-fire', '火 火焰 温度过高'],
        ['fa-umbrella', '雨伞 防雨'], ['fa-leaf', '绿叶 植物 环保'],
        ['fa-seedling', '幼苗 植物 生长'], ['fa-tree', '树木 森林']
    ]},
    { name: '控制开关', icons: [
        ['fa-toggle-on', '开关 开启 打开'], ['fa-toggle-off', '开关 关闭'],
        ['fa-power-off', '电源 关机 断电'], ['fa-plug', '插头 电源 接入'],
        ['fa-lightbulb', '灯泡 照明 指示灯'], ['fa-fan', '风扇 排风 通风'],
        ['fa-circle-play', '启动 播放 运行'], ['fa-circle-pause', '暂停 停止'],
        ['fa-play', '播放 启动'], ['fa-pause', '暂停'],
        ['fa-stop', '停止 终止'], ['fa-forward', '快进 下一步'],
        ['fa-backward', '快退 上一步'], ['fa-sync', '刷新 同步 循环'],
        ['fa-sliders', '调节 设置 参数'], ['fa-gear', '设置 齿轮 配置'],
        ['fa-cog', '设置 齿轮 配置'], ['fa-wrench', '扳手 维修 工具'],
        ['fa-screwdriver', '螺丝刀 工具 维护'], ['fa-toolbox', '工具箱 维护'],
        ['fa-hammer', '锤子 施工 工具']
    ]},
    { name: '电子设备', icons: [
        ['fa-microchip', '芯片 控制器 主板'], ['fa-server', '服务器 主机 机房'],
        ['fa-desktop', '电脑 台式机 显示器'], ['fa-laptop', '笔记本 电脑'],
        ['fa-tablet', '平板 终端'], ['fa-keyboard', '键盘 输入'],
        ['fa-mouse', '鼠标 指针'], ['fa-print', '打印机 打印'],
        ['fa-hard-drive', '硬盘 存储 磁盘'], ['fa-database', '数据库 存储 数据'],
        ['fa-camera', '摄像头 相机 监控'], ['fa-video', '视频 摄像机 监控'],
        ['fa-microphone', '麦克风 声音 采集'], ['fa-headphones', '耳机 监听'],
        ['fa-tv', '电视 显示屏 屏幕'], ['fa-satellite-dish', '卫星 天线 通信'],
        ['fa-satellite', '卫星 通信'], ['fa-wifi', '无线网络 WiFi 信号'],
        ['fa-network-wired', '网络 布线 有线'], ['fa-ethernet', '以太网 网线 网络']
    ]},
    { name: '安防门禁', icons: [
        ['fa-lock', '锁定 关闭 安全'], ['fa-unlock', '解锁 打开'],
        ['fa-key', '钥匙 密钥'], ['fa-shield', '防护 盾牌 安全'],
        ['fa-eye', '查看 眼睛 监控'], ['fa-eye-slash', '隐藏 不可见'],
        ['fa-bell', '铃铛 警报 通知'], ['fa-bell-slash', '静音 取消警报'],
        ['fa-bullhorn', '喇叭 蜂鸣器 广播'], ['fa-volume-up', '音量 声音 警报'],
        ['fa-volume-xmark', '静音 关闭声音'], ['fa-door-open', '门 开启 开门'],
        ['fa-door-closed', '门 关闭 关门'], ['fa-trash', '删除 垃圾桶'],
        ['fa-trash-can', '垃圾桶 清除 删除']
    ]},
    { name: '交通车辆', icons: [
        ['fa-car', '汽车 车辆'], ['fa-car-battery', '新能源汽车 电动车 电池'],
        ['fa-bus', '公交车 巴士'], ['fa-truck', '卡车 货车 运输'],
        ['fa-plane', '飞机 航空'], ['fa-ship', '船 船舶 航运'],
        ['fa-bicycle', '自行车 骑行'], ['fa-train', '火车 轨道'],
        ['fa-motorcycle', '摩托车 骑行']
    ]},
    { name: '能源工业', icons: [
        ['fa-battery-full', '电池 电量满'], ['fa-battery-half', '电池 电量一半'],
        ['fa-battery-empty', '电池 电量不足'], ['fa-gas-pump', '油泵 加油 燃气'],
        ['fa-oil-can', '油壶 机油 维护'], ['fa-industry', '工厂 工业 车间'],
        ['fa-warehouse', '仓库 库房'], ['fa-box', '箱子 包装 物品'],
        ['fa-boxes', '多个箱子 库存 货物'], ['fa-pallet', '托盘 仓储 货物']
    ]},
    { name: '数据办公', icons: [
        ['fa-users', '用户组 多人 用户'], ['fa-user', '用户 人员'],
        ['fa-user-gear', '管理员 用户设置'], ['fa-id-card', '身份 卡片 证件'],
        ['fa-chart-line', '折线图 趋势 曲线'], ['fa-chart-bar', '柱状图 统计'],
        ['fa-chart-pie', '饼图 占比 统计'], ['fa-calendar', '日历 日期 计划'],
        ['fa-clock', '时钟 时间 定时'], ['fa-stopwatch', '秒表 计时'],
        ['fa-hourglass', '沙漏 等待 计时'], ['fa-clipboard', '剪贴板 记录'],
        ['fa-clipboard-list', '清单 列表 记录'], ['fa-list', '列表 清单'],
        ['fa-list-check', '任务清单 待办'], ['fa-file', '文件 文档'],
        ['fa-folder', '文件夹 目录'], ['fa-barcode', '条形码 条码'],
        ['fa-qrcode', '二维码 QR'], ['fa-tags', '标签 标记'],
        ['fa-shopping-cart', '购物车 采购'], ['fa-credit-card', '银行卡 支付'],
        ['fa-coins', '金币 金额 费用'], ['fa-envelope', '邮件 信封 消息'],
        ['fa-inbox', '收件箱 消息'], ['fa-paper-plane', '发送 纸飞机 推送'],
        ['fa-comment', '评论 消息 对话'], ['fa-comments', '多条评论 聊天'],
        ['fa-link', '链接 连接'], ['fa-paperclip', '附件 回形针'],
        ['fa-book', '书籍 手册 文档'], ['fa-graduation-cap', '教育 学习 毕业'],
        ['fa-flask', '烧瓶 实验 化学'], ['fa-microscope', '显微镜 实验 检测'],
        ['fa-atom', '原子 科学 实验'], ['fa-dna', 'DNA 生物 基因'],
        ['fa-brain', '大脑 智能 AI'], ['fa-lungs', '肺 呼吸 空气'],
        ['fa-heart', '心 健康 心跳'], ['fa-heart-pulse', '心率 健康 监护'],
        ['fa-paw', '爪印 动物 宠物'], ['fa-fish', '鱼 水产 养殖'],
        ['fa-bug', '虫子 故障 调试'], ['fa-virus', '病毒 细菌 卫生'],
        ['fa-bone', '骨头 健康 骨骼']
    ]},
    { name: '状态箭头', icons: [
        ['fa-check', '对勾 完成 正常'], ['fa-xmark', '叉号 关闭 错误'],
        ['fa-plus', '加号 新增 添加'], ['fa-minus', '减号 减少'],
        ['fa-circle-plus', '圆形加号 添加'], ['fa-circle-check', '圆形对勾 成功'],
        ['fa-circle-xmark', '圆形叉号 失败'], ['fa-triangle-exclamation', '警告 三角 异常'],
        ['fa-circle-exclamation', '警告 异常 圆圈'], ['fa-circle-info', '信息 提示'],
        ['fa-ban', '禁止 停用'], ['fa-spinner', '加载中 等待 旋转'],
        ['fa-undo', '撤销 返回'], ['fa-redo', '重做 前进'],
        ['fa-arrow-up', '上升 向上'], ['fa-arrow-down', '下降 向下'],
        ['fa-arrow-left', '向左 返回'], ['fa-arrow-right', '向右 前进'],
        ['fa-compass', '指南针 导航'], ['fa-map', '地图 导航'],
        ['fa-location-dot', '定位 位置 坐标'], ['fa-globe', '地球 全球 网络'],
        ['fa-building', '建筑 楼宇 公司'], ['fa-house', '房子 首页 家庭'],
        ['fa-hospital', '医院 医疗'], ['fa-school', '学校 教育'],
        ['fa-store', '商店 门店'], ['fa-flag', '旗帜 标记 目标'],
        ['fa-bookmark', '书签 收藏'], ['fa-star', '星标 收藏 评分']
    ]}
];

const COMMON_ICONS = [];
const ICON_KEYWORDS = {};
ICON_GROUPS.forEach(function (group) {
    group.icons.forEach(function (item) {
        const icon = item[0];
        if (COMMON_ICONS.indexOf(icon) === -1) COMMON_ICONS.push(icon);
        ICON_KEYWORDS[icon] = ((ICON_KEYWORDS[icon] || '') + ' ' + item[1] + ' ' + group.name).trim();
    });
});

function getDataModel() {
    try {
        const saved = localStorage.getItem('iot_data_model');
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.error('Error loading data model:', e);
    }
    return DEFAULT_DATA_MODEL;
}

function saveDataModel(model) {
    localStorage.setItem('iot_data_model', JSON.stringify(model));
}

// Helper to determine decimal places based on data type and step
function getDecimals(dataType, step) {
    if (dataType === 'int32') return 0;
    if (step === undefined || step === null) return 1;
    const stepStr = String(step);
    if (stepStr.includes('.')) {
        return stepStr.split('.')[1].length;
    }
    return 0;
}

/**
 * 获取设备/传感器配置的枚举值列表（过滤无效项，统一数值类型）
 * @param {Object} item 数据模型中的设备配置项
 * @returns {Array<{value: number, label: string}>}
 */
function getEnumValues(item) {
    if (!item || !Array.isArray(item.enumValues)) return [];
    return item.enumValues
        .filter(e => e && e.value !== undefined && e.value !== null && e.value !== '' && e.label !== undefined && e.label !== null && String(e.label).trim() !== '')
        .map(e => ({ value: Number(e.value), label: String(e.label), alarm: e.alarm === true }))
        .filter(e => !isNaN(e.value));
}

/**
 * 将枚举整型值转换为用户配置的可读文本；未匹配时原样返回
 */
function getEnumLabel(item, value) {
    if (!item || item.dataType !== 'enum') return String(value);
    const match = getEnumValues(item).find(e => String(e.value) === String(value));
    return match ? match.label : String(value);
}

/**
 * 若 value 命中配置了"报警"的枚举项，返回其显示文本；否则返回 null
 */
function getEnumAlarmLabel(item, value) {
    if (!item || item.dataType !== 'enum') return null;
    const match = getEnumValues(item).find(e => e.alarm && String(e.value) === String(value));
    return match ? match.label : null;
}

/**
 * 简单的 HTML 转义，避免用户自定义文本破坏页面结构
 */
function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
}

/**
 * 各页面自动刷新间隔（毫秒），可在「设置 → 系统与云平台 → 刷新时间设置」中修改。
 * 限制为 1~3600 秒，避免误填 0 导致页面高频请求。
 */
const DEFAULT_REFRESH_INTERVALS = {
    index: 5000,
    monitoring: 5000,
    history: 30000,
    control: 3000
};
const REFRESH_INTERVAL_KEY = 'iot_refresh_intervals';

function getRefreshIntervals() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(REFRESH_INTERVAL_KEY) || '{}') || {}; }
    catch (e) { saved = {}; }
    const out = {};
    Object.keys(DEFAULT_REFRESH_INTERVALS).forEach(key => {
        const value = Number(saved[key]);
        out[key] = (isFinite(value) && value >= 1000 && value <= 3600000)
            ? value
            : DEFAULT_REFRESH_INTERVALS[key];
    });
    return out;
}

function getRefreshInterval(page) {
    const intervals = getRefreshIntervals();
    return intervals[page] || DEFAULT_REFRESH_INTERVALS[page] || 30000;
}

function saveRefreshIntervals(values) {
    localStorage.setItem(REFRESH_INTERVAL_KEY, JSON.stringify(values));
}

/**
 * 设备在线时的数据采集间隔（毫秒），默认 30 秒。
 * 离线不采集；可在「设置 → 系统与云平台 → 数据采集间隔」中修改（1~3600 秒）。
 */
const DEFAULT_COLLECT_INTERVAL = 30000;
const COLLECT_INTERVAL_KEY = 'iot_collect_interval';

function getCollectInterval() {
    const value = Number(localStorage.getItem(COLLECT_INTERVAL_KEY));
    return (isFinite(value) && value >= 1000 && value <= 3600000) ? value : DEFAULT_COLLECT_INTERVAL;
}
function saveCollectInterval(ms) {
    localStorage.setItem(COLLECT_INTERVAL_KEY, String(ms));
}
function shouldCollectNow() {
    const interval = getCollectInterval();
    let history = [];
    try { history = JSON.parse(localStorage.getItem('iot_history_data') || '[]') || []; }
    catch (e) { history = []; }
    const last = history[history.length - 1];
    if (!last || !last.timestamp) return true;
    return Date.now() - Number(last.timestamp) >= interval;
}

/**
 * 离线判定超时（毫秒）：云端状态显示在线，但超过该时间没有任何属性上报时视为离线，默认 120 秒。
 * 用于修正云端状态卡在“在线”的情况；可在「设置 → 系统与云平台 → 离线判定时间」中修改（30~86400 秒）。
 */
const DEFAULT_OFFLINE_TIMEOUT = 120000;
const OFFLINE_TIMEOUT_KEY = 'iot_offline_timeout';

function getOfflineTimeout() {
    const value = Number(localStorage.getItem(OFFLINE_TIMEOUT_KEY));
    return (isFinite(value) && value >= 30000 && value <= 86400000) ? value : DEFAULT_OFFLINE_TIMEOUT;
}
function saveOfflineTimeout(ms) {
    localStorage.setItem(OFFLINE_TIMEOUT_KEY, String(ms));
}

/**
 * 持续异常的重复提醒间隔（毫秒），默认 10 分钟，范围 1~1440 分钟。
 * 状态由正常变为异常时立即提醒；若异常一直持续，则按此间隔重复提醒。
 */
const DEFAULT_ALERT_REPEAT = 10 * 60 * 1000;
const ALERT_REPEAT_KEY = 'iot_alert_repeat_interval';

function getAlertRepeatInterval() {
    const value = Number(localStorage.getItem(ALERT_REPEAT_KEY));
    return (isFinite(value) && value >= 60000 && value <= 86400000) ? value : DEFAULT_ALERT_REPEAT;
}
function saveAlertRepeatInterval(ms) {
    localStorage.setItem(ALERT_REPEAT_KEY, String(ms));
}

/**
 * 网页端报警状态机（与原生 AlarmPrefs.updateAlarmState 对齐）：
 * 每个异常项记录 {a: 当前是否异常活跃, t: 上次提醒时间戳}。
 * - 正常→异常（边沿）：立即提醒
 * - 持续异常且距上次提醒 >= repeatMs：周期提醒
 * - 持续异常未到周期：不提醒
 * - 恢复正常：a=0，下次再异常可立即提醒
 * 兼容旧格式：布尔 true/false 视作 {a:1/0, t:0}。
 * @param {string} key 异常项唯一键
 * @param {boolean} active 本轮是否处于异常
 * @param {number} repeatMs 持续异常时的重复提醒间隔（毫秒）
 * @returns {boolean} 本轮是否需要提醒
 */
function webAlarmShouldNotify(key, active, repeatMs) {
    let states = {};
    try {
        const raw = localStorage.getItem('iot_alarm_states');
        states = raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) { states = {}; }

    const now = Date.now();
    const rawEntry = states[key];
    const entry = (rawEntry && typeof rawEntry === 'object') ? rawEntry
        : (typeof rawEntry === 'boolean' ? { a: rawEntry ? 1 : 0, t: 0 } : null);
    const wasActive = !!entry && entry.a === 1;
    const lastNotify = (entry && typeof entry.t === 'number') ? entry.t : 0;

    let shouldNotify = false;
    if (active) {
        if (!wasActive) {
            shouldNotify = true; // 边沿：正常→异常，立即提醒
        } else if (now - lastNotify >= repeatMs) {
            shouldNotify = true; // 持续异常达到周期，重复提醒
        }
        states[key] = { a: 1, t: shouldNotify ? now : lastNotify };
    } else if (wasActive) {
        states[key] = { a: 0, t: lastNotify }; // 恢复正常，允许下次边沿触发
    }

    // 清理 24 小时未更新的项，避免无限增长
    const TTL = 24 * 60 * 60 * 1000;
    Object.keys(states).forEach(k => {
        const e = states[k];
        const t = (e && typeof e === 'object' && typeof e.t === 'number') ? e.t : 0;
        if (now - t > TTL) delete states[k];
    });
    localStorage.setItem('iot_alarm_states', JSON.stringify(states));
    return shouldNotify;
}

/**
 * 首页卡片大小：large（传感器两列 / 控制器整行，默认）或 small（传感器三列 / 控制器整行）。
 * 可在「设置 → 系统与云平台 → 卡片大小」中切换。
 */
const CARD_SIZE_KEY = 'iot_card_size';
function getCardSize() {
    return localStorage.getItem(CARD_SIZE_KEY) === 'small' ? 'small' : 'large';
}
function saveCardSize(size) {
    localStorage.setItem(CARD_SIZE_KEY, size === 'small' ? 'small' : 'large');
}

/**
 * 单个传感器面板尺寸：large（整行）、medium（两列）、small（三列）。
 * 未单独设置时跟随全局卡片大小：大卡片→中面板，小卡片→小面板。
 */
function normalizePanelSize(size) {
    return size === 'large' || size === 'medium' || size === 'small' ? size : null;
}

function getSensorPanelSize(sensor) {
    const explicit = normalizePanelSize(sensor && sensor.panelSize);
    if (explicit) return explicit;
    return (typeof getCardSize === 'function' && getCardSize() === 'small') ? 'small' : 'medium';
}

// UI Color mapping helpers（对应 css/common.css 中的语义色板类）
const COLOR_CLASSES = {
    'orange': { bg: 'tile-orange', text: 'c-orange', chip: 'chip-orange', border: '', fill: 'fill-orange' },
    'blue': { bg: 'tile-blue', text: 'c-blue', chip: 'chip-blue', border: '', fill: 'fill-blue' },
    'slate': { bg: 'tile-slate', text: 'c-slate', chip: 'chip-slate', border: '', fill: 'fill-slate' },
    'cyan': { bg: 'tile-cyan', text: 'c-cyan', chip: 'chip-cyan', border: '', fill: 'fill-cyan' },
    'teal': { bg: 'tile-teal', text: 'c-teal', chip: 'chip-teal', border: '', fill: 'fill-teal' },
    'yellow': { bg: 'tile-yellow', text: 'c-yellow', chip: 'chip-yellow', border: '', fill: 'fill-yellow' },
    'red': { bg: 'tile-red', text: 'c-red', chip: 'chip-red', border: '', fill: 'fill-red' },
    'green': { bg: 'tile-green', text: 'c-green', chip: 'chip-green', border: '', fill: 'fill-green' },
    'purple': { bg: 'tile-purple', text: 'c-purple', chip: 'chip-purple', border: '', fill: 'fill-purple' },
    'pink': { bg: 'tile-pink', text: 'c-pink', chip: 'chip-pink', border: '', fill: 'fill-pink' }
};

/**
 * 把刻度步长收敛到 1 / 2 / 2.5 / 5 / 10 × 10^n，避免 Y 轴出现 0.037 这类杂乱刻度。
 */
function niceAxisStep(raw) {
    if (!(raw > 0) || !isFinite(raw)) return 1;
    const exp = Math.floor(Math.log10(raw));
    const base = Math.pow(10, exp);
    const frac = raw / base;
    let mult = 10;
    if (frac <= 1) mult = 1;
    else if (frac <= 2) mult = 2;
    else if (frac <= 2.5) mult = 2.5;
    else if (frac <= 5) mult = 5;
    return Number((mult * base).toPrecision(12));
}

/** 步长对应的小数位数，用于格式化 Y 轴刻度文字 */
function axisStepDecimals(step) {
    const str = String(Number(step.toPrecision(12)));
    if (str.indexOf('e-') !== -1) {
        const parts = str.split('e-');
        return Math.min(10, Number(parts[1]) + (parts[0].split('.')[1] || '').length);
    }
    const dot = str.indexOf('.');
    return Math.min(10, dot === -1 ? 0 : str.length - dot - 1);
}

/** 按步长的小数位格式化刻度值（如 25.10 → 25.1，避免出现浮点长尾） */
function formatAxisValue(value, decimals) {
    const n = Number(value);
    if (!isFinite(n)) return String(value);
    return n.toFixed(Math.min(Math.max(Number(decimals) || 0, 0), 10));
}

/**
 * 趋势图 Y 轴动态刻度：以「实际采集到的数据」的最大/最小值为基准，
 * 上下各留 20% 相对偏移，再把端点对齐到整洁刻度。
 * 解决按传感器配置量程（如 0~100℃）画轴时，25.1~25.4℃ 的小波动被压成直线的问题。
 *
 * @param {Array} dataArr 该指标的数据序列（允许 null、空值、数字字符串）
 * @param {Object} [options] {min, max}：无有效数据时回退到传感器配置量程
 * @returns {{min:number, max:number, stepSize:number, decimals:number}}
 */
function computeDataAxis(dataArr, options) {
    const opts = options || {};
    const values = [];
    (Array.isArray(dataArr) ? dataArr : []).forEach(v => {
        if (v === null || v === undefined || v === '') return;
        const n = Number(v);
        if (isFinite(n)) values.push(n);
    });

    // 暂无有效数据：退回配置量程，避免空图显示 0~1 这种无意义刻度
    if (values.length === 0) {
        const cfgMin = Number(opts.min);
        const cfgMax = Number(opts.max);
        const baseMin = isFinite(cfgMin) ? cfgMin : 0;
        const baseMax = isFinite(cfgMax) && cfgMax > baseMin ? cfgMax : baseMin + 1;
        values.push(baseMin, baseMax);
    }

    let lo = values[0], hi = values[0];
    for (let i = 1; i < values.length; i++) {
        if (values[i] < lo) lo = values[i];
        if (values[i] > hi) hi = values[i];
    }

    const span = hi - lo;
    // 数据恒定（或只有一个点）时，按量级给一个最小可视跨度
    const pad = span > 0 ? span * 0.2 : Math.max(Math.abs(lo), Math.abs(hi), 1) * 0.02;
    const step = niceAxisStep(((hi + pad) - (lo - pad)) / 5);
    const decimals = axisStepDecimals(step);

    let min = Math.floor((lo - pad) / step) * step;
    let max = Math.ceil((hi + pad) / step) * step;
    if (lo >= 0 && min < 0) min = 0; // 非负物理量不显示负刻度
    if (max <= min) max = min + step;

    const factor = Math.pow(10, decimals);
    return {
        min: Math.round(min * factor) / factor,
        max: Math.round(max * factor) / factor,
        stepSize: step,
        decimals: decimals
    };
}

/**
 * 取传感器/视频数据的「设置范围」（物模型量程）。
 * 优先读 rangeMin/rangeMax；旧数据没有该字段时回退到报警阈值 min/max。
 * @returns {{min:number|null, max:number|null}}
 */
function getSensorRange(sensor) {
    if (!sensor || typeof sensor !== 'object') return { min: null, max: null };
    const has = v => v !== undefined && v !== null && v !== '' && isFinite(Number(v));
    const min = has(sensor.rangeMin) ? Number(sensor.rangeMin)
        : (has(sensor.min) ? Number(sensor.min) : null);
    const max = has(sensor.rangeMax) ? Number(sensor.rangeMax)
        : (has(sensor.max) ? Number(sensor.max) : null);
    return { min: min, max: max };
}

/* ============================================================
 * 运行环境检测（App WebView / 网页部署）
 * 用于同一份 www 代码在两种环境下自动适配，互不影响。
 * ============================================================ */

/** 是否运行在原生 App 的 WebView 内（file:// 且注入了 AndroidApp 桥） */
function isNativeApp() {
    return typeof AndroidApp !== 'undefined' && AndroidApp !== null;
}

/** 页面是否通过 https 提供（网站部署场景，需遵守混合内容限制） */
function isHttpsPage() {
    try { return window.location.protocol === 'https:'; }
    catch (e) { return false; }
}

/**
 * 判断一个资源地址在 https 页面下是否会被浏览器当作「混合内容」拦截。
 * 仅 http:// 明文地址会被拦截；https://、协议相对 //、data:、blob: 均安全。
 * App 内（非 https 页面）一律返回 false，保持原行为。
 */
function isBlockedMixedContent(url) {
    if (!url || typeof url !== 'string') return false;
    if (!isHttpsPage()) return false; // App / http 本地预览不受限制
    return /^http:\/\//i.test(url.trim());
}
