const $ = (s) => document.querySelector(s),
  el = (id) => $("#" + id),
  dialog = $("dialog"),
  tabs = [...document.querySelectorAll(".tabs button")],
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
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", i === view));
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
        '<tr class="' +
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
  if (reset) $(".box").scrollTo(0, 0);
}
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
      "</tbody></table></div><p class=muted>— indicates no listed value. Damage is shown as a range.</p>",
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
    document.querySelector('input[data-pick="' + id + '"]')?.focus({ preventScroll: true });
  }
  if (d.open !== undefined) inspect([+d.open]);
  if (d.base !== undefined && dialog.querySelectorAll("[data-base]").length > 1)
    inspect([+d.base, ...[...picked].filter((i) => i !== +d.base)]);
  if (b.id === "compare") inspect([...picked]);
  if (b.id === "clear") {
    picked.clear();
    render();
  }
  if (b.id === "reset") {
    for (const k of [...filters, "q"]) el(k).value = "";
    key = "";
    dir = 1;
    render(true);
  }
  if (tabs.includes(b)) {
    view = tabs.indexOf(b);
    if (![...views[view], "name", ...filters].includes(key)) key = "";
    render(true);
  }
  if (b.id === "source")
    show(
      "<div class=kicker>Prototype 01</div><h2>Legacy unit data</h2><p>This private design study uses 189 records from the EndlessWorkshop repository’s units.json, excluding Chosen. These figures are for testing the interface and may differ from the current game.</p><p>The EW Data SQLite release is not connected. Costs with different resources are deliberately unsorted. Damage sorts by the lower bound first. Health bars use the full sample maximum of " +
        maxHp +
        ".</p><p>Class icons come from EWShop. The landscape is original concept art.</p>",
    );
};
el("dense").onchange = () => document.body.classList.toggle("tight", el("dense").checked);
el("q").oninput = () => render(true);
render();
