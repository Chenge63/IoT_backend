/**
 * OneNet IoT Platform Service
 * 用于与 OneNet 云平台进行数据同步
 */

// 动态获取 OneNet 配置，如果未设置则使用默认的回退配置
function getOneNetConfig() {
    const userConfig = JSON.parse(localStorage.getItem('iot_onenet_config') || 'null');
    
    if (userConfig && userConfig.productId && userConfig.deviceName && userConfig.token) {
        return {
            PRODUCT_ID: userConfig.productId,
            DEVICE_NAME: userConfig.deviceName,
            TOKEN: userConfig.token,
            BASE_URL: 'https://iot-api.heclouds.com'
        };
    }
    // 返回空配置以触发拦截
    return {
        PRODUCT_ID: '', 
        DEVICE_NAME: '', 
        TOKEN: 'YOUR_TOKEN', 
        BASE_URL: 'https://iot-api.heclouds.com'
    };
}

// 平台在线状态可能滞后于设备上报：60 秒内有属性上报即先视为在线
const REPORT_ONLINE_WINDOW = 60000;

/**
 * 将 OneNet 上报时间统一归一化为毫秒时间戳。
 * OneNet 的 time 可能是秒级(10位)、毫秒级(13位)时间戳，也可能是日期字符串。
 * 小于 1e11 视为秒级 ×1000；无法解析返回 0。
 */
function normalizeReportTime(raw) {
    let value = 0;
    if (typeof raw === 'number') {
        value = raw;
    } else if (typeof raw === 'string') {
        // 纯数字字符串按时间戳处理，其余尝试日期解析
        if (/^\d+(\.\d+)?$/.test(raw.trim())) {
            value = Number(raw);
        } else {
            value = Date.parse(raw);
        }
    }
    if (!isFinite(value) || value <= 0) return 0;
    let ms = value;
    if (ms < 100000000000) ms *= 1000; // 秒级 → 毫秒
    return ms;
}

class OneNetService {
    /** 解析 OneNet 设备详情中的在线状态，无法判断时返回 null */
    static parseOnlineStatus(data) {
        if (!data) return null;
        const status = data.status;
        if (status === 1 || status === '1' || status === '在线' || status === 2 || status === '2') return true;
        if (status === 0 || status === '0' || status === '离线') return false;
        if (typeof data.online === 'boolean') return data.online;
        return null;
    }

    /** 最近是否有属性上报（平台状态滞后时的快速上线判定） */
    static isRecentlyReporting() {
        const t = OneNetService.lastReportAt || 0;
        return t > 0 && (Date.now() - t) < REPORT_ONLINE_WINDOW;
    }

    /**
     * 只查询设备在线状态的轻量请求，供页面高频轮询使用。
     * 返回 true/false；请求失败返回 null（保持上一次状态）。
     */
    static async getOnlineStatus() {
        const config = getOneNetConfig();
        if (config.TOKEN.includes('YOUR_')) return true;
        try {
            const url = `${config.BASE_URL}/device/detail?product_id=${config.PRODUCT_ID}&device_name=${config.DEVICE_NAME}&_t=${Date.now()}`;
            const response = await fetch(url, {
                method: 'GET',
                headers: { 'Authorization': config.TOKEN },
                cache: 'no-store'
            });
            if (!response.ok) return null;
            const result = await response.json();
            if (result.code !== 0 || !result.data) return null;
            return OneNetService.parseOnlineStatus(result.data);
        } catch (e) {
            return null;
        }
    }

    /**
     * 统一判定：
     * - 120 秒内有上报：立即视为在线（平台状态可能滞后）
     * - 有上报但超过离线判定时间：即使平台仍显示在线也视为离线（平台状态可能卡住）
     * - 其余情况按平台状态判断
     */
    static isOnlineNow(statusOnline) {
        const last = OneNetService.lastReportAt || 0;
        if (last > 0) {
            const age = Date.now() - last;
            if (age < REPORT_ONLINE_WINDOW) return true;
            const offlineTimeout = typeof getOfflineTimeout === 'function' ? getOfflineTimeout() : 120000;
            // 有明确上报时间且超过离线时限 → 离线（用户设置的离线判定）
            if (age > offlineTimeout) return false;
            // 有上报时间但未超时 → 在线
            return true;
        }
        // 无上报时间：平台明确离线才算离线；查不到/未知时按在线处理（fail-open，避免误杀导致报警漏报）
        if (statusOnline === false) return false;
        return true;
    }

