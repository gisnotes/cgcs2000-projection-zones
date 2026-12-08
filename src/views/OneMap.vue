<template>
  <div class="wrap" :class="{ 'is-mobile': layout.isMobile.value }">
    <!-- 地图 -->
    <tdt-map ref="tdtMapRef" @mapCreated="mapCreated" @mapClick="mapClick">
      <template #bottom-left>
        <!-- 更改天地图密钥 -->
        <div class="tk-change" ref="tkChangeRef">
          <button
            type="button"
            class="tk-trigger"
            :class="{ active: show }"
            title="天地图密钥更改"
            @click="handleToggle">
            <el-icon><Key /></el-icon>
            <span>密钥更改</span>
          </button>
          <transition name="el-zoom-in-bottom">
            <div class="tk-popover" v-show="show">
              <div class="popover-header">
                <span class="popover-title">天地图密钥更改</span>
                <button
                  type="button"
                  class="popover-close"
                  title="关闭"
                  @click="show = false">
                  <i-ep-close />
                </button>
              </div>
              <div class="popover-form">
                <el-input
                  ref="inputRef"
                  v-model="tk"
                  size="small"
                  placeholder="请输入新的天地图密钥"
                  clearable
                  @keyup.enter="handleSearch">
                  <template #prefix>
                    <el-icon><Key /></el-icon>
                  </template>
                </el-input>
                <el-button
                  type="primary"
                  size="small"
                  :disabled="!tk.trim()"
                  @click="handleSearch">
                  应用
                </el-button>
              </div>
              <div class="popover-hint">输入新密钥后将自动刷新地图瓦片</div>
            </div>
          </transition>
        </div>
      </template>
    </tdt-map>

    <!-- 移动端顶部极简状态栏 -->
    <header v-if="layout.isMobile.value" class="mobile-top-bar">
      <div class="mobile-brand">
        <span class="mobile-brand-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="9" />
            <ellipse cx="12" cy="12" rx="4.2" ry="9" />
            <line x1="3" y1="12" x2="21" y2="12" />
          </svg>
        </span>
        <span class="mobile-title">CGCS2000 投影分带</span>
      </div>
      <div class="mobile-top-actions">
        <button
          v-if="extentStore.name"
          type="button"
          class="mobile-division-pill"
          title="查看行政区划"
          @click="layout.openDrawer('divisions')">
          <span class="division-dot" />
          <span class="division-text">{{ extentStore.name }}</span>
        </button>
        <button
          type="button"
          class="mobile-layer-toggle"
          :class="{ active: showZones, compact: Boolean(extentStore.name) }"
          title="显示/隐藏分度带图层"
          @click="showZones = !showZones">
          <svg
            v-if="showZones"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
            <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
            <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
            <line x1="2" y1="2" x2="22" y2="22" />
          </svg>
          <span v-if="!extentStore.name">
            {{ showZones ? '图层开' : '图层关' }}
          </span>
        </button>
      </div>
    </header>

    <!-- 移动端点击地图拾取点坐标 -->
    <transition name="el-fade-in-linear">
      <div
        v-if="layout.isMobile.value && pickedCoord.length"
        class="mobile-picked-coord">
        <span class="picked-label">拾取</span>
        <span class="picked-val">{{ pickedCoord.join(', ') }}</span>
        <button
          type="button"
          class="picked-action"
          title="复制拾取坐标"
          @click="copyPickedCoord">
          <el-icon><CopyDocument /></el-icon>
        </button>
        <button
          type="button"
          class="picked-action"
          title="关闭"
          @click="pickedCoord = []">
          <i-ep-Close />
        </button>
      </div>
    </transition>

    <!-- 移动端横屏紧凑侧边缩放控制 -->
    <div
      v-if="
        layout.isMobile.value &&
        layout.isCompactLandscape.value &&
        !layout.activeDrawer.value
      "
      class="mobile-landscape-zoom">
      <button
        type="button"
        class="landscape-zoom-btn"
        title="放大"
        @click="tdtMapRef?.handleZoom(1)">
        +
      </button>
      <button
        type="button"
        class="landscape-zoom-btn"
        title="缩小"
        @click="tdtMapRef?.handleZoom(-1)">
        −
      </button>
    </div>

    <!-- 移动端抽屉遮罩 -->
    <transition name="el-fade-in-linear">
      <div
        v-if="layout.isMobile.value && layout.activeDrawer.value"
        class="mobile-drawer-backdrop"
        @click="layout.closeDrawer()" />
    </transition>

    <!-- 分度带 -->
    <projection-zones
      v-model:fold="layout.foldZones.value"
      v-model:showZones="showZones"
      v-model:selectedCode="selectedZoneCode"
      v-bind="$attrs"
      @popup="handlePopup"
      @closePopup="handleClosePopup" />

    <!-- 右侧功能区：行政区划 + 范围/中心坐标 -->
    <div class="right-dock" :class="{ 'is-mobile': layout.isMobile.value }">
      <administrative-divisions v-model:fold="layout.foldDivisions.value" />
      <division-extent
        :suppressed="Boolean(layout.isMobile.value && position.length)" />
    </div>

    <!-- 移动端工具抽屉 -->
    <transition name="drawer-bottom">
      <div
        v-show="layout.isMobile.value && layout.activeDrawer.value === 'tools'"
        class="mobile-tools-drawer">
        <div class="drawer-handle-bar" @click="layout.toggleDrawerSnap()">
          <span class="drawer-handle" />
        </div>
        <div class="drawer-header">
          <span class="drawer-title">地图工具</span>
          <button
            type="button"
            class="drawer-close"
            title="关闭"
            @click="layout.closeDrawer()">
            <i-ep-Close />
          </button>
        </div>

        <div class="tools-body">
          <div class="tool-group">
            <div class="tool-label">底图切换</div>
            <div class="tool-grid-2">
              <button
                type="button"
                class="tool-card-btn"
                :class="{ active: tdtMapRef?.mapType === 'vec' }"
                @click="tdtMapRef?.selectMapType('vec')">
                电子地图
              </button>
              <button
                type="button"
                class="tool-card-btn"
                :class="{ active: tdtMapRef?.mapType === 'img' }"
                @click="tdtMapRef?.selectMapType('img')">
                影像地图
              </button>
            </div>
          </div>

          <div class="tool-group">
            <div class="tool-label">图层与辅助</div>
            <div class="tool-grid-2">
              <button
                type="button"
                class="tool-card-btn"
                :class="{ active: showZones }"
                @click="showZones = !showZones">
                {{ showZones ? '分带图层：开' : '分带图层：关' }}
              </button>
              <button
                type="button"
                class="tool-card-btn"
                :class="{ active: tdtMapRef?.graticuleSwitchVal }"
                @click="tdtMapRef?.toggleGraticule()">
                {{ tdtMapRef?.graticuleSwitchVal ? '经纬网：开' : '经纬网：关' }}
              </button>
            </div>
          </div>

          <div class="tool-group">
            <div class="tool-label">视图缩放</div>
            <div class="tool-grid-3">
              <button
                type="button"
                class="tool-card-btn"
                @click="tdtMapRef?.handleZoom(-1)">
                缩小
              </button>
              <button
                type="button"
                class="tool-card-btn"
                @click="handleMobileResetView">
                重置视角
              </button>
              <button
                type="button"
                class="tool-card-btn"
                @click="tdtMapRef?.handleZoom(1)">
                放大
              </button>
            </div>
          </div>

          <div class="tool-group">
            <div class="tool-label">天地图密钥更改</div>
            <div class="mobile-tk-form">
              <el-input
                v-model="tk"
                placeholder="请输入新的天地图密钥"
                clearable
                @keyup.enter="handleSearch">
                <template #prefix>
                  <el-icon><Key /></el-icon>
                </template>
              </el-input>
              <el-button
                type="primary"
                :disabled="!tk.trim()"
                @click="handleSearch">
                应用
              </el-button>
            </div>
          </div>

          <div class="mobile-attribution">
            自然资源部 &amp; NavInfo审图号：GS（2025）1508号
          </div>
        </div>
      </div>
    </transition>

    <!-- 移动端底部导航栏 -->
    <nav
      v-if="layout.isMobile.value"
      class="mobile-bottom-bar"
      aria-label="移动端主导航">
      <button
        type="button"
        class="mobile-nav-btn"
        :class="{ active: layout.activeDrawer.value === 'zones' }"
        @click="layout.toggleDrawer('zones')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4.2" ry="9" />
          <line x1="3" y1="12" x2="21" y2="12" />
        </svg>
        <span>投影分带</span>
      </button>

      <button
        type="button"
        class="mobile-nav-btn"
        :class="{ active: layout.activeDrawer.value === 'divisions' }"
        @click="layout.toggleDrawer('divisions')">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span>行政区划</span>
      </button>

      <button
        type="button"
        class="mobile-nav-btn"
        :class="{ active: layout.activeDrawer.value === 'tools' }"
        @click="layout.toggleDrawer('tools')">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
        <span>工具</span>
      </button>

      <button
        type="button"
        class="mobile-nav-btn"
        @click="handleMobileResetView">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" />
          <line x1="12" y1="2" x2="12" y2="5" />
          <line x1="12" y1="19" x2="12" y2="22" />
          <line x1="2" y1="12" x2="5" y2="12" />
          <line x1="19" y1="12" x2="22" y2="12" />
        </svg>
        <span>重置视角</span>
      </button>
    </nav>

    <!-- 弹窗 -->
    <ol-popup
      ref="popup"
      :title
      :position
      :offset
      :propeties
      :popupInfo
      @close="closePopup" />
  </div>
