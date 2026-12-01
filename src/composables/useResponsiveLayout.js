import { useWindowSize } from '@vueuse/core';
import { computed, ref, watch } from 'vue';

export function useResponsiveLayout() {
  const { width, height } = useWindowSize();

  const isMobile = computed(() => width.value < 768);
  const isTablet = computed(() => width.value >= 768 && width.value < 1024);
  const isDesktop = computed(() => width.value >= 1024);
  const isCompactLandscape = computed(
    () => width.value > height.value && height.value <= 500 && width.value < 960,
  );

  const foldZones = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);
  const foldDivisions = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);

  /** 移动端当前打开的底部抽屉: 'zones' | 'divisions' | 'tools' | null */
  const activeDrawer = ref(null);
  /** 抽屉高度模式: 'full' | 'half' */
  const drawerSnap = ref('full');
  /** 移动端底部是否有浮出信息卡 (OlPopup / DivisionExtent) */
  const hasMobileInfoCard = ref(false);

  const layoutMode = computed(() => {
    if (isMobile.value) return 'mobile';
    if (isTablet.value) return 'tablet';
    return 'desktop';
  });

  watch(layoutMode, (mode, prevMode) => {
    if (mode === prevMode) return;
    if (mode === 'desktop') {
      foldZones.value = false;
      foldDivisions.value = false;
      activeDrawer.value = null;
    } else if (mode === 'tablet') {
      foldZones.value = true;
      foldDivisions.value = true;
      activeDrawer.value = null;
    } else {
      activeDrawer.value = null;
      drawerSnap.value = 'full';
    }
  });

  function openDrawer(name, snap = 'full') {
    activeDrawer.value = name;
    drawerSnap.value = snap;
  }

  function closeDrawer() {
    activeDrawer.value = null;
  }

  function toggleDrawer(name, snap = 'full') {
    if (activeDrawer.value === name) {
      activeDrawer.value = null;
    } else {
      activeDrawer.value = name;
      drawerSnap.value = snap;
    }
  }

  function toggleDrawerSnap() {
    drawerSnap.value = drawerSnap.value === 'full' ? 'half' : 'full';
  }

  /**
   * 统一计算 OpenLayers view.fit 四边留白 [top, right, bottom, left]
   */
  function getMapFitPadding() {
    const w = width.value || 1280;
    const h = height.value || 800;

    if (isMobile.value) {
      const top = isCompactLandscape.value ? 52 : 64;
      const side = isCompactLandscape.value ? 14 : 18;
      let bottom = isCompactLandscape.value ? 66 : 84;

      if (activeDrawer.value) {
        const ratio =
          drawerSnap.value === 'half'
            ? 0.36
            : isCompactLandscape.value
              ? 0.56
              : 0.52;
        bottom = Math.min(
          Math.round(h * ratio) + 64,
          Math.max(110, h - top - 110),
        );
      } else if (hasMobileInfoCard.value) {
        bottom = isCompactLandscape.value ? 148 : 220;
      }

      return [top, side, bottom, side];
    }

    const top = 40;
    const bottom = 64;
    let left = !foldZones.value ? Math.min(396, Math.round(w * 0.42)) : 32;
    let right = !foldDivisions.value ? Math.min(312, Math.round(w * 0.34)) : 32;

    const maxHorizontal = Math.max(80, w - 180);
    if (left + right > maxHorizontal) {
      const scale = maxHorizontal / (left + right);
      left = Math.round(left * scale);
      right = Math.round(right * scale);
    }

    return [top, right, bottom, left];
  }

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isCompactLandscape,
    layoutMode,
    foldZones,
    foldDivisions,
    activeDrawer,
    drawerSnap,
    hasMobileInfoCard,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    toggleDrawerSnap,
    getMapFitPadding,
  };
}