    /**
     * 查询 OneNet 后台产品物模型（属性功能点）
     * 接口仅支持 OneJson 数据协议的产品；Token 的 res 需覆盖 products/{product_id}
     * @returns {Promise<Object>} 原始响应，属性列表位于 data.properties
     */
    static async queryThingModel() {
        const config = getOneNetConfig();
        if (config.TOKEN.includes('YOUR_')) {
            throw new Error('请先在系统与云平台配置 OneNet');
        }
        if (!config.PRODUCT_ID) {
            throw new Error('缺少产品 ID，请检查 OneNet 配置');
        }

        const url = `${config.BASE_URL}/thingmodel/query-thing-model?product_id=${config.PRODUCT_ID}&_t=${Date.now()}`;
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: { 'Authorization': config.TOKEN },
                cache: 'no-store'
            });
            if (!response.ok) {
                const errorText = await response.text();
                if (response.status === 401) throw new Error('鉴权失败(401)：请检查 Token 是否具备产品级权限');
                if (response.status === 403) throw new Error('拒绝访问(403)：Token 需授权 products/' + config.PRODUCT_ID);
                if (response.status === 404) throw new Error('服务未找到(404)：产品 ID 或接口地址有误');
                throw new Error(`HTTP ${response.status}：${errorText.slice(0, 100)}`);
            }
            const result = await response.json();
            if (result.code !== undefined && result.code !== 0) {
                throw new Error(result.msg || `OneNet 返回错误码 ${result.code}`);
            }
            return result;
        } catch (error) {
            if (error instanceof TypeError) throw new Error('网络连接失败，请检查网络或平台地址');
            throw error;
        }
    }

    /**
     * 获取设备最新属性值 (物模型)
     * @returns {Promise<Object>} 返回处理后的数据对象
     */
    static async getLatestData() {
        const config = getOneNetConfig();
        try {
            // 如果配置未填写，提示用户
            if (config.TOKEN.includes('YOUR_')) {
                console.warn('OneNet Token is not configured. Using mock data for UI preview.');
                return this.getMockData();
            }

            console.log('Fetching OneNet data for:', config.DEVICE_NAME);
            
            const url = `${config.BASE_URL}/thingmodel/query-device-property?product_id=${config.PRODUCT_ID}&device_name=${config.DEVICE_NAME}`;
            
            // 调试用：记录请求信息
            console.log('OneNet Request URL:', url);
            console.log('OneNet Authorization:', config.TOKEN);

            // 同时获取设备在线状态
            const statusUrl = `${config.BASE_URL}/device/detail?product_id=${config.PRODUCT_ID}&device_name=${config.DEVICE_NAME}&_t=${Date.now()}`;
            
            const [response, statusResponse] = await Promise.all([
                fetch(url, { method: 'GET', headers: { 'Authorization': config.TOKEN }, cache: 'no-store' }),
                fetch(statusUrl, { method: 'GET', headers: { 'Authorization': config.TOKEN }, cache: 'no-store' }).catch(e => null)
            ]);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Network Response Error:', response.status, errorText);
                
                // 常见错误处理
                if (response.status === 401) {
                    throw new Error('鉴权失败(401): 请检查 Token');
                } else if (response.status === 403) {
                    throw new Error('拒绝访问(403): 检查产品/设备名');
                } else if (response.status === 404) {
                    throw new Error('服务未找到(404): 检查 BASE_URL');
                } else if (response.status === 406) {
                    // 专门针对 406 错误，尝试显示 HTML 标题
                    const titleMatch = errorText.match(/<title>(.*?)<\/title>/i);
                    const title = titleMatch ? titleMatch[1] : '服务器拒绝请求(406)';
                    throw new Error(`连接失败: ${title}`);
                }
                throw new Error(`HTTP Error: ${response.status}`);
            }
            
            const result = await response.json();
            console.log('OneNet Raw Response:', result);

            if (result.code !== 0) {
                console.error('OneNet API Error:', result.code, result.msg);
                
                // OneNet 业务错误码处理
                if (result.code === 401 || result.msg.toLowerCase().includes('token')) {
                    throw new Error('Token 过期或格式错误');
                } else if (result.msg.includes('device not found')) {
                    throw new Error('找不到该设备');
                }
                throw new Error(`API错误(${result.code}): ${result.msg}`);
            }

            // 在线状态与上报时间先解析：即使属性列表为空，也能正确显示设备上线
            let statusOnline = null;
            if (statusResponse && statusResponse.ok) {
                try {
                    const statusResult = await statusResponse.json();
                    if (statusResult.code === 0) statusOnline = OneNetService.parseOnlineStatus(statusResult.data);
                } catch (e) {
                    console.warn('OneNet: 无法解析设备状态', e);
                }
            }
            const propList = Array.isArray(result.data) ? result.data
                : (result.data && Array.isArray(result.data.list) ? result.data.list : []);
            const reportTimes = propList.map(item => normalizeReportTime(item.time)).filter(t => t > 0);
            if (reportTimes.length) OneNetService.lastReportAt = Math.max.apply(null, reportTimes);
            const isOnline = OneNetService.isOnlineNow(statusOnline);

            const data = {};
            if (propList.length > 0) {
                // 1. 将 OneNet 原始数据转换为键值对
                const rawData = {};
                propList.forEach(item => {
                    let val = item.value;
                    // OneNet 返回的值可能全是字符串，这里做自动类型转换
                    if (val === 'true') {
                        val = true;
                    } else if (val === 'false') {
                        val = false;
                    } else if (!isNaN(val) && val !== '') {
                        val = Number(val);
                    }
                    rawData[item.identifier] = val;
                });
                
                // 2. 根据用户的动态数据模型配置，将数据转化为前端标准标识符
                const model = typeof getDataModel === 'function' ? getDataModel() : { sensors: [], controls: [], videoData: [] };
                
                model.sensors.forEach(s => {
                    if (rawData[s.cloudKey] !== undefined) data[s.id] = rawData[s.cloudKey];
                });
                model.controls.forEach(c => {
                    if (rawData[c.cloudKey] !== undefined) data[c.id] = rawData[c.cloudKey];
                });
                if (model.videoData) {
                    model.videoData.forEach(v => {
                        if (rawData[v.cloudKey] !== undefined) data[v.id] = rawData[v.cloudKey];
                    });
                }
                
                // 将最新数据缓存到 localStorage，避免页面切换时的闪烁和预设值问题
                // 合并现有缓存，保留可能存在的乐观更新状态
                const cachedData = JSON.parse(localStorage.getItem('iot_latest_data') || '{}');
                const controlLocks = JSON.parse(localStorage.getItem('iot_control_locks') || '{}');
                const now = Date.now();
                
                for (const key in data) {
                    // 如果该属性在最近 3 秒内被下发过控制指令，则忽略云端的旧状态（乐观更新锁）
                    if (controlLocks[key] && (now - controlLocks[key] < 3000)) {
                        data[key] = cachedData[key]; // 保持缓存中的乐观状态
                    }
                }
                
                const newData = { ...cachedData, ...data };
                localStorage.setItem('iot_latest_data', JSON.stringify(newData));

                // 设备在线且到达采集间隔时，才保存一条历史数据
                let collected = false;
                if (isOnline && typeof shouldCollectNow === 'function' && shouldCollectNow()) {
                    let historyData = JSON.parse(localStorage.getItem('iot_history_data') || '[]');
                    const nowTime = new Date();
                    const timeStr = `${nowTime.getHours().toString().padStart(2, '0')}:${nowTime.getMinutes().toString().padStart(2, '0')}`;
                    const fullTimeStr = `${nowTime.getFullYear()}-${(nowTime.getMonth() + 1).toString().padStart(2, '0')}-${nowTime.getDate().toString().padStart(2, '0')} ${timeStr}:${nowTime.getSeconds().toString().padStart(2, '0')}`;

                    historyData.push({
                        time: timeStr,
                        fullTime: fullTimeStr,
                        timestamp: Date.now(),
                        data: { ...data }
                    });

                    // 限制历史记录最多保留 1440 条
                    if (historyData.length > 1440) {
                        historyData.shift();
                    }
                    localStorage.setItem('iot_history_data', JSON.stringify(historyData));
                    collected = true;
                }

                data._isOnline = isOnline;
                data._collected = collected;

            } else {
                console.warn('OneNet: 成功获取数据但列表为空，可能设备未上报属性');
                data._isOnline = isOnline;
                data._collected = false;
            }

            return data;
        } catch (error) {
            console.error('OneNet Fetch Catch:', error.message);
            
            // 如果是因为跨域导致无法获取 error 信息
            if (error.message === 'Failed to fetch') {
                throw new Error('网络请求被拦截(请重启APP生效)');
            }
            
            throw error; // 继续向外抛出，让 UI 捕获并显示
        }
    }

    /**
     * 提供模拟数据供开发预览 (当云端未连接时)
     */
    static getMockData() {
        const mockData = { _isMock: true };
        const model = typeof getDataModel === 'function' ? getDataModel() : { sensors: [], controls: [], videoData: [] };
        
        model.sensors.forEach(s => {
            if (s.dataType === 'enum') {
                const options = typeof getEnumValues === 'function' ? getEnumValues(s) : [];
                mockData[s.id] = options.length ? options[Math.floor(Math.random() * options.length)].value : 0;
            } else if (s.dataType === 'string') {
                mockData[s.id] = "模拟文本";
            } else if (s.dataType === 'boolean') {
                mockData[s.id] = Math.random() > 0.5;
            } else {
                const range = s.max - s.min;
                const mid = s.min + range / 2;
                const rawVal = mid + (Math.random() * (range * 0.2) - (range * 0.1));
                const decimals = typeof getDecimals === 'function' ? getDecimals(s.dataType, s.step) : 1;
                mockData[s.id] = Number(rawVal.toFixed(decimals));
            }
        });
        model.controls.forEach(c => {
            if (c.dataType === 'enum') {
                const options = typeof getEnumValues === 'function' ? getEnumValues(c) : [];
                mockData[c.id] = options.length ? options[Math.floor(Math.random() * options.length)].value : 0;
            } else if (c.dataType === 'int32') {
                mockData[c.id] = Math.floor(Math.random() * 100);
            } else if (c.dataType === 'float' || c.dataType === 'double') {
                const decimals = typeof getDecimals === 'function' ? getDecimals(c.dataType, c.step) : 2;
                mockData[c.id] = Number((Math.random() * 100).toFixed(decimals));
            } else if (c.dataType === 'string') {
                mockData[c.id] = "mock_str";
            } else {
                mockData[c.id] = Math.random() > 0.5;
            }
        });
        if (model.videoData) {
            model.videoData.forEach(v => {
                if (v.dataType === 'string') {
                    mockData[v.id] = "模拟附加数据";
                } else if (v.dataType === 'boolean') {
                    mockData[v.id] = Math.random() > 0.5;
                } else {
                    const range = (v.max !== undefined && v.min !== undefined) ? v.max - v.min : 100;
                    const min = v.min !== undefined ? v.min : 0;
                    const rawVal = min + Math.random() * range;
                    const decimals = typeof getDecimals === 'function' ? getDecimals(v.dataType, v.step) : 1;
                    mockData[v.id] = Number(rawVal.toFixed(decimals));
                }
            });
        }
        
        return mockData;
    }

    /**
     * 向设备下发属性设置 (物模型控制)
     * @param {Object} params 属性键值对，例如 {"valve": true}
     */
    static async setProperty(params) {
        const config = getOneNetConfig();
        OneNetService.lastError = '';
        try {
            // 如果处于未配置或 Mock 模式，直接返回成功以供 UI 预览
            if (config.TOKEN.includes('YOUR_')) {
                console.warn('OneNet Token is not configured. Mocking setProperty success.');
                
                const cachedData = JSON.parse(localStorage.getItem('iot_latest_data') || '{}');
                const controlLocks = JSON.parse(localStorage.getItem('iot_control_locks') || '{}');
                const now = Date.now();
                
                for (const key in params) {
                    cachedData[key] = params[key];
                    controlLocks[key] = now; 
                }
                
                localStorage.setItem('iot_latest_data', JSON.stringify(cachedData));
                localStorage.setItem('iot_control_locks', JSON.stringify(controlLocks));
                
                return true;
            }

            // 将内部的属性名转换为用户配置的云端属性名
            const mappedParams = {};
            const model = typeof getDataModel === 'function' ? getDataModel() : { sensors: [], controls: [], videoData: [] };
            
            // 构建反向映射: appId -> cloudKey
            const reverseMap = {};
            if (model.controls) model.controls.forEach(c => reverseMap[c.id] = c.cloudKey);
            if (model.sensors) model.sensors.forEach(s => reverseMap[s.id] = s.cloudKey);
            if (model.videoData) model.videoData.forEach(v => reverseMap[v.id] = v.cloudKey);

            for (const key in params) {
                if (reverseMap[key]) {
                    mappedParams[reverseMap[key]] = params[key];
                } else {
                    // Fallback for non-mapped or direct keys
                    mappedParams[key] = params[key];
                }
            }

            // 新版 OneNet Studio 设置设备属性 API:
            // POST /thingmodel/set-device-property
            const response = await fetch(`${config.BASE_URL}/thingmodel/set-device-property`, {
                method: 'POST',
                headers: {
                    'Authorization': config.TOKEN,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    product_id: config.PRODUCT_ID,
                    device_name: config.DEVICE_NAME,
                    params: mappedParams
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                OneNetService.lastError = `HTTP ${response.status} ${errorText.slice(0, 120)}`;
                console.error('OneNet Studio set-device-property HTTP Error:', response.status, errorText);
                return false;
            }

            const result = await response.json();

            // OneNet 不同版本接口的成功响应格式不同：
            // 新版：{ code: 0, ... }；应用侧接口：{ success: true, data: { code: 200, msg: 'success' } }
            const apiSuccess = result.code === 0 || result.success === true ||
                (result.data && result.data.code === 200);
            const deviceRejected = result.data && result.data.code !== undefined && result.data.code !== 200;

            if (apiSuccess && !deviceRejected) {
                // 指令下发成功，进行乐观 UI 更新
                const cachedData = JSON.parse(localStorage.getItem('iot_latest_data') || '{}');
                const controlLocks = JSON.parse(localStorage.getItem('iot_control_locks') || '{}');
                const now = Date.now();

                for (const key in params) {
                    cachedData[key] = params[key];
                    controlLocks[key] = now; // 记录控制时间，3秒内忽略云端旧状态
                }

                localStorage.setItem('iot_latest_data', JSON.stringify(cachedData));
                localStorage.setItem('iot_control_locks', JSON.stringify(controlLocks));

                return true;
            }

            OneNetService.lastError = (result.msg || (result.data && result.data.msg) || '云端拒绝下发').toString();
            console.error('OneNet Studio Property Set Failed:', result);
            return false;
        } catch (error) {
            OneNetService.lastError = error.message || '网络异常';
            console.error('OneNet Studio Property Set Error:', error);
            return false;
        }
    }
}

// 轻量在线状态轮询：3 秒一次，状态变化时通知页面立即更新（不受刷新间隔设置影响）
if (typeof window !== 'undefined' && !window.__onenetOnlinePoller) {
    window.__onenetOnlinePoller = true;
    let lastKnownOnline = null;
    setInterval(async () => {
        if (document.visibilityState !== 'visible') return;
        const statusOnline = await OneNetService.getOnlineStatus();
        if (statusOnline === null) return;
        const online = OneNetService.isOnlineNow(statusOnline);
        if (online !== lastKnownOnline) {
            lastKnownOnline = online;
            window.dispatchEvent(new CustomEvent('onenet-online-change', { detail: { online } }));
        }
    }, 3000);
}

// 最近一次下发失败的具体原因，供 UI 提示使用
OneNetService.lastError = '';
// 最近一次设备属性上报时间（毫秒），用于平台状态滞后时的快速上线判定
OneNetService.lastReportAt = 0;

// 导出配置和类 (如果环境支持 ES6 模块)
// if (typeof module !== 'undefined') {
//     module.exports = { ONENET_CONFIG, OneNetService };
// }