</template>

<script setup>
import { CopyDocument, Key } from '@element-plus/icons-vue';
import { onClickOutside, useClipboard } from '@vueuse/core';
import { ElMessage } from 'element-plus';
import { getCenter } from 'ol/extent';

import { useResponsiveLayout } from '@/composables/useResponsiveLayout.js';
import { useMapExtentStore } from '@/stores/mapExtentStore.js';
import { useTkStore } from '@/stores/tkStore.js';
import { clearSource, getLayerByName } from '@/utils/common.js';

const layout = useResponsiveLayout();
const extentStore = useMapExtentStore();
const { copy } = useClipboard();

const tdtMapRef = ref(null);
const showZones = ref(true);
const selectedZoneCode = ref(null);
const pickedCoord = ref([]);

// 弹窗
let title = ref('');
let position = ref([]);
let offset = ref([0, -14]);
let propeties = ref([
  { key: 'label', val: '投影名称', unit: null },
  { key: 'code', val: 'EPSG', unit: null },
  { key: 'centralMeridian', val: '中央子午线', unit: null, optional: true },
  { key: 'bounds', val: '投影范围', unit: null },
]);
let popupInfo = ref({});
const popup = ref(null);

let highlightSource = null;

const isMapCreated = ref(false);
const state = shallowReactive({
  map: null,
});

