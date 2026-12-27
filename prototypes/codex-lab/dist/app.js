const $ = (s) => document.querySelector(s),
  el = (id) => $("#" + id),
  dialog = $("dialog"),
  tabs = [...document.querySelectorAll(".tabs button:not(#paths)")],
  picked = new Set();
const factions = {
  KIN: ["Kin of Sheredyn", "#70afff"],
  LORDS: ["Last Lords", "#ef8079"],
  TAHUK: ["Tahuk", "#55d7df"],
  ASPECTS: ["Aspects", "#b49cf3"],
  NECROPHAGES: ["Necrophages", "#b0d67a"],
};
const icons = { Infantry: "Melee", Juggernaut: "Juggernaught", "Juggernaut Ranged": "RangedJuggernaught" };
units.forEach((u, id) => {
  u.id = id;
  u.color = factions[u.faction]?.[1] || "#e4ae70";
  u.faction = factions[u.faction]?.[0] || u.faction;
  u.skills = u.skills.join(" · ");
  u.cost = +u.cost === 0 ? "" : typeof u.cost === "number" ? u.cost + " Industry" : u.cost;
  u.icon = icons[u.type] || u.type.replaceAll(" ", "");
});
const brood = units.filter((u) => u.faction === "Necrophages");
const branches = [];
function walk(parent, path) {
  if (path.includes(parent)) throw Error("Cycle in sample");
  const chain = path.concat(parent);
  parent.tier = path.length;
  const children = brood.filter((u) => u.upgrade === parent.name);
  if (!children.length) branches.push(chain);
  else children.forEach((child) => walk(child, chain));
}
brood.filter((u) => !u.upgrade).forEach((root) => walk(root, []));
let pathsOpen = false;
function routeTable() {
  el("routes").hidden = !pathsOpen;
  el("roster").hidden = pathsOpen;
  document.querySelector(".tools").hidden = pathsOpen;
  el("paths").setAttribute("aria-pressed", pathsOpen);
  if (!pathsOpen) return;
  el("limits").hidden = true;
  el("removeRelated")?.remove();
  el("routes").innerHTML =
    '<div class="pathintro"><div class=kicker>Necrophages · ' +
    branches.length +
    ' paths</div><small>Each row traces one evolution. Select a stage to inspect it. Check the last column to compare final forms.</small></div><div class="scroll"><table aria-label="Necrophage evolution paths"><thead><tr>' +
    [0, 1, 2, 3].map((i) => "<th class=left>Tier " + i + "</th>").join("") +
    "</tr></thead><tbody>" +
    branches
      .map(
        (chain) =>
          "<tr>" +
          chain
            .map(
              (u, i) =>
                '<td class="left ' +
                (current === u.id && opened ? "chosen" : "") +
                '">' +
                (i === chain.length - 1
                  ? '<input type=checkbox data-pick="' +
                    u.id +
                    '" aria-label="Compare final ' +
                    u.name +
                    '" ' +
                    (picked.has(u.id) ? "checked" : picked.size >= 4 ? "disabled" : "") +
                    "> "
                  : "") +
                '<button class=name data-open="' +
                u.id +
                '">' +
                u.name +
                "</button></td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div><p class=muted>Legacy sample · Corpse prices are unverified. Costs in the inspector apply to a single step.</p><button id=returnList>← Return to roster</button>";
  el("returnList").onclick = () => tabs[view].click();
}
function showPaths(id) {
  pathsOpen = true;
  if (id !== undefined) current = id;
  else if (!brood.includes(units[current])) current = brood[0].id;
  historyStack = [];
  if (!mobile.matches) opened = true;
  else opened = false;
  render();
  panel.scrollTop = 0;
}
el("paths").onclick = () => showPaths();

const titles = {
  name: "Unit",
  faction: "Faction",
  type: "Class",
  tier: "Tier",
  health: "Health",
  damage: "Damage",
  defense: "Defense",
  movement: "Move",
  upkeep: "Upkeep",
  cost: "Cost",
  requiredTechnology: "Technology",
  upgrade: "From",
  skills: "Abilities",
};
const views = [
  ["health", "damage", "defense", "movement", "upkeep"],
  ["cost", "upkeep", "requiredTechnology", "upgrade"],
  ["skills", "movement", "damage"],
];
let view = 0,
  key = "",
  dir = 1;
const fmt = (u, k) => (k === "damage" ? u.damage.replace("-", "–") : (u[k] ?? ""));
const filters = ["faction", "type", "tier"];
for (const k of filters) {
  for (const v of [...new Set(units.map((u) => u[k]))].sort())
    el(k).add(new Option(k === "tier" ? "Tier " + v : v, v));
  el(k).onchange = () => render(true);
}
function render(reset = false) {
  const terms = el("q").value.toLowerCase().trim().split(/\s+/);
  const data = units.filter(
    (u) =>
      passes(u) &&
      filters.every((k) => !el(k).value || el(k).value == u[k]) &&
      terms.every((t) =>
        [u.name, u.faction, u.type, u.skills, u.requiredTechnology, u.upgrade]
          .join(" ")
          .toLowerCase()
          .includes(t),
      ),
  );
  if (key) data.sort((a, b) => dir * String(a[key]).localeCompare(String(b[key]), "en", { numeric: true }));
  const cols = ["name", "faction", "type", "tier", ...views[view]];
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", !pathsOpen && i === view));
  el("count").textContent = data.length + " / " + units.length + " units";
  el("empty").hidden = !!data.length;
  const cls = (k) =>
    k === "name"
      ? "pin left"
      : ["type", "faction", "skills", "upgrade", "requiredTechnology", "cost"].includes(k)
        ? "left"
        : "";
  $("thead").innerHTML =
    "<tr>" +
    cols
      .map(
        (k) =>
          '<th class="' +
          cls(k) +
          '" ' +
          (key === k ? 'aria-sort="' + (dir > 0 ? "ascending" : "descending") + '"' : "") +
          ">" +
          (k === "cost"
            ? titles[k]
            : '<button data-sort="' +
              k +
              '">' +
              titles[k] +
              (key === k ? (dir > 0 ? " ↑" : " ↓") : " ↕") +
              "</button>") +
          "</th>",
      )
      .join("") +
    "</tr>";
  $("tbody").innerHTML = data
    .map(
      (u) =>
        '<tr data-unit="' +
        u.id +
        '" class="' +
        (picked.has(u.id) ? "picked" : "") +
        '">' +
        cols
          .map(
            (k) =>
              '<td class="' +
              cls(k) +
              '">' +
              (k === "name"
                ? '<div class=row><input type=checkbox aria-label="Compare ' +
                  u.name +
                  " " +
                  u.faction +
                  '" data-pick="' +
                  u.id +
                  '" ' +
                  (picked.has(u.id) ? "checked" : picked.size >= 4 ? "disabled" : "") +
                  '><img class=icon alt="" src="' +
                  u.icon +
                  '.svg"><button class=name data-open="' +
                  u.id +
                  '">' +
                  u.name +
                  "</button></div>"
                : (k === "faction"
                    ? '<i class=dot style="--c:' + u.color + '"></i>'
                    : k === "health"
                      ? '<i class=bar style="--w:' + (100 * u.health) / maxHp + '%"></i>'
                      : "") + (fmt(u, k) === "" ? "—" : fmt(u, k))) +
              "</td>",
          )
          .join("") +
        "</tr>",
    )
    .join("");
  el("compare").disabled = picked.size < 2;
  el("compare").textContent = "Compare (" + picked.size + ")";
  el("tray").innerHTML =
    [...picked].map((id) => '<button data-pick="' + id + '">' + units[id].name + " ×</button>").join("") +
    (picked.size ? "<button class=flat id=clear>Clear all</button>" : "");
  paint();
  if (reset) $(".box").scrollTo(0, 0);
}
const panel = $("aside"),
  mobile = matchMedia("(max-width:1100px)"),
  metrics = ["health", "defense", "movement", "upkeep"];
let current = 0,
  opened = !mobile.matches,
  historyStack = [],
  relation = null;
el("limits").innerHTML =
  metrics
    .map(
      (k) =>
        "<label>" +
        titles[k] +
        (k === "upkeep" ? " ≤ " : " ≥ ") +
        '<input type=number min=0 step=1 placeholder="Any" id="min' +
        k +
        '"></label>',
    )
    .join("") + '<button id="clearStats">Clear stats</button>';
function resetStats() {
  metrics.forEach((k) => (el("min" + k).value = ""));
  relation = null;
}
function passes(u) {
  return (
    (!relation ||
      (relation.k === "skills"
        ? u.skills.split(" · ").includes(relation.v)
        : u[relation.k] === relation.v)) &&
    metrics.every((k) => {
      const n = el("min" + k).value;
      return !n || (k === "upkeep" ? u[k] <= +n : u[k] >= +n);
    })
  );
}
el("limits").oninput = () => render(true);
el("clearStats").onclick = () => {
  metrics.forEach((k) => (el("min" + k).value = ""));
  render(true);
};
el("rules").onclick = () => {
  el("limits").hidden = !el("limits").hidden;
  paint();
};
function focusUnit(id, save = true) {
  if (save && opened && id !== current) historyStack.push(current);
  current = id;
  opened = true;
  paint();
  panel.scrollTop = 0;
  if (mobile.matches) el("hidePanel").focus({ preventScroll: true });
}
function hidePanel() {
  opened = false;
  paint();
  (document.querySelector('[data-open="' + current + '"]') || el("inspector")).focus({ preventScroll: true });
}
el("inspector").onclick = () => (opened ? hidePanel() : focusUnit(current, false));
document.addEventListener("keydown", (e) => {
  if (!el("unitPage").hidden && e.key === "Escape" && !dialog.open && opened) {
    e.preventDefault();
    hidePanel();
  }
});
function paint() {
  const n = metrics.filter((k) => el("min" + k).value !== "").length;
  el("rules").textContent = "Stats " + (n ? "(" + n + ")" : el("limits").hidden ? "+" : "−");
  el("rules").setAttribute("aria-expanded", !el("limits").hidden);
  el("inspector").setAttribute("aria-pressed", opened);
  el("workspace").classList.toggle("open", opened);
  panel.hidden = !opened;
  document
    .querySelectorAll("header,.hero,nav,.tools,#limits,#tray,.box,#routes,footer")
    .forEach((node) => (node.inert = !el("unitPage").hidden && opened && mobile.matches));
  document.querySelectorAll("tr.active").forEach((r) => r.classList.remove("active"));
  document.querySelector("#removeRelated")?.remove();
  if (relation) {
    let b = document.createElement("button");
    b.id = "removeRelated";
    b.textContent = relation.v + " ×";
    b.onclick = () => {
      relation = null;
      render(true);
    };
    el("tray").prepend(b);
  }
  routeTable();
  if (!opened) return;
  const u = units[current],
    row = document.querySelector('[data-unit="' + current + '"]');
  row?.classList.add("active");
  const family = units.filter((x) => x.faction === u.faction);
  const previous = family.filter((x) => u.upgrade === x.name),
    next = family.filter((x) => x.upgrade === u.name);
  const section = (title, body) =>
    body ? "<section><div class=kicker>" + title + "</div><div class=links>" + body + "</div></section>" : "";
  const link = (x) => '<button data-go="' + x.id + '">' + x.name + " ↗</button>";
  const skills = u.skills ? u.skills.split(" · ") : [];
  panel.innerHTML =
    '<div class="row topline"><button class=flat id=backUnit ' +
    (!historyStack.length ? "disabled" : "") +
    '>← Back</button><span class=kicker>Inspector</span><button class=flat id=hidePanel aria-label="Close inspector">✕</button></div>' +
    '<div class=row><img alt="" class=icon src="' +
    u.icon +
    '.svg"><div><h2>' +
    u.name +
    '</h2><small><i class=dot style="--c:' +
    u.color +
    '"></i>' +
    u.faction +
    " · Tier " +
    u.tier +
    " · " +
    u.type +
    "</small></div></div>" +
    (!row && !pathsOpen ? "<small>Outside current filters</small>" : "") +
    "<div class=stats>" +
    ["health", "damage", "defense", "movement", "upkeep", "cost"]
      .map((k) => "<div><small>" + titles[k] + "</small>" + (fmt(u, k) === "" ? "—" : fmt(u, k)) + "</div>")
      .join("") +
    "</div>" +
    "<button id=pinUnit class=action " +
    (!picked.has(current) && picked.size === 4 ? "disabled" : "") +
    ">" +
    (picked.has(current)
      ? "Remove from comparison"
      : picked.size === 4
        ? "Comparison full"
        : "+ Add to comparison") +
    "</button>" +
    (brood.includes(u)
      ? "<small>Legacy Corpse costs are unverified.</small>" +
        (!pathsOpen ? "<button id=broodView>See all Necrophage paths ↗</button>" : "")
      : "") +
    section("Evolves from", previous.map(link).join("") || u.upgrade) +
    section("Evolves into", next.map(link).join("")) +
    section(
      "Requirement",
      u.requiredTechnology ? '<button data-related="-1">' + u.requiredTechnology + " ↗</button>" : "",
    ) +
    section(
      "Abilities",
      skills.map((v, i) => '<button data-related="' + i + '">' + v + " ↗</button>").join(""),
    ) +
    (skills.length || u.requiredTechnology
      ? "<small>Choose an ability or requirement to find units that share it across the full roster.</small>"
      : "");
  panel.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "broodView") showPaths(current);
    if (b.id === "hidePanel") hidePanel();
    if (b.id === "backUnit" && historyStack.length) focusUnit(historyStack.pop(), false);
    if (b.dataset.go !== undefined) focusUnit(+b.dataset.go);
    if (b.id === "pinUnit") {
      picked.has(current) ? picked.delete(current) : picked.add(current);
      render();
      el("pinUnit").focus({ preventScroll: true });
    }
    if (b.dataset.related !== undefined) {
      const i = +b.dataset.related;
      resetStats();
      for (const k of [...filters, "q"]) el(k).value = "";
      relation = i < 0 ? { k: "requiredTechnology", v: u.requiredTechnology } : { k: "skills", v: skills[i] };
      pathsOpen = false;
      view = i < 0 ? 1 : 2;
      key = "";
      if (mobile.matches) opened = false;
      render(true);
    }
  };
}
mobile.addEventListener("change", () => {
  opened = !mobile.matches;
  paint();
});
const maxHp = Math.max(...units.map((u) => u.health));
function show(html) {
  el("content").innerHTML = html;
  dialog.showModal();
}
function inspect(ids) {
  const rows = ids.map((id) => units[id]),
    base = rows[0],
    multi = rows.length > 1;
  show(
    "<div class=kicker>Unit archive · Legacy sample</div><h2>" +
      (multi ? "Compare units" : base.name) +
      "</h2>" +
      (multi
        ? "<p>Differences from " +
          base.name +
          " appear beside each value. Choose a name to change the baseline.</p>"
        : "") +
      "<div class=scroll><table><thead><tr><th></th>" +
      rows
        .map(
          (u) =>
            '<th><button data-base="' +
            u.id +
            '">' +
            (multi && base === u ? "◆ " : "") +
            u.name +
            "</button></th>",
        )
        .join("") +
      "</tr></thead><tbody>" +
      Object.keys(titles)
        .slice(1)
        .map(
          (k) =>
            "<tr><td>" +
            titles[k] +
            "</td>" +
            rows
              .map((u) => {
                let diff = "";
                if (u !== base && typeof u[k] === "number" && typeof base[k] === "number" && k !== "tier") {
                  const d = u[k] - base[k];
                  if (d)
                    diff =
                      '<span class="delta ' +
                      (d < 0 ? "neg" : "") +
                      '">' +
                      (d > 0 ? "+" : "") +
                      d +
                      "</span>";
                }
                return "<td>" + (fmt(u, k) === "" ? "—" : fmt(u, k)) + diff + "</td>";
              })
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div><p class=muted>— indicates no listed value. Damage is shown as a range. Necrophage Corpse prices are unverified.</p>",
  );
}
document.onclick = (e) => {
  const b = e.target.closest("button,input");
  if (!b) return;
  const d = b.dataset;
  if (b.matches(".close")) dialog.close();
  if (d.sort) {
    dir = key === d.sort ? -dir : 1;
    key = d.sort;
    render();
    $(".box").scrollTop = 0;
    document.querySelector('[data-sort="' + key + '"]').focus({ preventScroll: true });
  }
  if (d.pick !== undefined) {
    const id = +d.pick;
    picked.has(id) ? picked.delete(id) : picked.add(id);
    render();
    document
      .querySelector((pathsOpen ? "#routes " : "#roster ") + 'input[data-pick="' + id + '"]')
      ?.focus({ preventScroll: true });
  }
  if (d.open !== undefined) focusUnit(+d.open);
  if (d.base !== undefined && dialog.querySelectorAll("[data-base]").length > 1)
    inspect([+d.base, ...[...picked].filter((i) => i !== +d.base)]);
  if (b.id === "compare") inspect([...picked]);
  if (b.id === "clear") {
    picked.clear();
    render();
  }
  if (b.id === "reset") {
    resetStats();
    for (const k of [...filters, "q"]) el(k).value = "";
    key = "";
    dir = 1;
    render(true);
  }
  if (tabs.includes(b)) {
    pathsOpen = false;
    view = tabs.indexOf(b);
    if (![...views[view], "name", ...filters].includes(key)) key = "";
    render(true);
  }
  if (b.id === "source")
    show(
      "<div class=kicker>Prototype 04</div><h2>Legacy unit data</h2><p>Units use 189 records from the EndlessWorkshop repository’s units.json, excluding Chosen. These figures are for testing the interface and may differ from the current game.</p><p>The EW Data SQLite release is not connected. Necrophage tiers start at 0 for Larva, based on legacy parent links. Corpse costs are unverified. Costs with different resources are deliberately unsorted. Damage sorts by the lower bound first. Health bars use the full sample maximum of " +
        maxHp +
        ".</p><p>Class icons come from EWShop. The landscape is original concept art.</p>",
    );
};
el("dense").onchange = () => document.body.classList.toggle("tight", el("dense").checked);
el("q").oninput = () => render(true);
render();

if (location.hash === "#necrophages") showPaths();
