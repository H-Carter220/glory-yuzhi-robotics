import { VirtualTextileFactory } from './factory3d.js?v=10';

/* ==========================================================================
   REAL ROBOT MATRIX DATA ("一脑多形" — 三大核心机型 + 仓储扩展)
   ========================================================================== */
const REAL_ROBOT_SHOWCASE = [
  {
    key: 'clamp-sliver',
    code: '01 // 抱夹式·梳棉条桶',
    name: '抱桶智行机器人',
    scene: '梳棉机落桶位、条桶暂存区与并条机喂入位连续流转',
    video: './assets/videos/demo-1.mp4',
    poster: './assets/images/poster-sliver-main.webp',
    cad: './assets/images/robot-sliver-mast-clean.webp',
    rotateVideo: false,
    badge: '● 车间实拍 · 抱桶智行机器人视觉+力控环抱离地转运',
    specs: ['视觉+力觉姿态识别', '环抱离地不拖拽棉条', '满桶送并条·空桶回梳棉', 'MES联动循环作业'],
    simMission: 'carding',
  },
  {
    key: 'dorsal-carrier',
    code: '02 // 背负式·涡流纺/气流纺/粗纱机条桶',
    name: '背桶智运机器人',
    scene: '涡流纺、气流纺、粗纱机工段与缓存区跨工段运输',
    video: './assets/videos/demo-3.mp4',
    poster: './assets/images/poster-demo-2.webp',
    cad: './assets/images/robot-sliver-omni-clean.webp',
    rotateVideo: false,
    badge: '● 车间实拍 · 背桶智运机器人跨工序自主行驶',
    specs: ['跨工序长距离自主通行', '平台托举无需侧向抱夹', '支持单只或多只重载背负', '自动回充连续流转'],
    simMission: 'roving',
  },
  {
    key: 'bobbin-shuttle',
    code: '03 // 环锭细纱机、自动络筒机·管纱搬运',
    name: '管纱智送机器人',
    scene: '细纱机落纱位、络筒机喂纱位与空管回收区双向流转',
    video: './assets/videos/demo-4.mp4',
    poster: './assets/images/poster-demo-3.webp',
    cad: './assets/images/robot-wing-amr-clean.webp',
    rotateVideo: false,
    badge: '● 车间实拍 · 动态避障与生产节拍协同运行',
    specs: ['智能识别管纱与空管数量', '末端轻柔取放零伤纱', '满管送喂+空管同步回送', '细纱与络筒信号联动'],
    simMission: 'bobbin',
  },
  {
    key: 'forklift-arm',
    code: '04 // 同源具身大脑扩展矩阵',
    name: '智能仓储与自动码垛矩阵',
    scene: '原棉卸货入库 · 成品高速码垛与装车出库延伸',
    video: './assets/videos/demo-5.mp4',
    poster: './assets/images/poster-demo-4-upright.webp',
    cad: './assets/images/robot-forklift-clean.webp',
    rotateVideo: true,
    badge: '● 实测实拍 · 成品高速码垛与重载仓储延伸',
    specs: ['平面老旧仓库零改造', '同源具身感知规控引擎', '重载托盘视觉识别', '全厂物流一体化打通'],
    simMission: 'vortex',
  },
];