// 更改天地图密钥相关
const show = ref(false);
const tkChangeRef = ref(null);
const inputRef = ref(null);
const tk = ref('');
const tkStore = useTkStore();

onClickOutside(tkChangeRef, () => {
  show.value = false;
});

provide('state', state);
provide('isMapCreated', isMapCreated);
provide('layout', layout);

function mapCreated(map) {
  state.map = map;
  isMapCreated.value = true;
  highlightSource = getLayerByName(map, 'highlight').getSource();
}

function mapClick(evt) {
  const lngLat = evt.coordinate;
  if (layout.isMobile.value && lngLat?.length >= 2) {
    pickedCoord.value = [
      Number(lngLat[0].toFixed(6)),
      Number(lngLat[1].toFixed(6)),
    ];
  }

  const pickedFeature = state.map.forEachFeatureAtPixel(
    evt.pixel,
    (feature, lyr) =>
      lyr?.get('name')?.endsWith('-zone') ? feature : undefined,
  );
  if (pickedFeature) {
    if (lngLat) {
      clearSource(highlightSource);
      const clonedFeature = pickedFeature.clone();
      clonedFeature.setStyle(undefined);
      highlightSource.addFeature(clonedFeature);
    }
    const properties = pickedFeature.getProperties();
    selectedZoneCode.value = properties.code ?? null;
    onPopup(properties, lngLat);
  }
}

function handlePopup(data) {
  onPopup(data);
}

function onPopup(properties, lngLat) {
  if (Object.keys(properties).includes('bounds')) {
    popupInfo.value = properties;
    title.value = properties.label;
    if (layout.isMobile.value) {
      layout.hasMobileInfoCard.value = true;
      layout.closeDrawer();
    }
    position.value = lngLat ? lngLat : getCenter(properties.bounds);
  }
}

function closePopup() {
  clearSource(highlightSource);
  selectedZoneCode.value = null;
  position.value = [];
  layout.hasMobileInfoCard.value = false;
}

function handleClosePopup() {
  popup.value?.close();
}

function handleToggle() {
  show.value = !show.value;
  if (show.value) {
    nextTick(() => {
      inputRef.value?.focus();
    });
  }
}

function handleSearch() {
  const trimmedTk = tk.value.trim();
  if (!trimmedTk) return;
  tkStore.updateTk(trimmedTk);
  tk.value = '';
  show.value = false;
  if (layout.isMobile.value) {
    layout.closeDrawer();
  }
  ElMessage({
    message: '天地图密钥已更换，即将刷新地图',
    type: 'primary',
    plain: true,
    duration: 1500,
    onClose: () => window.location.reload(),
  });
}

