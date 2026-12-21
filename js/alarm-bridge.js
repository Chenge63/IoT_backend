/**
 * 异常报警 → 原生推送桥接层
 *
 * WebView 页面在后台 / 锁屏时定时器会被系统节流甚至暂停，报警检测可能无法运行。
 * 因此把 OneNet 配置、数据模型阈值与报警开关同步给原生 App，由原生前台服务
 * 常驻轮询并在异常时发送系统通知（锁屏 / 后台也能收到）。
 *
 * 依赖：config.js（getDataModel / getOneNetConfig / getRefreshInterval 等）
 */

/** 后台推送开关在 localStorage 中的键 */
const ALARM_PUSH_KEY = 'iot_alarm_push_enabled';

function isAlarmPushEnabled() {
    return localStorage.getItem(ALARM_PUSH_KEY) === '1';
}

function setAlarmPushEnabled(enabled) {
    localStorage.setItem(ALARM_PUSH_KEY, enabled ? '1' : '0');
}

/** 是否已获得原生通知权限（非 App 环境返回 true，避免干扰网页预览） */
function hasNotificationPermission() {
    if (typeof AndroidApp === 'undefined' || typeof AndroidApp.hasNotificationPermission !== 'function') {
        return true;
    }
    try { return AndroidApp.hasNotificationPermission() === true; }
    catch (e) { return true; }
}

/** 请求通知权限 */
function requestAlarmNotificationPermission() {
    if (typeof AndroidApp !== 'undefined' && typeof AndroidApp.requestNotificationPermission === 'function') {
        try { AndroidApp.requestNotificationPermission(); } catch (e) { /* ignore */ }
    }
}

/**
 * 把当前网页配置打包并同步给原生，同时按开关启停后台服务。
 * 在任何数据模型 / OneNet 配置 / 报警开关 / 刷新间隔变化后调用。
 */
function syncAlarmConfigToNative() {
    if (typeof AndroidApp === 'undefined' || typeof AndroidApp.syncAlarmConfig !== 'function') {
        return false; // 浏览器预览环境，无原生桥接
    }
    try {
        const onenet = (typeof getOneNetConfig === 'function')
            ? getOneNetConfig()
            : { PRODUCT_ID: '', DEVICE_NAME: '', TOKEN: 'YOUR_TOKEN' };
        const config = JSON.parse(localStorage.getItem('iot_config') || '{}');
        const model = (typeof getDataModel === 'function')
            ? getDataModel()
            : { sensors: [], controls: [], videoData: [] };

        const payload = {
            pushEnabled: isAlarmPushEnabled(),
            enabled: true,
            soundEnabled: config.soundAlert !== false,
            intervalMs: (typeof getRefreshInterval === 'function' ? getRefreshInterval('index') : 5000),
            offlineTimeoutMs: (typeof getOfflineTimeout === 'function' ? getOfflineTimeout() : 60000),
            repeatIntervalMs: (typeof getAlertRepeatInterval === 'function' ? getAlertRepeatInterval() : 1800000),
            productId: onenet.PRODUCT_ID || '',
            deviceName: onenet.DEVICE_NAME || '',
            token: onenet.TOKEN || '',
            model: model
        };
        AndroidApp.syncAlarmConfig(JSON.stringify(payload));
        return true;
    } catch (e) {
        console.error('syncAlarmConfigToNative failed:', e);
        return false;
    }
}

/** 仅启停后台监测（不重传配置） */
function setNativeAlarmMonitor(enabled) {
    setAlarmPushEnabled(enabled);
    if (typeof AndroidApp !== 'undefined' && typeof AndroidApp.setAlarmMonitorEnabled === 'function') {
        try { AndroidApp.setAlarmMonitorEnabled(enabled); } catch (e) { /* ignore */ }
    }
}

/** 清空原生报警去重状态（网页清空报警记录时一起调用） */
function clearNativeAlarmStates() {
    if (typeof AndroidApp !== 'undefined' && typeof AndroidApp.clearAlarmStates === 'function') {
        try { AndroidApp.clearAlarmStates(); } catch (e) { /* ignore */ }
    }
}

/** 原生通知权限申请结果回调（由 MainActivity 调用） */
window.onNotificationPermissionResult = function (granted) {
    if (granted) {
        if (typeof showToast === 'function') showToast('通知权限已开启');
        syncAlarmConfigToNative();
    } else {
        if (typeof showToast === 'function') showToast('未授予通知权限，后台报警将无法推送');
    }
};