/* Interactive Glory MES 4.0 Nine-App Data Modules */
const MES_MODULES_DATA = [
  {
    title: 'GLORY MES 4.0 // 前纺条桶流转数字底座',
    k1: ['99.6%', '条桶RFID账实一致率'],
    k2: ['1.42M', '日均采集非标轨迹样本'],
    k3: ['<1.2s', '满桶呼叫至派单延迟'],
    stream: '数据闭环：梳棉满桶信号 → 具身AMR自动抱夹 → 并条喂入防错校验',
  },
  {
    title: 'GLORY MES 4.0 // 智能计划排产与品种切换',
    k1: ['+22%', '小单快反排产效率提升'],
    k2: ['400+', '接入纺织规模企业数'],
    k3: ['实时', '机台改纺参数联动机器人'],
    stream: '数据闭环：ERP订单下发 → 动态机台排产 → 机器人搬运路由自动重构',
  },
  {
    title: 'GLORY MES 4.0 // 原棉配棉与批次追踪',
    k1: ['100%', '棉包回潮与马克隆值建档'],
    k2: ['25省市', '全国重点棉纺产区覆盖'],
    k3: ['零差错', '无人叉车按配棉单自动出库'],
    stream: '数据闭环：配棉工艺配方 → 立体库批次锁定 → YZ-F300自动叉取投料',
  },
  {
    title: 'GLORY MES 4.0 // 细纱断头视觉监测与调度',
    k1: ['5.0x', '断头处理综合提效 (魏桥实测)'],
    k2: ['<1min', '单锭异常响应闭环时长'],
    k3: ['+15%', '万锭综合生产效率跃升'],
    stream: '数据闭环：锭位断头实时感知 → 巡检接线机器人派单 → 落纱纱管车联动',
  },
  {
    title: 'GLORY MES 4.0 // 车间温湿度与能效智控',
    k1: ['-14.8%', '空调空压综合能耗下降'],
    k2: ['±1.5%', '纺纱工艺温湿度恒定精度'],
    k3: ['20年', '格罗瑞节能控制技术积淀'],
    stream: '数据闭环：多区温湿度传感网 → 飞花率抑制控制 → 具身清洁与空调联动',
  },
  {
    title: 'GLORY MES 4.0 // 成纱质量全链路正反向追溯',
    k1: ['单锭级', '条干均匀度质量溯源颗粒度'],
    k2: ['99.9%', '混批错支自动拦截率'],
    k3: ['全周期', '从原棉包到成品纱箱一码到底'],
    stream: '数据闭环：条桶电子身份证 → 并条/粗纱/细纱机台绑定 → 络筒自动分级',
  },
  {
    title: 'GLORY MES 4.0 // 纺织装备互联与预测维保',
    k1: ['3项', '主导编写国家/行业互联标准'],
    k2: ['98.9%', '关键前纺机台综合开台率'],
    k3: ['-35%', '非计划停机故障时长缩减'],
    stream: '数据闭环：PLC毫秒级高频数采 → 轴承与罗拉寿命预测 → 备件自动配送',
  },
  {
    title: 'GLORY MES 4.0 // 数字化班组与人机协同看板',
    k1: ['60%+', '重体力搬运工位机器替代率'],
    k2: ['实时', '人机共融产能与负荷核算'],
    k3: ['零漏记', '无人化交接班产量自动结算'],
    stream: '数据闭环：机器人转运趟次统计 → 机台计件自动归集 → 掌上移动看板同步',
  },
  {
    title: 'GLORY MES 4.0 // 智能立体库与平面库 WMS',
    k1: ['零改造', '传统老旧平面仓库即插即用'],
    k2: ['24h', '黑灯跨班次全自动出入库'],
    k3: ['99.5%', '重卡月台视觉定位装车精度'],
    stream: '数据闭环：成品码垛入库 → 库位热力动态优化 → 出库装车自动复核',
  },
];

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveals();
  initSpotlightCards();
  initTamFilter();
  initRealRobotGallery();
  initDualEngineSlider();
  initMesInteractiveConsole();
  initDigitalTwinArena();
});

function initScrollReveals() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !window.gsap || !window.ScrollTrigger) return;

  window.gsap.registerPlugin(window.ScrollTrigger);

  const mm = window.gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    window.gsap.utils.toArray('.reveal-up').forEach((el) => {
      window.gsap.fromTo(
        el,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        }
      );
    });
  });
}

