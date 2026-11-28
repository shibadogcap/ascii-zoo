/* ascii-zoo.shibadogcap.com — interactive specimen gallery powered by ascii-engine + ascii-zoo. */
(function () {
  var canvas = document.getElementById("scene");
  var root = document.documentElement;
  var themeColorMeta = document.getElementById("theme-color");

  if (!canvas || !window.AsciiEngine || !window.AsciiZoo) {
    return;
  }

  var engineApi = window.AsciiEngine;
  var zooApi = window.AsciiZoo;
  if (zooApi.zooPack && typeof engineApi.registerZooPack === "function") {
    engineApi.registerZooPack(zooApi.zooPack);
  }

  var speciesList = typeof engineApi.listCharacterSpecies === "function" ? engineApi.listCharacterSpecies() : [];
  var bgList = typeof engineApi.listBackgrounds === "function" ? engineApi.listBackgrounds() : [];
  var animalMap = zooApi.animalMap || {};
  var bgMap = zooApi.backgroundMap || {};

  var speciesIds = speciesList.map(function (s) { return s.id; });
  var bgIds = bgList.map(function (b) { return b.id; });
  var speciesById = {};
  speciesList.forEach(function (s) { speciesById[s.id] = s; });

  var THEMES = [
    { id: "auto", label: "自動" },
    { id: "morning", label: "朝" },
    { id: "day", label: "昼" },
    { id: "sunset", label: "夕方" },
    { id: "night", label: "夜" },
    { id: "light", label: "淡" }
  ];
  var WEATHERS = [
    { id: "auto", label: "自動" },
    { id: "clear", label: "晴" },
    { id: "cloudy", label: "曇" },
    { id: "rain", label: "雨" },
    { id: "snow", label: "雪" }
  ];
  var STYLES = [
    { id: "full", label: "カラー" },
    { id: "shaded", label: "単色陰影" },
    { id: "silhouette", label: "シルエット" },
    { id: "skeleton", label: "骨格" }
  ];
  var BEHAVIORS = [
    { id: "auto", label: "おまかせ" },
    { id: "trot", label: "歩く" },
    { id: "zoomies", label: "走る" },
    { id: "sit", label: "座る" },
    { id: "nap", label: "居眠り" },
    { id: "sniff", label: "匂う" },
    { id: "hop", label: "跳ねる" },
    { id: "stretch", label: "伸び" }
  ];

  var ALLOWED_THEME_IDS = THEMES.map(function (t) { return t.id; });
  var ALLOWED_WEATHER_IDS = WEATHERS.map(function (w) { return w.id; });
  var ALLOWED_STYLE_IDS = STYLES.map(function (s) { return s.id; });
  var ALLOWED_BEHAVIOR_IDS = BEHAVIORS.map(function (b) { return b.id; });
  var CELL_PRESETS = [
    { id: "auto", label: "自動" },
    { id: "6", label: "6px" },
    { id: "8", label: "8px" },
    { id: "10", label: "10px" },
    { id: "13", label: "13px" }
  ];
  var ALLOWED_CELL_IDS = CELL_PRESETS.map(function (c) { return c.id; });
  var ANGLE_PRESETS = [
    { deg: 13, label: "右横" },
    { deg: 52, label: "斜め前" },
    { deg: 90, label: "正面" },
    { deg: 167, label: "左横" },
    { deg: -90, label: "後ろ" }
  ];

  function clampScale(v) {
    var n = Number(v);
    if (!Number.isFinite(n)) return 1.0;
    return Math.max(0.5, Math.min(2.6, Math.round(n * 20) / 20));
  }

  function clampAngle(v) {
    var n = Number(v);
    if (!Number.isFinite(n)) return 13;
    return Math.max(-180, Math.min(180, Math.round(n / 5) * 5));
  }

  var PRESETS = [
    {
      label: "春の和室とウサギ",
      animal: "rabbit",
      variant: "shiro",
      background: "room",
      theme: "day",
      weather: "clear",
      behavior: "hop",
      allCast: false
    },
    {
      label: "夜の和室と三毛猫",
      animal: "cat",
      variant: "mike",
      background: "room",
      theme: "night",
      weather: "clear",
      behavior: "nap",
      allCast: false
    },
    {
      label: "夕暮れ水槽の黒出目金",
      animal: "goldfish",
      variant: "demekin",
      background: "aquarium",
      theme: "sunset",
      weather: "clear",
      behavior: "trot",
      allCast: false
    },
    {
      label: "海辺のコウテイペンギン",
      animal: "penguin",
      variant: "emperor",
      background: "shore",
      theme: "day",
      weather: "clear",
      behavior: "auto",
      allCast: false
    },
    {
      label: "夕暮れのミミズク飛行",
      animal: "owl",
      variant: "mimizuku",
      background: "outdoor",
      theme: "sunset",
      weather: "clear",
      behavior: "trot",
      allCast: false
    },
    {
      label: "全員集合（海辺の入江）",
      animal: speciesIds[0] || "shiba",
      variant: null,
      background: "shore",
      theme: "sunset",
      weather: "clear",
      behavior: "auto",
      allCast: true
    }
  ];

  var params = new URLSearchParams(window.location.search);
  function pickAllowed(key, allowed) {
    var val = params.get(key);
    return val && allowed.indexOf(val) !== -1 ? val : null;
  }

  var initialAnimal =
    pickAllowed("animal", speciesIds) ||
    pickAllowed("species", speciesIds) ||
    (speciesIds.indexOf("shiba") !== -1 ? "shiba" : speciesIds[0] || "shiba");

  function validVariantFor(spId, rawVar) {
    var sp = speciesById[spId];
    if (!sp) return "aka";
    if (rawVar && sp.variants.indexOf(rawVar) !== -1) return rawVar;
    return sp.defaultVariant || sp.variants[0];
  }

  var state = {
    animal: initialAnimal,
    variant: validVariantFor(initialAnimal, params.get("variant") || params.get("coat")),
    background:
      pickAllowed("background", bgIds) ||
      (bgIds.indexOf("outdoor") !== -1 ? "outdoor" : bgIds[0] || "outdoor"),
    theme: pickAllowed("theme", ALLOWED_THEME_IDS) || "auto",
    weather: pickAllowed("weather", ALLOWED_WEATHER_IDS) || "clear",
    style: pickAllowed("style", ALLOWED_STYLE_IDS) || "full",
    behavior: pickAllowed("behavior", ALLOWED_BEHAVIOR_IDS) || "auto",
    allCast: params.get("all") === "1" || Boolean(params.get("cast")),
    still: params.get("still") === "1" || params.get("still") === "true",
    hudHidden: params.get("ui") === "0",
    scale: params.get("size") !== null ? clampScale(params.get("size")) : 1.0,
    cell: pickAllowed("cell", ALLOWED_CELL_IDS) || "auto",
    inspectOpen: params.get("inspect") === "1",
    paused: params.get("still") === "1" || params.get("still") === "true",
    studio: false,
    prevBg: null,
    prevScale: 1.0,
    angleDeg: params.get("angle") !== null ? clampAngle(params.get("angle")) : 13,
    drawerTab: null,
    advancedOpen: false
  };

  // DOM references
  var hudEl = document.getElementById("hud");
  var statusLineEl = document.getElementById("status-line");
  var chipsAnimalsEl = document.getElementById("chips-animals");
  var chipsVariantsEl = document.getElementById("chips-variants");
  var chipsBackgroundsEl = document.getElementById("chips-backgrounds");
  var chipsThemeEl = document.getElementById("chips-theme");
  var chipsWeatherEl = document.getElementById("chips-weather");
  var chipsStyleEl = document.getElementById("chips-style");
  var chipsBehaviorEl = document.getElementById("chips-behavior");
  var advPopoverEl = document.getElementById("advanced-popover");
  var inspectPopoverEl = document.getElementById("inspect-popover");
  var btnAllCastEl = document.getElementById("btn-all-cast");
  var btnInspectEl = document.getElementById("btn-inspect");
  var rangeSizeEl = document.getElementById("range-size");
  var valSizeEl = document.getElementById("val-size");
  var btnSizeResetEl = document.getElementById("btn-size-reset");
  var btnStudioEl = document.getElementById("btn-studio");
  var chipsCellEl = document.getElementById("chips-cell");
  var btnPauseEl = document.getElementById("btn-pause");
  var btnStepEl = document.getElementById("btn-step");
  var btnSaveSvgEl = document.getElementById("btn-save-svg");
  var rangeAngleEl = document.getElementById("range-angle");
  var valAngleEl = document.getElementById("val-angle");
  var chipsAnglesEl = document.getElementById("chips-angles");
  var btnCatalogEl = document.getElementById("btn-catalog");
  var btnEmbedEl = document.getElementById("btn-embed");
  var btnHideHudEl = document.getElementById("btn-hide-hud");
  var btnShowHudEl = document.getElementById("btn-show-hud");
  var btnAdvancedEl = document.getElementById("btn-advanced");
  var btnCloseDrawerEl = document.getElementById("btn-close-drawer");
  var btnTossEl = document.getElementById("btn-toss");
  var btnTossQuickEl = document.getElementById("btn-toss-quick");
  var drawerEl = document.getElementById("drawer");
  var tabCatalogEl = document.getElementById("tab-catalog");
  var tabEmbedEl = document.getElementById("tab-embed");
  var panelCatalogEl = document.getElementById("panel-catalog");
  var panelEmbedEl = document.getElementById("panel-embed");
  var presetGridEl = document.getElementById("preset-grid");
  var specimenListEl = document.getElementById("specimen-list");
  var animalCountEl = document.getElementById("animal-count");
  var codeHtmlEl = document.getElementById("code-html");
  var codeCliEl = document.getElementById("code-cli");
  var copyHtmlBtn = document.getElementById("copy-html");
  var copyCliBtn = document.getElementById("copy-cli");

  var scene = null;

  function animalLabelJa(id) {
    var spec = animalMap[id];
    return (spec && spec.label && (spec.label.ja || spec.label.en)) || id;
  }

  function variantLabelJa(spId, varId) {
    var spec = animalMap[spId];
    var v = spec && spec.variants && spec.variants[varId];
    return (v && v.label && (v.label.ja || v.label.en)) || varId;
  }

  function variantPrimaryHex(spId, varId) {
    var spec = animalMap[spId];
    var rgb = spec && spec.variants && spec.variants[varId] && spec.variants[varId].palettes && spec.variants[varId].palettes.day && spec.variants[varId].palettes.day.primary;
    if (!Array.isArray(rgb) || rgb.length !== 3) return null;
    return "rgb(" + Math.round(rgb[0]) + "," + Math.round(rgb[1]) + "," + Math.round(rgb[2]) + ")";
  }

  function bgLabelJa(id) {
    var spec = bgMap[id];
    return (spec && spec.label && (spec.label.ja || spec.label.en)) || id;
  }

  function computedActorScale() {
    var narrow = window.innerWidth < 720;
    return (narrow ? 1.48 : 1.18) * state.scale;
  }

  function computedCellHeight() {
    return state.cell === "auto" ? "auto" : Number(state.cell);
  }

  function spawnLaneForBackground(spId, defaultLane, landIdx, landCount) {
    var bgSpec = bgMap[state.background];
    var wz = bgSpec && bgSpec.space && bgSpec.space.water;
    if (!wz || wz.mode !== "front") return defaultLane;
    var aSpec = animalMap[spId] || {};
    var shoreZ = typeof wz.shoreZ === "number" ? wz.shoreZ : 0.45;
    if (aSpec.locomotion === "swim") {
      return Math.min(0.88, shoreZ + 0.28);
    }
    if (aSpec.rig && aSpec.rig.aquatic) {
      return Math.min(0.86, shoreZ + 0.14);
    }
    var minLand = 0.18;
    var maxLand = Math.max(0.24, shoreZ - 0.08);
    if (landCount <= 1) return Math.min(maxLand, 0.28);
    return minLand + ((maxLand - minLand) * (landIdx % landCount)) / (landCount - 1);
  }

  function buildCastArray() {
    var narrow = window.innerWidth < 720;
    var baseSize = computedActorScale();
    var beh = state.behavior === "auto" ? undefined : state.behavior;

    if (state.allCast) {
      var list = speciesIds.slice(0, 7);
      var n = list.length;
      var lanes = [0.22, 0.36, 0.5, 0.64, 0.78, 0.42, 0.84];
      var landIds = list.filter(function (id) {
        var aSpec = animalMap[id] || {};
        return aSpec.locomotion !== "swim" && !(aSpec.rig && aSpec.rig.aquatic);
      });
      return list.map(function (spId, idx) {
        var sp = speciesById[spId];
        var vr = spId === state.animal ? state.variant : sp.defaultVariant;
        var landIdx = Math.max(0, landIds.indexOf(spId));
        return {
          species: spId,
          variant: vr,
          size: Math.max(0.65, baseSize * (n > 4 ? 0.86 : 0.94)),
          x: (idx + 0.5) / n,
          lane: spawnLaneForBackground(spId, lanes[idx % lanes.length], landIdx, landIds.length),
          facing: idx % 2 === 0 ? 1 : -1,
          behavior: beh
        };
      });
    }

    return [
      {
        species: state.animal,
        variant: state.variant,
        size: baseSize,
        x: 0.54,
        lane: spawnLaneForBackground(state.animal, narrow ? 0.62 : 0.58, 0, 1),
        facing: 1,
        behavior: beh
      }
    ];
  }

  function syncUrl() {
    if (typeof window.history.replaceState !== "function") return;
    var next = new URLSearchParams();
    if (state.allCast) {
      next.set("all", "1");
    } else {
      next.set("animal", state.animal);
      next.set("variant", state.variant);
    }
    next.set("background", state.background);
    if (state.theme !== "auto") next.set("theme", state.theme);
    if (state.weather !== "clear") next.set("weather", state.weather);
    if (state.style !== "full") next.set("style", state.style);
    if (state.behavior !== "auto") next.set("behavior", state.behavior);
    if (Math.abs(state.scale - 1.0) > 0.01) next.set("size", state.scale.toFixed(2));
    if (state.cell !== "auto") next.set("cell", state.cell);
    if (state.inspectOpen) next.set("inspect", "1");
    if (state.hudHidden) next.set("ui", "0");
    var qs = next.toString();
    var target = qs ? window.location.pathname + "?" + qs : window.location.pathname;
    window.history.replaceState(null, "", target);
  }

  function rgbCss(c) {
    if (!c) return null;
    var r = Math.max(0, Math.min(255, Math.round(Number(c.r))));
    var g = Math.max(0, Math.min(255, Math.round(Number(c.g))));
    var b = Math.max(0, Math.min(255, Math.round(Number(c.b))));
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function syncPalette() {
    if (!scene) return;
    var bg = scene.getBackground();
    var lighting = bg && typeof bg.getLighting === "function" ? bg.getLighting() : null;
    if (lighting) {
      root.setAttribute("data-dark", lighting.isDark ? "true" : "false");
      if (typeof lighting.background === "string" && /^#[0-9a-fA-F]{6}$/.test(lighting.background)) {
        root.style.setProperty("--bg", lighting.background);
        if (themeColorMeta) themeColorMeta.setAttribute("content", lighting.background);
      }
      var ink = rgbCss(lighting.monoInk);
      var muted = rgbCss(lighting.monoMuted);
      var accent = rgbCss(lighting.monoAccent);
      if (ink) root.style.setProperty("--ink", ink);
      if (muted) root.style.setProperty("--muted", muted);
      if (accent) root.style.setProperty("--accent", accent);
    }

    var themeObj = THEMES.find(function (t) {
      var activeId = lighting ? lighting.themeId : state.theme;
      return t.id === activeId;
    });
    var themeName = themeObj ? themeObj.label : state.theme;
    var summary = state.allCast
      ? "全員集合 (" + Math.min(7, speciesIds.length) + "種) / " + bgLabelJa(state.background) + " / " + themeName
      : animalLabelJa(state.animal) + " (" + variantLabelJa(state.animal, state.variant) + ") / " + bgLabelJa(state.background) + " / " + themeName;
    if (statusLineEl) statusLineEl.textContent = summary;
  }

  function rebuildScene() {
    if (scene && typeof scene.destroy === "function") {
      scene.destroy();
    }
    scene = engineApi.mountScene(canvas, {
      species: state.animal,
      variant: state.variant,
      background: state.background,
      theme: state.theme,
      weather: state.weather,
      bgStyle: "scenic",
      characterStyle: state.style,
      cellHeight: computedCellHeight(),
      pointer: true,
      maxFps: window.innerWidth < 720 ? 30 : 60,
      contain: true,
      respectReducedMotion: true,
      still: state.still,
      cast: buildCastArray()
    });
    if (state.paused && typeof scene.pause === "function") {
      scene.pause();
    }
    if (state.angleDeg !== 13 && typeof scene.setHeadingAll === "function") {
      scene.setHeadingAll((state.angleDeg * Math.PI) / 180);
    }
    syncPalette();
  }

  function makeChip(labelText, active, onClick, swatchColor) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = active ? "chip is-active" : "chip";
    if (swatchColor) {
      var dot = document.createElement("span");
      dot.className = "chip-dot";
      dot.style.backgroundColor = swatchColor;
      btn.appendChild(dot);
    }
    btn.appendChild(document.createTextNode(labelText));
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderDock() {
    // Animals
    chipsAnimalsEl.replaceChildren();
    speciesIds.forEach(function (id) {
      chipsAnimalsEl.appendChild(
        makeChip(animalLabelJa(id), !state.allCast && state.animal === id, function () {
          state.allCast = false;
          state.animal = id;
          state.variant = validVariantFor(id, null);
          refreshAll(true);
        })
      );
    });

    // Variants for selected animal
    chipsVariantsEl.replaceChildren();
    var sp = speciesById[state.animal];
    var vars = (sp && sp.variants) || [];
    vars.forEach(function (vr) {
      chipsVariantsEl.appendChild(
        makeChip(
          variantLabelJa(state.animal, vr),
          !state.allCast && state.variant === vr,
          function () {
            state.allCast = false;
            state.variant = vr;
            refreshAll(true);
          },
          variantPrimaryHex(state.animal, vr)
        )
      );
    });

    // Backgrounds
    chipsBackgroundsEl.replaceChildren();
    bgIds.forEach(function (bgId) {
      chipsBackgroundsEl.appendChild(
        makeChip(bgLabelJa(bgId), state.background === bgId, function () {
          state.background = bgId;
          refreshAll(true);
        })
      );
    });

    // Advanced strips
    chipsThemeEl.replaceChildren();
    THEMES.forEach(function (t) {
      chipsThemeEl.appendChild(
        makeChip(t.label, state.theme === t.id, function () {
          state.theme = t.id;
          refreshAll(true);
        })
      );
    });

    chipsWeatherEl.replaceChildren();
    WEATHERS.forEach(function (w) {
      chipsWeatherEl.appendChild(
        makeChip(w.label, state.weather === w.id, function () {
          state.weather = w.id;
          refreshAll(true);
        })
      );
    });

    chipsStyleEl.replaceChildren();
    STYLES.forEach(function (st) {
      chipsStyleEl.appendChild(
        makeChip(st.label, state.style === st.id, function () {
          state.style = st.id;
          refreshAll(true);
        })
      );
    });

    chipsBehaviorEl.replaceChildren();
    BEHAVIORS.forEach(function (bh) {
      chipsBehaviorEl.appendChild(
        makeChip(bh.label, state.behavior === bh.id, function () {
          state.behavior = bh.id;
          refreshAll(true);
        })
      );
    });

    btnAllCastEl.setAttribute("aria-pressed", state.allCast ? "true" : "false");
    btnAdvancedEl.setAttribute("aria-expanded", state.advancedOpen ? "true" : "false");
    advPopoverEl.classList.toggle("is-hidden", !state.advancedOpen);

    if (btnInspectEl) btnInspectEl.setAttribute("aria-expanded", state.inspectOpen ? "true" : "false");
    if (inspectPopoverEl) inspectPopoverEl.classList.toggle("is-hidden", !state.inspectOpen);
    if (rangeSizeEl) rangeSizeEl.value = state.scale.toFixed(2);
    if (valSizeEl) valSizeEl.textContent = state.scale.toFixed(2) + "x";
    if (btnStudioEl) {
      btnStudioEl.setAttribute("aria-pressed", state.studio ? "true" : "false");
      btnStudioEl.classList.toggle("is-active", state.studio);
    }
    if (btnPauseEl) {
      btnPauseEl.setAttribute("aria-pressed", state.paused ? "true" : "false");
      btnPauseEl.classList.toggle("is-active", state.paused);
      btnPauseEl.textContent = state.paused ? "再開" : "一時停止";
    }
    if (rangeAngleEl) rangeAngleEl.value = String(state.angleDeg);
    if (valAngleEl) valAngleEl.textContent = state.angleDeg + "°";

    if (chipsCellEl) {
      chipsCellEl.replaceChildren();
      CELL_PRESETS.forEach(function (cp) {
        chipsCellEl.appendChild(
          makeChip(cp.label, state.cell === cp.id, function () {
            state.cell = cp.id;
            if (scene && typeof scene.setCellHeight === "function") {
              scene.setCellHeight(computedCellHeight());
            }
            refreshAll(false);
          })
        );
      });
    }

    if (chipsAnglesEl) {
      chipsAnglesEl.replaceChildren();
      ANGLE_PRESETS.forEach(function (ap) {
        chipsAnglesEl.appendChild(
          makeChip(ap.label, Math.abs(state.angleDeg - ap.deg) <= 3, function () {
            state.angleDeg = ap.deg;
            if (scene && typeof scene.setHeadingAll === "function") {
              scene.setHeadingAll((ap.deg * Math.PI) / 180);
            }
            refreshAll(false);
          })
        );
      });
    }
  }

  function renderCatalog() {
    if (animalCountEl) animalCountEl.textContent = String(speciesIds.length);
    presetGridEl.replaceChildren();
    PRESETS.forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.textContent = p.label;
      btn.addEventListener("click", function () {
        state.allCast = Boolean(p.allCast);
        state.animal = speciesById[p.animal] ? p.animal : (speciesIds[0] || "shiba");
        state.variant = validVariantFor(state.animal, p.variant);
        state.background = bgIds.indexOf(p.background) !== -1 ? p.background : bgIds[0];
        state.theme = p.theme;
        state.weather = p.weather;
        state.behavior = p.behavior;
        refreshAll(true);
      });
      presetGridEl.appendChild(btn);
    });

    specimenListEl.replaceChildren();
    speciesList.forEach(function (sp) {
      var raw = animalMap[sp.id] || {};
      var card = document.createElement("div");
      card.className = "specimen-card";

      var head = document.createElement("div");
      head.className = "specimen-head";
      var title = document.createElement("span");
      title.className = "specimen-title";
      title.textContent = animalLabelJa(sp.id) + " (" + sp.id + ")";
      var meta = document.createElement("span");
      meta.className = "specimen-meta";
      meta.textContent = raw.locomotion || sp.locomotion || "quadruped";
      head.appendChild(title);
      head.appendChild(meta);
      card.appendChild(head);

      if (raw.description) {
        var desc = document.createElement("p");
        desc.className = "specimen-desc";
        desc.textContent = raw.description;
        card.appendChild(desc);
      }

      var vRow = document.createElement("div");
      vRow.className = "specimen-variants";
      (sp.variants || []).forEach(function (vr) {
        var isCurrent = !state.allCast && state.animal === sp.id && state.variant === vr;
        vRow.appendChild(
          makeChip(
            variantLabelJa(sp.id, vr),
            isCurrent,
            function () {
              state.allCast = false;
              state.animal = sp.id;
              state.variant = vr;
              refreshAll(true);
            },
            variantPrimaryHex(sp.id, vr)
          )
        );
      });
      card.appendChild(vRow);
      specimenListEl.appendChild(card);
    });
  }

  function renderSnippets() {
    var htmlLines = [
      '<script src="https://ascii-zoo.shibadogcap.com/assets/ascii-engine.iife.js" defer><\/script>',
      '<script src="https://ascii-zoo.shibadogcap.com/assets/ascii-zoo.iife.js" defer><\/script>',
      "<ascii-scene",
      '  species="' + state.animal + '"',
      '  variant="' + state.variant + '"',
      '  background="' + state.background + '"',
      '  theme="' + state.theme + '"',
      '  weather="' + state.weather + '"',
      '  style="width:100%;height:320px;display:block"',
      "></ascii-scene>"
    ];
    codeHtmlEl.textContent = htmlLines.join("\n");

    var cliArgs = [
      "ascii-engine",
      "--zoo=/data/ascii-zoo",
      state.allCast
        ? "--cast=" + speciesIds.slice(0, 7).map(function (id) { return id + ":" + speciesById[id].defaultVariant; }).join(",")
        : "--animal=" + state.animal + " --variant=" + state.variant,
      "--background=" + state.background,
      "--theme=" + state.theme,
      "--weather=" + state.weather
    ];
    if (state.behavior !== "auto") cliArgs.push("--behavior=" + state.behavior);
    if (Math.abs(state.scale - 1.0) > 0.01) cliArgs.push("--size=" + computedActorScale().toFixed(2));
    codeCliEl.textContent = cliArgs.join(" ");
  }

  function renderDrawerState() {
    var open = state.drawerTab !== null;
    drawerEl.setAttribute("aria-hidden", open ? "false" : "true");
    btnCatalogEl.setAttribute("aria-expanded", state.drawerTab === "catalog" ? "true" : "false");
    btnEmbedEl.setAttribute("aria-expanded", state.drawerTab === "embed" ? "true" : "false");
    tabCatalogEl.classList.toggle("is-active", state.drawerTab === "catalog");
    tabEmbedEl.classList.toggle("is-active", state.drawerTab === "embed");
    tabCatalogEl.setAttribute("aria-selected", state.drawerTab === "catalog" ? "true" : "false");
    tabEmbedEl.setAttribute("aria-selected", state.drawerTab === "embed" ? "true" : "false");
    panelCatalogEl.classList.toggle("is-hidden", state.drawerTab !== "catalog");
    panelEmbedEl.classList.toggle("is-hidden", state.drawerTab !== "embed");

    hudEl.classList.toggle("is-hidden", state.hudHidden);
    btnShowHudEl.classList.toggle("is-hidden", !state.hudHidden);
  }

  function refreshAll(needsRemount) {
    renderDock();
    renderCatalog();
    renderSnippets();
    renderDrawerState();
    syncUrl();
    if (needsRemount) rebuildScene();
    else syncPalette();
  }

  function wireCopyButton(btn, targetCodeEl, originalLabel) {
    btn.addEventListener("click", function () {
      var text = targetCodeEl.textContent || "";
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") return;
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = "コピーしました";
        window.setTimeout(function () {
          btn.textContent = originalLabel;
        }, 1600);
      });
    });
  }

  btnAllCastEl.addEventListener("click", function () {
    state.allCast = !state.allCast;
    refreshAll(true);
  });

  btnCatalogEl.addEventListener("click", function () {
    state.drawerTab = state.drawerTab === "catalog" ? null : "catalog";
    refreshAll(false);
  });

  btnEmbedEl.addEventListener("click", function () {
    state.drawerTab = state.drawerTab === "embed" ? null : "embed";
    refreshAll(false);
  });

  tabCatalogEl.addEventListener("click", function () {
    state.drawerTab = "catalog";
    refreshAll(false);
  });

  tabEmbedEl.addEventListener("click", function () {
    state.drawerTab = "embed";
    refreshAll(false);
  });

  btnCloseDrawerEl.addEventListener("click", function () {
    state.drawerTab = null;
    refreshAll(false);
  });

  btnAdvancedEl.addEventListener("click", function () {
    state.advancedOpen = !state.advancedOpen;
    refreshAll(false);
  });

  if (btnInspectEl) {
    btnInspectEl.addEventListener("click", function () {
      state.inspectOpen = !state.inspectOpen;
      refreshAll(false);
    });
  }

  if (rangeSizeEl) {
    rangeSizeEl.addEventListener("input", function () {
      state.scale = clampScale(rangeSizeEl.value);
      if (valSizeEl) valSizeEl.textContent = state.scale.toFixed(2) + "x";
      if (scene && typeof scene.setActorScaleAll === "function") {
        var factor = state.allCast ? (speciesIds.length > 4 ? 0.86 : 0.94) : 1.0;
        scene.setActorScaleAll(Math.max(0.5, computedActorScale() * factor));
      }
      renderSnippets();
    });
    rangeSizeEl.addEventListener("change", function () {
      syncUrl();
    });
  }

  if (btnSizeResetEl) {
    btnSizeResetEl.addEventListener("click", function () {
      state.scale = 1.0;
      if (scene && typeof scene.setActorScaleAll === "function") {
        var factor = state.allCast ? (speciesIds.length > 4 ? 0.86 : 0.94) : 1.0;
        scene.setActorScaleAll(computedActorScale() * factor);
      }
      refreshAll(false);
    });
  }

  if (btnStudioEl) {
    btnStudioEl.addEventListener("click", function () {
      if (!state.studio) {
        state.prevBg = state.background;
        state.prevScale = state.scale;
        state.studio = true;
        if (bgIds.indexOf("blank") !== -1) state.background = "blank";
        state.scale = 1.8;
      } else {
        state.studio = false;
        state.background = state.prevBg || (bgIds.indexOf("outdoor") !== -1 ? "outdoor" : bgIds[0]);
        state.scale = state.prevScale || 1.0;
      }
      refreshAll(true);
    });
  }

  if (btnPauseEl) {
    btnPauseEl.addEventListener("click", function () {
      state.paused = !state.paused;
      if (scene) {
        if (state.paused && typeof scene.pause === "function") scene.pause();
        else if (!state.paused && typeof scene.resume === "function") scene.resume();
      }
      refreshAll(false);
    });
  }

  if (btnStepEl) {
    btnStepEl.addEventListener("click", function () {
      if (!state.paused) {
        state.paused = true;
        if (scene && typeof scene.pause === "function") scene.pause();
      }
      if (scene && typeof scene.stepOnce === "function") scene.stepOnce(1 / 15);
      refreshAll(false);
    });
  }

  if (rangeAngleEl) {
    rangeAngleEl.addEventListener("input", function () {
      state.angleDeg = clampAngle(rangeAngleEl.value);
      if (valAngleEl) valAngleEl.textContent = state.angleDeg + "°";
      if (scene && typeof scene.setHeadingAll === "function") {
        scene.setHeadingAll((state.angleDeg * Math.PI) / 180);
      }
    });
  }

  if (btnSaveSvgEl) {
    btnSaveSvgEl.addEventListener("click", function () {
      if (!scene || typeof scene.toSvg !== "function") return;
      var title = animalLabelJa(state.animal) + " (" + variantLabelJa(state.animal, state.variant) + ")";
      var svgText = scene.toSvg({ fontSize: 13, title: title });
      var blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "ascii-zoo-" + state.animal + "-" + state.variant + ".svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    });
  }

  btnHideHudEl.addEventListener("click", function () {
    state.hudHidden = true;
    refreshAll(false);
  });

  btnShowHudEl.addEventListener("click", function () {
    state.hudHidden = false;
    refreshAll(false);
  });

  function tossAction() {
    if (scene && typeof scene.tossBall === "function") {
      scene.tossBall(0.35 + Math.random() * 0.3, 0.45 + Math.random() * 0.25);
    }
  }
  btnTossEl.addEventListener("click", tossAction);
  btnTossQuickEl.addEventListener("click", tossAction);

  wireCopyButton(copyHtmlBtn, codeHtmlEl, "HTML をコピー");
  wireCopyButton(copyCliBtn, codeCliEl, "コマンドをコピー");

  window.addEventListener("keydown", function (ev) {
    if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var k = ev.key;
    if (k >= "1" && k <= "9") {
      var idx = Number(k) - 1;
      if (idx < speciesIds.length) {
        state.allCast = false;
        state.animal = speciesIds[idx];
        state.variant = validVariantFor(state.animal, null);
        refreshAll(true);
      }
    } else if (k === "b" || k === "B") {
      var curB = bgIds.indexOf(state.background);
      state.background = bgIds[(curB + 1) % bgIds.length];
      refreshAll(true);
    } else if (k === "t" || k === "T") {
      var curT = ALLOWED_THEME_IDS.indexOf(state.theme);
      state.theme = ALLOWED_THEME_IDS[(curT + 1) % ALLOWED_THEME_IDS.length];
      refreshAll(true);
    } else if (k === "w" || k === "W") {
      var curW = ALLOWED_WEATHER_IDS.indexOf(state.weather);
      state.weather = ALLOWED_WEATHER_IDS[(curW + 1) % ALLOWED_WEATHER_IDS.length];
      refreshAll(true);
    } else if (k === "p" || k === "P") {
      state.paused = !state.paused;
      if (scene) {
        if (state.paused && typeof scene.pause === "function") scene.pause();
        else if (!state.paused && typeof scene.resume === "function") scene.resume();
      }
      refreshAll(false);
    } else if (k === "i" || k === "I") {
      state.inspectOpen = !state.inspectOpen;
      refreshAll(false);
    } else if (k === "h" || k === "H") {
      state.hudHidden = !state.hudHidden;
      refreshAll(false);
    } else if (k === " ") {
      ev.preventDefault();
      tossAction();
    } else if (k === "Escape" && state.drawerTab !== null) {
      state.drawerTab = null;
      refreshAll(false);
    }
  });

  refreshAll(true);
  window.setInterval(syncPalette, 15000);
})();