async function copyPickedCoord() {
  if (!pickedCoord.value.length) return;
  await copy(pickedCoord.value.join(', '));
  ElMessage.success('已复制坐标');
}

function handleMobileResetView() {
  layout.closeDrawer();
  nextTick(() => {
    tdtMapRef.value?.handleResetView();
  });
}
</script>

<style lang="scss" scoped>
.wrap {
  width: 100%;
  height: 100%;
  height: 100dvh;
  position: relative;
  overflow: hidden;

  .right-dock {
    position: absolute;
    top: var(--edge-gap);
    right: var(--edge-gap);
    bottom: 62px;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    pointer-events: none;

    &.is-mobile {
      position: static;
    }
  }
}

.tk-change {
  position: relative;
  display: flex;
  align-items: center;

  .tk-trigger {
    height: 28px;
    padding: 0 9px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.16s ease;

    &:hover {
      color: var(--text-primary);
      background: rgba(15, 23, 42, 0.05);
    }

    &.active {
      color: var(--brand-primary);
      background: #eff6ff;
      font-weight: 600;
    }
  }

  .tk-popover {
    position: absolute;
    left: 0;
    bottom: calc(100% + 10px);
    width: 316px;
    padding: 12px 14px;
    background: var(--panel-bg-solid);
    backdrop-filter: blur(14px) saturate(160%);
    border: 1px solid rgba(255, 255, 255, 0.85);
    border-radius: var(--panel-radius);
    box-shadow: var(--panel-shadow);
    z-index: 10;
  }

  .popover-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;

    .popover-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .popover-close {
      width: 24px;
      height: 24px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--text-muted);
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        color: var(--text-primary);
        background: rgba(15, 23, 42, 0.06);
      }
    }
  }

  .popover-form {
    display: flex;
    align-items: center;
    gap: 8px;

    :deep(.el-input__wrapper) {
      border-radius: 4px;
    }

    :deep(.el-button) {
      border-radius: 4px;
      padding: 0 12px;
      height: 28px;
    }
  }

  .popover-hint {
    margin-top: 8px;
    font-size: 11px;
    color: var(--text-muted);
  }
}

/* ===== 移动端三层结构 ===== */
.mobile-top-bar {
  position: fixed;
  top: calc(var(--edge-gap) + var(--safe-top));
  left: calc(var(--edge-gap) + var(--safe-left));
  right: calc(var(--edge-gap) + var(--safe-right));
  height: 44px;
  padding: 0 12px;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--panel-bg);
  backdrop-filter: blur(14px) saturate(160%);
  border: var(--panel-border);
  border-radius: var(--panel-radius);
  box-shadow: var(--panel-shadow-sm);

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .mobile-brand-icon {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    border-radius: 4px;
    background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;

    svg {
      width: 15px;
      height: 15px;
    }
  }

  .mobile-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mobile-top-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .mobile-division-pill {
    max-width: 96px;
    height: 28px;
    padding: 0 9px;
    border: 1px solid rgba(37, 99, 235, 0.22);
    border-radius: 4px;
    background: #eff6ff;
    color: var(--brand-primary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;

    .division-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
      background: var(--brand-primary);
    }

    .division-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .mobile-layer-toggle {
    height: 28px;
    padding: 0 9px;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 4px;
    background: var(--panel-subtle-bg);
    color: var(--text-secondary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    transition: all 0.16s ease;

    svg {
      width: 13px;
      height: 13px;
    }

    &.compact {
      width: 28px;
      padding: 0;
      justify-content: center;
    }

    &.active {
      background: #eff6ff;
      color: var(--brand-primary);
      border-color: rgba(37, 99, 235, 0.25);
      font-weight: 600;
    }
  }
}

.mobile-picked-coord {
  position: fixed;
  top: calc(var(--edge-gap) + var(--safe-top) + 52px);
  left: calc(var(--edge-gap) + var(--safe-left));
  z-index: 11;
  max-width: calc(100vw - 2 * var(--edge-gap));
  height: 32px;
  padding: 0 6px 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--panel-bg);
  backdrop-filter: blur(12px);
  border: var(--panel-border);
  border-radius: var(--control-radius);
  box-shadow: var(--panel-shadow-sm);

  .picked-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--brand-primary);
  }

  .picked-val {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--text-primary);
  }

  .picked-action {
    width: 24px;
    height: 24px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
}

