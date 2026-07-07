(function () {
  "use strict";

  var STORAGE_KEY = "habitTrackerData";
  var THEME_KEY = "habitTrackerTheme";
  var DOW_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  var THEME_PRESETS = [
    { id: "default", label: "Midnight", dots: ["#0f1524", "#171f33", "#22d3a8"] },
    { id: "ocean", label: "Ocean", dots: ["#003135", "#024950", "#0fa4af"] },
    { id: "sunset", label: "Sunset", dots: ["#1a1023", "#2a1633", "#ff7849"] },
    { id: "forest", label: "Forest", dots: ["#0d1b12", "#14261a", "#4caf6d"] },
    { id: "slate", label: "Slate", dots: ["#14161a", "#1c1f26", "#6c8cff"] },
    { id: "light", label: "Light", dots: ["#eef1f8", "#ffffff", "#1aa37a"] }
  ];
  var MAX_BG_DIMENSION = 1600;

  /* ---------- State ---------- */
  var data = loadData();
  var viewDate = new Date(); // day is irrelevant, only year/month used
  viewDate.setDate(1);
  var editingHabitId = null;
  var charts = { daily: null, weekly: null, donut: null };
  var theme = loadTheme();

  /* ---------- Persistence ---------- */
  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore corrupt data */ }
    return { habits: [], checks: {} };
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function loadTheme() {
    try {
      var raw = localStorage.getItem(THEME_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore corrupt data */ }
    return { palette: "default", bgImage: null };
  }

  function saveTheme() {
    localStorage.setItem(THEME_KEY, JSON.stringify(theme));
  }

  function uid() {
    return "h_" + Math.random().toString(36).slice(2, 10);
  }

  /* ---------- Date helpers ---------- */
  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toISODate(year, month, day) {
    var m = String(month + 1).padStart(2, "0");
    var d = String(day).padStart(2, "0");
    return year + "-" + m + "-" + d;
  }

  function isToday(year, month, day) {
    var t = new Date();
    return t.getFullYear() === year && t.getMonth() === month && t.getDate() === day;
  }

  /* ---------- DOM refs ---------- */
  var el = {
    monthLabel: document.getElementById("monthLabel"),
    prevMonth: document.getElementById("prevMonth"),
    nextMonth: document.getElementById("nextMonth"),
    addHabitBtn: document.getElementById("addHabitBtn"),
    gridHead: document.querySelector("#habitGrid thead"),
    gridBody: document.querySelector("#habitGrid tbody"),
    emptyState: document.getElementById("emptyState"),
    kpiGoal: document.getElementById("kpiGoal"),
    kpiCompleted: document.getElementById("kpiCompleted"),
    kpiLeft: document.getElementById("kpiLeft"),
    overallPct: document.getElementById("overallPct"),
    analysisBody: document.getElementById("analysisBody"),
    topHabitsList: document.getElementById("topHabitsList"),
    modal: document.getElementById("habitModal"),
    modalTitle: document.getElementById("modalTitle"),
    habitIconInput: document.getElementById("habitIconInput"),
    habitNameInput: document.getElementById("habitNameInput"),
    saveHabitBtn: document.getElementById("saveHabitBtn"),
    cancelHabitBtn: document.getElementById("cancelHabitBtn"),
    deleteHabitBtn: document.getElementById("deleteHabitBtn"),
    emojiToggleBtn: document.getElementById("emojiToggleBtn"),
    emojiPicker: document.getElementById("emojiPicker"),
    emojiGrid: document.getElementById("emojiGrid"),
    emojiSearchInput: document.getElementById("emojiSearchInput"),
    bgLayer: document.getElementById("bgLayer"),
    themeBtn: document.getElementById("themeBtn"),
    themeModal: document.getElementById("themeModal"),
    closeThemeBtn: document.getElementById("closeThemeBtn"),
    paletteGrid: document.getElementById("paletteGrid"),
    bgNoneBtn: document.getElementById("bgNoneBtn"),
    bgPreviewWrap: document.getElementById("bgPreviewWrap"),
    bgPreviewImg: document.getElementById("bgPreviewImg"),
    bgUploadBtn: document.getElementById("bgUploadBtn"),
    bgFileInput: document.getElementById("bgFileInput")
  };

  /* ---------- Emoji picker ---------- */
  var EMOJI_DATA = [
    { g: "Fitness & Health", items: [
      ["💪", "gym workout muscle strength fitness"],
      ["🏋️", "gym weights lifting workout"],
      ["🏃", "run running cardio jog"],
      ["🚴", "cycling bike ride"],
      ["🧘", "yoga meditate mindfulness stretch"],
      ["🤸", "stretch flexibility gymnastics"],
      ["🚶", "walk walking steps"],
      ["🏊", "swim swimming"],
      ["⚽", "soccer football sport"],
      ["🏀", "basketball sport"],
      ["🎾", "tennis sport"],
      ["🚿", "shower cold shower hygiene"],
      ["🦵", "legs stretch"],
      ["❤️", "heart health cardio"],
      ["🥗", "salad healthy eating diet"],
      ["🩹", "recovery injury health"]
    ]},
    { g: "Food & Drink", items: [
      ["🍎", "apple fruit healthy eating"],
      ["🥑", "avocado healthy food"],
      ["🥦", "broccoli vegetable healthy"],
      ["🍳", "cooking breakfast eggs"],
      ["🥤", "water hydrate drink"],
      ["☕", "coffee caffeine morning"],
      ["🍵", "tea drink"],
      ["🚱", "no water avoid drink"],
      ["🍺", "beer alcohol no alcohol"],
      ["🍷", "wine alcohol no alcohol"],
      ["🚭", "no smoking quit smoking"],
      ["🍫", "chocolate sweets sugar no sugar"],
      ["🍔", "junk food fast food no junk food"]
    ]},
    { g: "Productivity & Work", items: [
      ["💼", "work job office"],
      ["📈", "growth progress goals"],
      ["📝", "notes writing journal planning"],
      ["🗓️", "calendar planning day planning schedule"],
      ["⏰", "alarm wake up early morning"],
      ["⏱️", "timer time management focus"],
      ["✅", "done task checklist complete"],
      ["📌", "pin reminder task"],
      ["💻", "computer work coding project"],
      ["🖊️", "write pen journal"],
      ["📚", "study learning reading books"],
      ["🎯", "goal target focus project"],
      ["🧾", "budget finance planning"],
      ["📊", "analytics stats data"],
      ["🗂️", "organize files planning"]
    ]},
    { g: "Mindfulness & Sleep", items: [
      ["🛌", "sleep rest bed"],
      ["😴", "sleep tired rest early bed"],
      ["🌙", "night sleep evening"],
      ["🌅", "morning sunrise wake up early"],
      ["🕯️", "calm relax meditation"],
      ["🧠", "mind mental focus brain"],
      ["📿", "meditation prayer mindfulness"],
      ["🙏", "gratitude prayer mindfulness"],
      ["🌿", "detox nature calm wellness"]
    ]},
    { g: "Learning & Creativity", items: [
      ["📖", "reading book learning"],
      ["🎨", "art creativity painting"],
      ["🎸", "guitar music instrument skill"],
      ["🎹", "piano music instrument skill"],
      ["🖌️", "paint art creativity"],
      ["🧩", "puzzle skill practice"],
      ["🔬", "science study research"],
      ["🌐", "language learning online course"],
      ["💡", "idea learning creativity"],
      ["🗣️", "speaking language practice"]
    ]},
    { g: "Home & Chores", items: [
      ["🧹", "clean cleaning chores"],
      ["🧺", "laundry chores"],
      ["🧽", "clean dishes chores"],
      ["🛏️", "make bed morning routine"],
      ["🪴", "plant care home"],
      ["🧼", "hygiene clean wash"],
      ["🗑️", "declutter trash chores"]
    ]},
    { g: "Money & Goals", items: [
      ["💰", "money savings finance"],
      ["💵", "budget money savings"],
      ["🏦", "bank savings finance"],
      ["🏆", "achievement win goal"],
      ["🥇", "achievement first place goal"],
      ["🚀", "growth progress launch goal"]
    ]},
    { g: "Digital Detox", items: [
      ["📵", "no phone social media detox"],
      ["🚫", "avoid no stop habit"],
      ["🛑", "stop avoid quit habit"]
    ]},
    { g: "Nature & Misc", items: [
      ["🌞", "sun outdoors morning"],
      ["🌧️", "weather outdoors"],
      ["🌈", "positivity mood"],
      ["🌊", "calm nature swim"],
      ["🌲", "outdoors nature walk"],
      ["⛰️", "hike outdoors nature"],
      ["🐾", "pet care animal"],
      ["🙌", "celebrate win done"],
      ["🔥", "streak motivation habit"],
      ["✨", "improve self improvement"]
    ]}
  ];

  function buildEmojiGrid(filterText) {
    var filter = (filterText || "").trim().toLowerCase();
    el.emojiGrid.innerHTML = "";
    var anyResult = false;

    EMOJI_DATA.forEach(function (group) {
      var matches = group.items.filter(function (item) {
        if (!filter) return true;
        return item[1].indexOf(filter) !== -1 || item[0] === filter;
      });
      if (!matches.length) return;
      anyResult = true;

      var label = document.createElement("div");
      label.className = "emoji-group-label";
      label.textContent = group.g;
      el.emojiGrid.appendChild(label);

      var itemsWrap = document.createElement("div");
      itemsWrap.className = "emoji-group-items";
      matches.forEach(function (item) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "emoji-item";
        btn.textContent = item[0];
        btn.title = item[1].split(" ")[0];
        btn.addEventListener("click", function () {
          el.habitIconInput.value = item[0];
          closeEmojiPicker();
        });
        itemsWrap.appendChild(btn);
      });
      el.emojiGrid.appendChild(itemsWrap);
    });

    if (!anyResult) {
      var empty = document.createElement("div");
      empty.className = "emoji-no-results";
      empty.textContent = "No emoji found";
      el.emojiGrid.appendChild(empty);
    }
  }

  function openEmojiPicker() {
    el.emojiSearchInput.value = "";
    buildEmojiGrid("");
    el.emojiPicker.hidden = false;
    el.emojiSearchInput.focus();
  }

  function closeEmojiPicker() {
    el.emojiPicker.hidden = true;
  }

  function toggleEmojiPicker() {
    if (el.emojiPicker.hidden) openEmojiPicker(); else closeEmojiPicker();
  }

  el.emojiToggleBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    toggleEmojiPicker();
  });
  el.habitIconInput.addEventListener("click", function (e) {
    e.stopPropagation();
    toggleEmojiPicker();
  });
  el.emojiSearchInput.addEventListener("input", function () {
    buildEmojiGrid(el.emojiSearchInput.value);
  });
  el.emojiPicker.addEventListener("click", function (e) { e.stopPropagation(); });
  document.addEventListener("click", function () { closeEmojiPicker(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeEmojiPicker();
  });

  /* ---------- Theme ---------- */
  function applyTheme() {
    if (theme.palette && theme.palette !== "default") {
      document.documentElement.setAttribute("data-theme", theme.palette);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    if (theme.bgImage) {
      document.body.classList.add("has-bg-image");
      el.bgLayer.style.backgroundImage =
        "linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url('" + theme.bgImage + "')";
    } else {
      document.body.classList.remove("has-bg-image");
      el.bgLayer.style.backgroundImage = "none";
    }
  }

  function renderPaletteGrid() {
    el.paletteGrid.innerHTML = "";
    THEME_PRESETS.forEach(function (preset) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "palette-swatch" + (theme.palette === preset.id ? " selected" : "");
      var dotsHtml = preset.dots.map(function (c) {
        return '<span style="background:' + c + '"></span>';
      }).join("");
      btn.innerHTML = '<span class="palette-dots">' + dotsHtml + '</span><span class="palette-swatch-label">' + preset.label + '</span>';
      btn.addEventListener("click", function () {
        theme.palette = preset.id;
        saveTheme();
        applyTheme();
        renderPaletteGrid();
      });
      el.paletteGrid.appendChild(btn);
    });
  }

  function renderBgPreview() {
    if (theme.bgImage) {
      el.bgPreviewImg.src = theme.bgImage;
      el.bgPreviewWrap.hidden = false;
    } else {
      el.bgPreviewWrap.hidden = true;
    }
  }

  function openThemeModal() {
    renderPaletteGrid();
    renderBgPreview();
    el.themeModal.hidden = false;
  }

  function closeThemeModal() {
    el.themeModal.hidden = true;
  }

  el.themeBtn.addEventListener("click", openThemeModal);
  el.closeThemeBtn.addEventListener("click", closeThemeModal);
  el.themeModal.addEventListener("click", function (e) {
    if (e.target === el.themeModal) closeThemeModal();
  });

  el.bgNoneBtn.addEventListener("click", function () {
    theme.bgImage = null;
    saveTheme();
    applyTheme();
    renderBgPreview();
  });

  el.bgUploadBtn.addEventListener("click", function () {
    el.bgFileInput.click();
  });

  el.bgFileInput.addEventListener("change", function () {
    var file = el.bgFileInput.files && el.bgFileInput.files[0];
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_BG_DIMENSION / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        theme.bgImage = canvas.toDataURL("image/jpeg", 0.82);
        saveTheme();
        applyTheme();
        renderBgPreview();
        el.bgFileInput.value = "";
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  /* ---------- Modal ---------- */
  function openModal(habit) {
    editingHabitId = habit ? habit.id : null;
    el.modalTitle.textContent = habit ? "Edit Habit" : "Add Habit";
    el.habitIconInput.value = habit ? habit.icon : "";
    el.habitNameInput.value = habit ? habit.name : "";
    el.deleteHabitBtn.hidden = !habit;
    el.modal.hidden = false;
    el.habitNameInput.focus();
  }

  function closeModal() {
    el.modal.hidden = true;
    editingHabitId = null;
    closeEmojiPicker();
  }

  el.addHabitBtn.addEventListener("click", function () { openModal(null); });
  el.cancelHabitBtn.addEventListener("click", closeModal);
  el.modal.addEventListener("click", function (e) {
    if (e.target === el.modal) closeModal();
  });

  el.saveHabitBtn.addEventListener("click", function () {
    var name = el.habitNameInput.value.trim();
    if (!name) { el.habitNameInput.focus(); return; }
    var icon = el.habitIconInput.value.trim() || "✅";

    if (editingHabitId) {
      var habit = data.habits.find(function (h) { return h.id === editingHabitId; });
      if (habit) { habit.name = name; habit.icon = icon; }
    } else {
      data.habits.push({ id: uid(), name: name, icon: icon });
    }
    saveData();
    closeModal();
    render();
  });

  el.deleteHabitBtn.addEventListener("click", function () {
    if (!editingHabitId) return;
    data.habits = data.habits.filter(function (h) { return h.id !== editingHabitId; });
    delete data.checks[editingHabitId];
    saveData();
    closeModal();
    render();
  });

  /* ---------- Month navigation ---------- */
  el.prevMonth.addEventListener("click", function () {
    viewDate.setMonth(viewDate.getMonth() - 1);
    render();
  });
  el.nextMonth.addEventListener("click", function () {
    viewDate.setMonth(viewDate.getMonth() + 1);
    render();
  });

  /* ---------- Toggle a check ---------- */
  function toggleCheck(habitId, iso) {
    if (!data.checks[habitId]) data.checks[habitId] = {};
    data.checks[habitId][iso] = !data.checks[habitId][iso];
    if (!data.checks[habitId][iso]) delete data.checks[habitId][iso];
    saveData();
    render();
  }

  /* ---------- Rendering ---------- */
  function render() {
    var year = viewDate.getFullYear();
    var month = viewDate.getMonth();
    var totalDays = daysInMonth(year, month);

    el.monthLabel.textContent = viewDate.toLocaleString(undefined, { month: "long", year: "numeric" });

    renderGrid(year, month, totalDays);
    var stats = computeStats(year, month, totalDays);
    renderKpis(stats);
    renderCharts(stats);
    renderAnalysis(stats);
    renderTopHabits(stats);
  }

  function renderGrid(year, month, totalDays) {
    el.emptyState.hidden = data.habits.length > 0;
    document.getElementById("habitGrid").style.display = data.habits.length ? "" : "none";

    // Header row
    var headRow = document.createElement("tr");
    var corner = document.createElement("th");
    corner.className = "habit-col-header";
    corner.textContent = "Habit";
    headRow.appendChild(corner);

    for (var d = 1; d <= totalDays; d++) {
      var dow = new Date(year, month, d).getDay();
      var th = document.createElement("th");
      th.className = "day-col-header" + ((d - 1) % 7 === 0 ? " week-start" : "");
      th.innerHTML = '<span class="dow">' + DOW_LABELS[dow] + '</span><span class="dom">' + d + '</span>';
      headRow.appendChild(th);
    }
    el.gridHead.innerHTML = "";
    el.gridHead.appendChild(headRow);

    // Body rows
    el.gridBody.innerHTML = "";
    data.habits.forEach(function (habit) {
      var row = document.createElement("tr");

      var nameCell = document.createElement("td");
      nameCell.className = "habit-name-cell";
      var wrap = document.createElement("div");
      wrap.className = "habit-row-label";
      wrap.innerHTML = '<span class="habit-row-icon">' + habit.icon + '</span><span class="habit-row-name">' + escapeHtml(habit.name) + '</span>';
      var editBtn = document.createElement("span");
      editBtn.className = "habit-edit-btn";
      editBtn.textContent = "✎";
      editBtn.title = "Edit habit";
      editBtn.style.cursor = "pointer";
      editBtn.addEventListener("click", function () { openModal(habit); });
      wrap.appendChild(editBtn);
      nameCell.appendChild(wrap);
      row.appendChild(nameCell);

      for (var d = 1; d <= totalDays; d++) {
        var iso = toISODate(year, month, d);
        var td = document.createElement("td");
        td.className = "day-cell" + (isToday(year, month, d) ? " today" : "") + ((d - 1) % 7 === 0 ? " week-start" : "");
        var box = document.createElement("span");
        var checked = !!(data.checks[habit.id] && data.checks[habit.id][iso]);
        box.className = "check-box" + (checked ? " checked" : "");
        box.addEventListener("click", (function (habitId, isoDate) {
          return function () { toggleCheck(habitId, isoDate); };
        })(habit.id, iso));
        td.appendChild(box);
        row.appendChild(td);
      }
      el.gridBody.appendChild(row);
    });
  }

  function escapeHtml(str) {
    var d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  /* ---------- Stats ---------- */
  function computeStats(year, month, totalDays) {
    var habits = data.habits;
    var dailyPct = [];
    for (var d = 1; d <= totalDays; d++) {
      var iso = toISODate(year, month, d);
      var count = 0;
      habits.forEach(function (h) {
        if (data.checks[h.id] && data.checks[h.id][iso]) count++;
      });
      dailyPct.push(habits.length ? Math.round((count / habits.length) * 100) : 0);
    }

    var weeks = [];
    for (var i = 0; i < dailyPct.length; i += 7) {
      var slice = dailyPct.slice(i, i + 7);
      var avg = slice.length ? Math.round(slice.reduce(function (a, b) { return a + b; }, 0) / slice.length) : 0;
      weeks.push(avg);
    }

    var perHabit = habits.map(function (h) {
      var actual = 0;
      for (var d2 = 1; d2 <= totalDays; d2++) {
        var iso2 = toISODate(year, month, d2);
        if (data.checks[h.id] && data.checks[h.id][iso2]) actual++;
      }
      var goal = totalDays;
      var left = goal - actual;
      var pct = goal ? Math.round((actual / goal) * 100) : 0;
      return { habit: h, goal: goal, actual: actual, left: left, pct: pct };
    });

    var goalTotal = habits.length * totalDays;
    var completedTotal = perHabit.reduce(function (sum, r) { return sum + r.actual; }, 0);
    var leftTotal = goalTotal - completedTotal;
    var overallPct = goalTotal ? Math.round((completedTotal / goalTotal) * 100) : 0;

    return {
      totalDays: totalDays,
      dailyPct: dailyPct,
      weeks: weeks,
      perHabit: perHabit,
      goalTotal: goalTotal,
      completedTotal: completedTotal,
      leftTotal: leftTotal,
      overallPct: overallPct
    };
  }

  function renderKpis(stats) {
    el.kpiGoal.textContent = stats.goalTotal;
    el.kpiCompleted.textContent = stats.completedTotal;
    el.kpiLeft.textContent = stats.leftTotal;
    el.overallPct.textContent = stats.overallPct + "%";
  }

  /* ---------- Charts ---------- */
  function renderCharts(stats) {
    var dailyLabels = stats.dailyPct.map(function (_, i) { return i + 1; });
    var weeklyLabels = stats.weeks.map(function (_, i) { return "Week " + (i + 1); });

    if (!charts.daily) {
      charts.daily = new Chart(document.getElementById("dailyChart"), chartConfig("bar", dailyLabels, stats.dailyPct));
      charts.weekly = new Chart(document.getElementById("weeklyChart"), chartConfig("bar", weeklyLabels, stats.weeks));
      charts.donut = new Chart(document.getElementById("overallDonut"), donutConfig(stats.overallPct));
    } else {
      charts.daily.data.labels = dailyLabels;
      charts.daily.data.datasets[0].data = stats.dailyPct;
      charts.daily.update();

      charts.weekly.data.labels = weeklyLabels;
      charts.weekly.data.datasets[0].data = stats.weeks;
      charts.weekly.update();

      charts.donut.data.datasets[0].data = [stats.overallPct, 100 - stats.overallPct];
      charts.donut.update();
    }
  }

  function chartConfig(type, labels, values) {
    return {
      type: type,
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: "#22d3a8",
          borderRadius: 3,
          maxBarThickness: 22
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { color: "#8b94ad", stepSize: 25 }, grid: { color: "#2a3452" } },
          x: { ticks: { color: "#8b94ad" }, grid: { display: false } }
        }
      }
    };
  }

  function donutConfig(pct) {
    return {
      type: "doughnut",
      data: {
        labels: ["Completed", "Left"],
        datasets: [{
          data: [pct, 100 - pct],
          backgroundColor: ["#22d3a8", "#232d48"],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
      }
    };
  }

  /* ---------- Analysis table ---------- */
  function renderAnalysis(stats) {
    el.analysisBody.innerHTML = "";
    stats.perHabit.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + r.habit.icon + " " + escapeHtml(r.habit.name) + "</td>" +
        "<td>" + r.goal + "</td>" +
        "<td>" + r.actual + "</td>" +
        "<td>" + r.left + "</td>" +
        '<td><div class="progress-track"><div class="progress-fill" style="width:' + r.pct + '%"></div></div></td>' +
        "<td>" + r.pct + "%</td>";
      el.analysisBody.appendChild(tr);
    });
  }

  /* ---------- Top habits ---------- */
  function renderTopHabits(stats) {
    el.topHabitsList.innerHTML = "";
    var sorted = stats.perHabit.slice().sort(function (a, b) { return b.pct - a.pct; }).slice(0, 10);
    sorted.forEach(function (r) {
      var li = document.createElement("li");
      li.innerHTML = r.habit.icon + " " + escapeHtml(r.habit.name) + '<span class="pct">' + r.pct + "%</span>";
      el.topHabitsList.appendChild(li);
    });
  }

  /* ---------- Init ---------- */
  applyTheme();
  render();
})();