function initSpotlightCards() {
  const cards = document.querySelectorAll('.spotlight-card');
  cards.forEach((card) => {
    let rafId = 0;
    card.addEventListener('pointermove', (e) => {
      if (rafId) return;
      const cx = e.clientX;
      const cy = e.clientY;
      rafId = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${(cx - rect.left).toFixed(0)}px`);
        card.style.setProperty('--spot-y', `${(cy - rect.top).toFixed(0)}px`);
        rafId = 0;
      });
    });
  });
}

function initTamFilter() {
  const tabs = document.querySelectorAll('[data-sector-filter]');
  const rows = document.querySelectorAll('[data-sector-row]');
  const totalEl = document.getElementById('tam-dynamic-total');
  const captionEl = document.getElementById('tam-dynamic-caption');

  const totalsMap = {
    all: { val: '1,003', cap: '覆盖纺纱、织布、印染三大核心板块的全场景市场容量' },
    handling: { val: '727', cap: '仅“智能搬运 + 成品码垛”即占 72.5% 市场份额，是具身机器人最优切入点' },
    spinning: { val: '506', cap: '纺纱环节：国内 1.3 亿锭 + 海外 1 亿锭，搬运与接头需求极其刚性' },
    weaving: { val: '297', cap: '织布环节：全国 90 万台织机，坯布搬运与成品自动码垛空间巨大' },
    dyeing: { val: '200', cap: '印染环节：1,000 家头部印染企业，单厂智能化搬运改造约 2,000 万元' },
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.sectorFilter;
      tabs.forEach((b) => b.classList.toggle('is-active', b === btn));

      rows.forEach((row) => {
        const sec = row.dataset.sectorRow;
        const isHandling = row.dataset.isHandling === 'true';
        const match =
          filter === 'all' ||
          (filter === 'handling' && isHandling) ||
          sec === filter;
        row.classList.toggle('is-dimmed', !match);
      });

      if (totalsMap[filter] && totalEl && captionEl) {
        totalEl.innerHTML = `${totalsMap[filter].val}<span>亿元</span>`;
        captionEl.textContent = totalsMap[filter].cap;
      }
    });
  });
}

function initRealRobotGallery() {
  const tabBtns = document.querySelectorAll('[data-robot-gallery-idx]');
  const videoEl = document.getElementById('showcase-video');
  const badgeEl = document.getElementById('showcase-video-badge');
  const cadImgEl = document.getElementById('showcase-cad-img');
  const specsWrap = document.getElementById('showcase-specs');
  const trySimBtn = document.getElementById('showcase-try-in-3d');

  let videoViewportEntered = false;
  let activeIdx = 0;

  const renderGalleryItem = (idx, forceLoad = false) => {
    activeIdx = idx;
    const item = REAL_ROBOT_SHOWCASE[idx];
    if (!item || !videoEl) return;

    tabBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));

    videoEl.classList.toggle('rotate-cw-90', Boolean(item.rotateVideo));
    videoEl.poster = item.poster;
    if ((videoViewportEntered || forceLoad) && videoEl.getAttribute('src') !== item.video) {
      videoEl.src = item.video;
      videoEl.load();
      videoEl.play().catch(() => {});
    }

    if (badgeEl) badgeEl.textContent = item.badge;
    if (cadImgEl) cadImgEl.src = item.cad;
    if (specsWrap) {
      specsWrap.innerHTML = item.specs
        .map((s) => `<span class="spec-pill">${s}</span>`)
        .join('');
    }
    if (trySimBtn) {
      trySimBtn.dataset.simMission = item.simMission;
    }
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      videoViewportEntered = true;
      renderGalleryItem(Number(btn.dataset.robotGalleryIdx || 0), true);
    });
  });

  if (trySimBtn) {
    trySimBtn.addEventListener('click', () => {
      const m = trySimBtn.dataset.simMission || 'carding';
      const arena = document.getElementById('virtual-arena');
      if (arena) arena.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (window.__gloryFactory) {
        setTimeout(() => window.__gloryFactory.runPresetMission(m), 420);
      }
    });
  }

  document.querySelectorAll('.core-sim-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.simMission || 'carding';
      const arena = document.getElementById('virtual-arena');
      if (arena) arena.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (window.__gloryFactory) {
        setTimeout(() => window.__gloryFactory.runPresetMission(m), 420);
      }
    });
  });

  // Lazy-load heavy workshop video only when user scrolls near #multi-form (saves 100% first-screen cross-border bandwidth!)
  const multiFormSec = document.getElementById('multi-form');
  if ('IntersectionObserver' in window && multiFormSec) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          videoViewportEntered = true;
          renderGalleryItem(activeIdx, true);
          io.disconnect();
        }
      },
      { rootMargin: '360px 0px' }
    );
    io.observe(multiFormSec);
  } else {
    videoViewportEntered = true;
  }

  renderGalleryItem(0, false);
}

function initDualEngineSlider() {
  const slider = document.getElementById('vla-evolution-slider');
  const phaseLabel = document.getElementById('vla-phase-label');
  const descEl = document.getElementById('vla-phase-desc');
  const relVal = document.getElementById('vla-rel-val');
  const genVal = document.getElementById('vla-gen-val');

  if (!slider) return;

  const updatePhase = () => {
    const v = Number(slider.value);
    if (v < 35) {
      phaseLabel.textContent = '阶段 I · 商业首期快速交付（传统工程算法主导兜底）';
      descEl.textContent =
        '依托成熟的 SLAM 定位、运动规划与自研伺服 PID 闭环兜底，实现 99.5% 工业级稳定运行，同时在真实车间全天候采集高价值非标场景多模态数据。';
      relVal.textContent = '99.5%';
      genVal.textContent = '1.8x';
    } else if (v < 75) {
      phaseLabel.textContent = '阶段 II · 双轨并行混动（工程安全护栏 + VLA 具身推理）';
      descEl.textContent =
        '基于 400+ 纺织客户现场流转数据持续微调行业具身大模型，非标条桶位姿估计与人车混行博弈由 AI 自主推理，底层安全护栏实时校验兜底。';
      relVal.textContent = '99.7%';
      genVal.textContent = '4.5x';
    } else {
      phaseLabel.textContent = '阶段 III · 全场景端到端具身泛化（一脑驱动全工种）';
      descEl.textContent =
        '海量真实纺织工况闭环驱动 VLA（Vision-Language-Action）端到端模型收敛，跨厂区、跨机台“零规则配置”即插即用，全面拓展至接头、清洁与柔性质检。';
      relVal.textContent = '99.9%';
      genVal.textContent = '10x+';
    }
  };

  slider.addEventListener('input', updatePhase);
  updatePhase();
}

function initMesInteractiveConsole() {
  const chips = document.querySelectorAll('[data-mes-idx]');
  const titleEl = document.getElementById('mes-module-title');
  const k1 = document.getElementById('mes-kpi-1');
  const l1 = document.getElementById('mes-lbl-1');
  const k2 = document.getElementById('mes-kpi-2');
  const l2 = document.getElementById('mes-lbl-2');
  const k3 = document.getElementById('mes-kpi-3');
  const l3 = document.getElementById('mes-lbl-3');
  const bar = document.getElementById('mes-stream-bar');

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const idx = Number(chip.dataset.mesIdx || 0);
      const data = MES_MODULES_DATA[idx];
      if (!data) return;

      chips.forEach((c) => c.classList.toggle('is-active', c === chip));
      if (titleEl) titleEl.textContent = data.title;
      if (k1) k1.textContent = data.k1[0];
      if (l1) l1.textContent = data.k1[1];
      if (k2) k2.textContent = data.k2[0];
      if (l2) l2.textContent = data.k2[1];
      if (k3) k3.textContent = data.k3[0];
      if (l3) l3.textContent = data.k3[1];
      if (bar) {
        bar.innerHTML = `<span>${data.stream}</span><span>SYNC OK</span>`;
      }
    });
  });
}

/* ==========================================================================
   3D DIGITAL TWIN COMMAND ARENA BINDINGS
   ========================================================================== */
function initDigitalTwinArena() {
  const container = document.getElementById('factory-canvas-container');
  const labelsLayer = document.getElementById('twin-labels-layer');
  if (!container || !labelsLayer) return;

  const fleetListEl = document.getElementById('hud-fleet-list');
  const aiStepsEls = document.querySelectorAll('[data-ai-step]');
  const completedEl = document.getElementById('tele-completed');
  const replanEl = document.getElementById('tele-replan');
  const feedEl = document.getElementById('hud-event-feed');
  const toastEl = document.getElementById('twin-toast');
  const swarmBtn = document.getElementById('btn-toggle-swarm');
  const obstacleBtn = document.getElementById('btn-drop-obstacle');
  const clearObBtn = document.getElementById('btn-clear-obstacle');
  const soundBtn = document.getElementById('btn-toggle-sound');
  const theaterBtn = document.getElementById('btn-toggle-theater');
  const navFocusBtn = document.getElementById('nav-enter-arena');
  const stageWrapper = document.getElementById('virtual-arena');
  const dragModeBtns = document.querySelectorAll('[data-drag-mode]');
  const zoomInBtn = document.getElementById('btn-zoom-in');
  const zoomOutBtn = document.getElementById('btn-zoom-out');

  let toastTimer = null;
  const showToast = (msg, isWarn = false) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle('warn', Boolean(isWarn));
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2800);
  };

  const appendLog = ({ time, text, isWarn }) => {
    if (!feedEl) return;
    const item = document.createElement('div');
    item.className = `event-item${isWarn ? ' warn' : ''}`;
    item.innerHTML = `<span class="event-time">${time}</span>${text}`;
    feedEl.prepend(item);
    while (feedEl.children.length > 10) {
      feedEl.removeChild(feedEl.lastChild);
    }
  };

  const renderHudState = (state) => {
    if (completedEl) completedEl.textContent = String(state.completedTasks);
    if (replanEl) replanEl.textContent = String(state.replanCount);

    if (swarmBtn) {
      swarmBtn.classList.toggle('swarm-active', state.swarmAuto);
      swarmBtn.textContent = state.swarmAuto ? '● 多机协同巡航中' : '▶ 开启全场协同巡航';
    }

    if (clearObBtn) {
      clearObBtn.style.display = state.obstacleCount > 0 ? 'inline-flex' : 'none';
    }

    document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.camPreset === state.cameraMode);
    });

    dragModeBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dragMode === state.leftDragMode);
    });

    const selectedRobot = state.robots.find((r) => r.id === state.selectedRobotId) || state.robots[0];
    if (selectedRobot) {
      aiStepsEls.forEach((pill) => {
        const stNum = Number(pill.dataset.aiStep);
        pill.classList.toggle('is-lit', stNum === selectedRobot.aiStage);
      });
    }

    if (fleetListEl) {
      fleetListEl.innerHTML = state.robots
        .map((r, idx) => {
          const selectedCls = r.id === state.selectedRobotId ? ' is-selected' : '';
          const stateLabel =
            r.state === 'MOVING'
              ? '行驶中'
              : r.state === 'CLAMPING'
              ? '装载中'
              : r.state === 'UNLOADING'
              ? '精准对接'
              : '待命候单';
          const badgeCls = r.state === 'IDLE' ? '' : ' busy';
          const shortRole = idx === 0 ? '01 · 抱夹式' : idx === 1 ? '02 · 背负式' : '03 · 管纱搬运';
          return `
            <button type="button" class="fleet-card${selectedCls}" data-select-robot="${r.id}">
              <div class="fleet-card-top">
                <span class="fleet-id">${shortRole}</span>
                <span class="fleet-badge${badgeCls}">${stateLabel} · ${r.battery}%</span>
              </div>
              <div class="fleet-name">${r.name}</div>
              <div class="fleet-task-line">
                <span>${r.statusText}</span>
              </div>
            </button>
          `;
        })
        .join('');

      fleetListEl.querySelectorAll('[data-select-robot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          factory.selectRobot(btn.dataset.selectRobot);
        });
      });
    }
  };

  const factory = new VirtualTextileFactory({
    container,
    labelsLayer,
    onStateChange: renderHudState,
    onEventLog: appendLog,
    onToast: showToast,
  });
  window.__gloryFactory = factory;

  appendLog({ time: 'SYS', text: '三大主力机组已就位：抱桶智行 · 背桶智运 · 管纱智送', isWarn: false });
  appendLog({ time: 'MES', text: '梳棉机落桶位实时监测中，满桶(100%)将自动呼叫抱桶智行机器人搬运', isWarn: false });

  document.querySelectorAll('[data-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mission;
      factory.runPresetMission(m);
      document.querySelectorAll('[data-mission]').forEach((b) => b.classList.remove('is-running'));
      btn.classList.add('is-running');
      setTimeout(() => btn.classList.remove('is-running'), 2200);
    });
  });

  document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      factory.setCameraPreset(btn.dataset.camPreset);
    });
  });

  dragModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      factory.setLeftDragMode(btn.dataset.dragMode);
    });
  });

  if (zoomInBtn) zoomInBtn.addEventListener('click', () => factory.zoomStep(-1));
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => factory.zoomStep(1));

  if (obstacleBtn) {
    obstacleBtn.addEventListener('click', () => {
      factory.dropDynamicObstacle();
    });
  }
  if (clearObBtn) {
    clearObBtn.addEventListener('click', () => {
      factory.clearObstacles();
    });
  }

  if (swarmBtn) {
    swarmBtn.addEventListener('click', () => {
      factory.toggleSwarmAuto();
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      factory.sfx.enabled = !factory.sfx.enabled;
      soundBtn.textContent = factory.sfx.enabled ? '音效' : '静音';
    });
  }

  const toggleTheater = () => {
    if (!stageWrapper) return;
    const expanded = stageWrapper.classList.toggle('is-theater');
    factory.isTheater = expanded;
    if (theaterBtn) {
      theaterBtn.textContent = expanded ? '退出全屏' : '全屏';
    }
    setTimeout(() => factory.handleResize(), 60);
  };

  if (theaterBtn) theaterBtn.addEventListener('click', toggleTheater);
  if (navFocusBtn) {
    navFocusBtn.addEventListener('click', () => {
      const arena = document.getElementById('virtual-arena');
      if (arena) arena.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('按住任意机器人可直接拖向目标工位，拖拽空白场地可旋转/平移视角');
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stageWrapper && stageWrapper.classList.contains('is-theater')) {
      toggleTheater();
    }
  });
}