.mobile-landscape-zoom {
  position: fixed;
  right: calc(var(--edge-gap) + var(--safe-right));
  top: 50%;
  transform: translateY(-50%);
  z-index: 11;
  display: flex;
  flex-direction: column;
  background: var(--panel-bg);
  backdrop-filter: blur(12px);
  border: var(--panel-border);
  border-radius: var(--control-radius);
  box-shadow: var(--panel-shadow-sm);
  overflow: hidden;

  .landscape-zoom-btn {
    width: 40px;
    height: 40px;
    border: none;
    background: transparent;
    color: var(--text-primary);
    font-size: 18px;
    font-weight: 500;
    cursor: pointer;

    & + .landscape-zoom-btn {
      border-top: 1px solid var(--panel-divider);
    }
  }
}

.mobile-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 14;
  background: rgba(15, 23, 42, 0.16);
}

.mobile-tools-drawer {
  position: fixed;
  left: var(--edge-gap);
  right: var(--edge-gap);
  bottom: calc(
    var(--edge-gap) + var(--mobile-bar-height) + var(--safe-bottom) + 8px
  );
  max-height: calc(100dvh - 150px - var(--safe-top) - var(--safe-bottom));
  z-index: 15;
  display: flex;
  flex-direction: column;
  padding: 8px 14px 14px;
  border-radius: var(--panel-radius);
  background: var(--panel-bg-solid);
  backdrop-filter: blur(14px) saturate(160%);
  border: var(--panel-border);
  box-shadow: var(--panel-shadow);
  overflow: hidden;

  .drawer-handle-bar {
    display: flex;
    justify-content: center;
    padding: 2px 0 10px;
    flex-shrink: 0;

    .drawer-handle {
      width: 38px;
      height: 4px;
      border-radius: 999px;
      background: rgba(100, 116, 139, 0.35);
    }
  }

  .drawer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    flex-shrink: 0;

    .drawer-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .drawer-close {
      width: 34px;
      height: 34px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--text-secondary);
      font-size: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
  }

  .tools-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .tool-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tool-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .tool-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .tool-grid-3 {
    display: grid;
    grid-template-columns: 1fr 1.2fr 1fr;
    gap: 8px;
  }

  .tool-card-btn {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 4px;
    border: 1px solid rgba(15, 23, 42, 0.08);
    background: var(--panel-subtle-bg);
    color: var(--text-primary);
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.16s ease;

    &.active {
      background: #eff6ff;
      color: var(--brand-primary);
      border-color: rgba(37, 99, 235, 0.3);
      font-weight: 600;
    }
  }

  .mobile-tk-form {
    display: flex;
    align-items: center;
    gap: 8px;

    :deep(.el-input__wrapper) {
      height: 42px;
      border-radius: 4px;
    }

    :deep(.el-button) {
      height: 42px;
      padding: 0 16px;
      border-radius: 4px;
      font-size: 14px;
    }
  }

  .mobile-attribution {
    padding-top: 6px;
    border-top: 1px solid var(--panel-divider);
    font-size: 11px;
    color: var(--text-muted);
    text-align: center;
  }
}

.mobile-bottom-bar {
  position: fixed;
  left: calc(var(--edge-gap) + var(--safe-left));
  right: calc(var(--edge-gap) + var(--safe-right));
  bottom: calc(var(--edge-gap) + var(--safe-bottom));
  height: var(--mobile-bar-height);
  padding: 4px;
  z-index: 16;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  background: var(--panel-bg-solid);
  backdrop-filter: blur(14px) saturate(160%);
  border: var(--panel-border);
  border-radius: var(--panel-radius);
  box-shadow: var(--panel-shadow);

  .mobile-nav-btn {
    min-height: 44px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-family: inherit;
    font-size: 11px;
    font-weight: 500;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
    transition: all 0.16s ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &.active {
      background: #eff6ff;
      color: var(--brand-primary);
      font-weight: 600;
    }
  }
}

@media (max-width: 920px) and (max-height: 500px) and (orientation: landscape) {
  .mobile-top-bar {
    height: 38px;
  }

  .mobile-bottom-bar {
    .mobile-nav-btn {
      flex-direction: row;
      gap: 5px;
      font-size: 12px;
      min-height: 38px;
    }
  }
}

.drawer-bottom-enter-active {
  transition:
    opacity 0.22s ease,
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-bottom-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.22s cubic-bezier(0.4, 0, 1, 1);
}

.drawer-bottom-enter-from,
.drawer-bottom-leave-to {
  opacity: 0;
  transform: translate3d(0, 28px, 0);
}
</style>
