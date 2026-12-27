(() => {
  const pages = ["Factions", "Units", "Heroes", "Technologies", "Cities", "Quests", "Codex"];
  const icons = [
    "M5 22V3m0 1c6-5 8 5 15 0v11c-6 4-10-5-15 0",
    "M3 3l4 1 13 14-2 2L4 7zM14 20l6-6M21 3l-4 1-4 5m-4 4-6 5 3 3 5-6M4 14l6 6",
    "M12 2l8 5-1 11-5 4v-9l4-3-6 1-6-1 4 3v9l-5-4L4 7zM12 2v6",
    "M2 12h20M12 2v20M5 5l14 14M5 19L19 5M12 4a8 8 0 1 0 .1 0",
    "M3 21V9h4v4h3V5l2-3 2 3v8h3V9h4v12zM10 21v-4h4v4",
    "M6 3h14v4h-3v12a2 2 0 0 1-2 2H4v-4h3V5a2 2 0 0 1 2-2M10 9h4m-4 4h3m-6 4h6v2a2 2 0 0 0 2 2",
    "M12 6C9 4 5 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15",
    "M17 17l5 5M10 3a7 7 0 1 0 .01 0",
  ];
  const icon = (i) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[i] + '"/></svg>';
  const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const list = (a) => a.filter(Boolean).join(" · ") || "—";
  const btn = (label, attr) => "<button " + attr + ">" + esc(label) + "</button>";
  const link = (p, label, part = "") =>
    '<a href="#' + pages[p].toLowerCase() + part + '">' + esc(label) + "</a>";
  // Local navigation belongs to each section. Units keeps its existing view state.
  const groups = [
    ["Major factions", "Minor factions", "Treaties"],
    [],
    ["Heroes", "Skills", "Equipment"],
    ["Research", "Unlocks", "Prerequisites"],
    ["Districts", "Improvements", "Resources"],
    [],
    [],
  ];
  const titles = ["Factions", "Unit archive", "Heroes", "Technologies", "Cities", "Quest archive", "Codex"];
  const names = {
    KIN: "Kin of Sheredyn",
    LORDS: "Last Lords",
    ASPECT: "Aspects",
    NECROPHAGE: "Necrophages",
    TAHUK: "Tahuk",
  };
  const emblems = ["KinOfSheredyn", "LastLord", "Aspect", "Necrophage"];
  const factionNames = Object.values(names);
  const { districts, improvements, techs, treaties, lines } = sample;
  const techF = (t) => t.factions.map((k) => names[k.toUpperCase()] || k);
  const unlocked = (n) => techs.filter((t) => t.unlocks.some((s) => s.split(": ").pop() === n));
  const factionRows = [...new Set(units.map((u) => u.faction))].map((name) => {
    const roster = units.filter((u) => u.faction === name);
    return {
      name,
      roster,
      research: techs.filter((t) => techF(t).includes(name)),
      classes: new Set(roster.map((u) => u.type)).size,
    };
  });
  const heroes = [
    {
      name: "Agnesa Calligaro",
      role: "Defender",
      origin: "Last Lords",
      health: 185,
      note: "The Just · Last Lords, Defender and hybrid skill trees.",
      detail: "Starting defense",
      base: 0,
      gear: 20,
      source: "EW Data · documented example",
    },
    {
      name: "Lieutenant Brezvez",
      role: "Archer",
      origin: "Kin of Sheredyn",
      health: 140,
      note: "40 damage · 3 movement · Terrain Logistics",
      detail: "Experience gain per Intuition",
      value: "+5%",
      source: "EWShop · UI test fixture",
    },
    {
      name: "Eudi’emil",
      role: "—",
      origin: "—",
      note: "Quest reward example. Market and draw availability are separate checks.",
      source: "EW Data · example",
    },
    {
      name: "Duke Palazzo",
      role: "—",
      origin: "—",
      note: "A quest can grant this hero.",
      source: "EW Data · example",
    },
  ];
  const skills = [
    ["Terrain Logistics", "Starting", "5 experience for all units in the army"],
    ["Patient Mentor", "Level 4", "5 experience for non-hero units in the army"],
    ["Tireless Pace", "Level 4", "1 movement point"],
  ].map(([name, level, effect]) => ({ name, level, effect }));
  const equipment = ["Ahjni", "EX-17", "Weybridge’s Hauberk (Improved)"].map((name, i) => ({
    name,
    sale: i === 2 ? "Unknown" : "Cannot sell",
  }));
  const resources = [
    ["Klax", 50, "+15 Approval on City · 15 turns"],
    ["Titanium", 50],
    ["Dragon Root", 150],
    ["Eradione", 300],
  ].map(([name, price, effect]) => ({ name, price, effect }));
  // These are diagnostic variants, never proof that a particular choice causes an outcome.
  const quests = [];
  for (const [f, ch, step, title, next, fail, join] of lines) {
    let item = quests.find((x) => x.f === f && x.ch === ch && x.step === step);
    if (!item) {
      item = { name: title, f, ch, step, entries: [] };
      quests.push(item);
    }
    item.entries.push({ title, next, fail, join });
  }
  const qNames = {
    KinOfSheredyn: "Kin of Sheredyn",
    Necrophage: "Necrophages",
    LastLord: "Last Lords",
    Mukag: "Mukag",
    Aspect: "Aspects",
  };
  // Codex and global search share one index and point back to the same entries.
  const all = [];
  function catalog(kind, p, tab, rows, describe) {
    rows.forEach((r, i) => all.push({ kind, p, tab, i, name: r.name, text: describe(r), r }));
  }
  catalog(
    "Factions",
    0,
    0,
    factionRows.filter((f) => factionNames.includes(f.name)),
    (r) => r.roster.length + " units",
  );
  catalog(
    "Minor factions",
    0,
    1,
    factionRows.filter((f) => !factionNames.includes(f.name)),
    (r) => r.roster.length + " units",
  );
  catalog("Treaties", 0, 2, treaties, (r) => r.description);
  catalog("Units", 1, 0, units, (r) => list([r.faction, r.type, r.skills]));
  catalog("Heroes", 2, 0, heroes, (r) => list([r.role, r.origin, r.note]));
  catalog("Skills", 2, 1, skills, (r) => r.effect);
  catalog("Equipment", 2, 2, equipment, (r) => r.sale);
  catalog("Technologies", 3, 0, techs, (r) =>
    list(["Era " + r.era, r.type, ...r.unlocks, ...r.effects, r.prereq]),
  );
  catalog("Districts", 4, 0, districts, (r) =>
    list([r.effect, ...(r.info || []), ...(r.adjacencyBonus || []), r.placementPrereq]),
  );
  catalog("Improvements", 4, 1, improvements, (r) => list(r.effects));
  catalog("Resources", 4, 2, resources, (r) => r.price + " Dust · Turn 1");
  catalog("Quests", 5, 0, quests, (r) => qNames[r.f] + " · Chapter " + r.ch + " · Step " + r.step);
  const abilities = [...new Set(units.flatMap((u) => u.skills.split(" · ")).filter(Boolean))]
    .sort()
    .map((name) => ({ name }));
  catalog(
    "Abilities",
    1,
    1,
    abilities,
    (r) => units.filter((u) => u.skills.split(" · ").includes(r.name)).length + " units",
  );
  const entry = (x) => link(x.p, x.name, "/" + x.tab + "/" + x.i);
  const reference = (n, k) => {
    const a = all.filter((x) => x.name === n && (!k || x.kind === k));
    return a.length === 1 ? entry(a[0]) : esc(n);
  };
  const records = (p, t) => all.filter((x) => x.p === p && x.tab === t);
  const domain = el("domain"),
    bar = el("sitebar");
  let page,
    sub,
    selected,
    gear = true,
    mode = "Lore",
    reveal = false;
  const menu = (v) => {
    el("menu").setAttribute("aria-expanded", v);
    bar.classList.toggle("expanded", v);
  };
  el("menu").onclick = () => menu(!bar.classList.contains("expanded"));
  bar.onclick = () => menu(false);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("header")) menu(false);
  });
  const states = {};
  function route() {
    const [slug, t, i] = location.hash.slice(1).split("/");
    page = pages.findIndex((p) => p.toLowerCase() === slug);
    if (page < 0) page = 1;
    sub = Number(t) || 0;
    if (sub < 0 || sub >= groups[page].length) sub = 0;
    selected = i === undefined ? undefined : Number(i);
    if (!Number.isInteger(selected) || selected < 0) selected = undefined;
    document.title = titles[page] + " · Endless Workshop";
    menu(false);
    bar.innerHTML = pages
      .map(
        (p, j) =>
          '<a href="#' +
          p.toLowerCase() +
          '" ' +
          (page === j ? 'aria-current="page"' : "") +
          ">" +
          icon(j) +
          p +
          "</a>",
      )
      .join("");
    el("unitPage").hidden = page !== 1;
    domain.hidden = page === 1;
    domain.innerHTML = "";
    if (page !== 1) {
      $("header").inert = false;
      $(".hero").inert = false;
    }
    document.body.classList.toggle("other", page !== 1);
    const hero = $(".hero");
    hero.querySelector("h1").textContent = titles[page];
    hero.querySelector(".kicker").textContent =
      "Endless Legend II  /  " +
      ["Empires", "Military", "Characters", "Research", "Construction", "Chronicles", "Encyclopedia"][page];
    hero.style.setProperty("--offset", [0, 0, 20, 40, 60, 80, 100][page] + "%");
    if (page === 1) {
      if (slug === "necrophages") showPaths();
      else if (t === "1" && abilities[selected]) {
        pathsOpen = false;
        el("reset").click();
        relation = { k: "skills", v: abilities[selected].name };
        view = 2;
        render(true);
      } else if (t === "f" && factionRows[selected]) {
        pathsOpen = false;
        el("reset").click();
        el("faction").value = factionRows[selected].name;
        view = 0;
        current = units.find((u) => u.faction === el("faction").value).id;
        render(true);
      } else if (units[selected]) {
        pathsOpen = false;
        el("reset").click();
        el("q").value = units[selected].name;
        render(true);
        focusUnit(selected);
      } else {
        pathsOpen = false;
        render();
      }
    } else if (page === 5) {
      reveal = false;
      questPage();
    } else if (page === 6) codex();
    else section();
    window.scrollTo(0, 0);
  }
  const head = () =>
    '<div class="subnav">' +
    groups[page]
      .map(
        (n, j) =>
          "<a " +
          (sub === j ? 'aria-current="page"' : "") +
          ' href="#' +
          pages[page].toLowerCase() +
          "/" +
          j +
          '">' +
          n +
          "</a>",
      )
      .join("") +
    "</div>";
  const block = (h, v) => (v ? "<div class=chunk><div class=kicker>" + h + "</div>" + v + "</div>" : "");
  const chips = (a) => "<div class=pills>" + a.join("") + "</div>";
  const bullets = (a) =>
    a?.length ? "<ul>" + a.map((v) => "<li>" + esc(v) + "</li>").join("") + "</ul>" : "";
  const tag = (n) => "<span class=tag>" + esc(n) + "</span>";
  function emblem(name) {
    let i = factionNames.indexOf(name);
    return i >= 0 && i < 4 ? '<img alt="" class=crest src="' + emblems[i] + '.svg">' : icon(0);
  }
  function section() {
    const key = page + "/" + sub;
    const state = (states[key] ??= {
      q: "",
      filter: "",
      order: -1,
      sign: 1,
      id: page === 4 && sub === 0 ? districts.findIndex((d) => d.name === "Farm") : 0,
      marks: new Set(),
    });
    let data = records(page, page === 3 ? 0 : sub);
    if (selected !== undefined && data[selected]) {
      state.id = selected;
      state.q = "";
      state.filter = "";
    }
    let cols, values, facet, caption, info;
    if (page === 0 && sub < 2) {
      cols = ["Faction", "Units", "Classes", sub ? "First unit" : "Technologies"];
      values = (r) => [r.name, r.roster.length, r.classes, sub ? r.roster[0].name : r.research.length];
      facet = (r) => [...new Set(r.roster.map((u) => u.type))];
      caption = "classes";
      info = (r) =>
        block("Field units", chips(r.roster.slice(0, 6).map((u) => link(1, u.name, "/0/" + u.id)))) +
        block(
          "Roster",
          link(1, "See all " + r.roster.length + " units →", "/f/" + factionRows.indexOf(r)) +
            (r.name === "Necrophages" ? ' · <a href="#necrophages">Evolution paths →</a>' : ""),
        ) +
        block(
          "Faction research",
          chips(
            r.research.filter((t) => t.factions.length === 1).map((t) => reference(t.name, "Technologies")),
          ),
        ) +
        (r.name === "Hydracorns" ? block("Elder", "Atea · leads this faction and cannot be recruited.") : "");
    } else if (page === 0) {
      cols = ["Treaty", "Terms"];
      values = (r) => [r.name, r.description];
      info = (r) =>
        block("Agreement", esc(r.description)) +
        block("Other treaties", chips(data.filter((x) => x.r !== r).map(entry)));
    } else if (page === 2 && sub === 0) {
      cols = ["Hero", "Class", "Faction", "Health"];
      values = (r) => [r.name, r.role, r.origin, r.health ?? "—"];
      caption = "sources";
      facet = (r) => [r.source.split(" · ")[0]];
      info = (r) =>
        block("Profile", esc(r.note)) +
        (r.detail
          ? block(
              r.detail,
              r.value ||
                "<div class=gear><strong>" +
                  (gear ? r.gear : r.base) +
                  "</strong>" +
                  btn(gear ? "Remove starting gear" : "Equip starting gear", "id=gear") +
                  "</div>",
            )
          : "") +
        (r.origin !== "—" ? block("Faction", reference(r.origin, "Factions")) : "") +
        (r === heroes[1] ? block("Skill options", chips(records(2, 1).map(entry))) : "") +
        block("Source", esc(r.source));
    } else if (page === 2 && sub === 1) {
      cols = ["Skill", "Threshold", "Effect"];
      values = (r) => [r.name, r.level, r.effect];
      info = (r) =>
        block(r.level, esc(r.effect)) +
        block("Hero", reference(heroes[1].name, "Heroes")) +
        block("Source", "EWShop · UI test fixture");
    } else if (page === 2) {
      cols = ["Equipment", "Sale status"];
      values = (r) => [r.name, r.sale];
      info = (r) =>
        block("Sale status", esc(r.sale)) +
        block("Market", "Items cannot be purchased. A missing resale value is left unknown.");
    } else if (page === 3) {
      if (sub === 1) data = data.filter((x) => x.r.unlocks.length);
      if (sub === 2)
        data = data.filter((x) => x.r.prereq || x.r.excludes || techs.some((y) => y.prereq === x.name));
      cols = [
        ["Technology", "Era", "Field", "Unlocks", "Requires"],
        ["Technology", "Era", "Unlocks", "Field"],
        ["Technology", "Era", "Requires", "Excludes"],
      ][sub];
      values = (r) => [
        r.name,
        r.era,
        ...[
          [r.type, r.unlocks.length, r.prereq],
          [list(r.unlocks), r.type],
          [r.prereq, r.excludes],
        ][sub],
      ];
      facet = (r) => ["Era " + r.era, r.type, ...techF(r)];
      caption = "eras & factions";
      info = (r) =>
        block(
          "Unlocks",
          r.unlocks
            .map((v) => {
              const [k, n] = v.split(": ");
              return (
                "<p>" +
                (n
                  ? esc(k) +
                    " · " +
                    reference(
                      n,
                      k === "District" ? "Districts" : k === "Improvement" ? "Improvements" : "Units",
                    )
                  : esc(k)) +
                "</p>"
              );
            })
            .join(""),
        ) +
        block("Effects", bullets(r.effects)) +
        block("Requires", r.prereq && reference(r.prereq, "Technologies")) +
        block("Excludes", r.excludes && reference(r.excludes, "Technologies")) +
        block(
          "Required by",
          techs
            .filter((t) => t.prereq === r.name)
            .map((t) => reference(t.name, "Technologies"))
            .join(" · "),
        ) +
        block(
          "Factions",
          techF(r)
            .map((n) => reference(n, "Factions"))
            .join(" · "),
        );
    } else if (page === 4 && sub < 2) {
      cols = sub
        ? ["Improvement", "Era", "Limit", "Primary effect"]
        : ["District", "Base effect", "Adjacency rules"];
      values = (r) =>
        sub
          ? [r.name, r.era, r.unique === "CITY" ? "City" : "Empire", r.effects[0]]
          : [r.name, r.effect || r.info?.[0] || r.placementPrereq, r.adjacencyBonus?.length || "—"];
      caption = "yields";
      facet = (r) =>
        ["Food", "Industry", "Dust", "Science", "Influence", "Approval", "Fortification"].filter((n) =>
          JSON.stringify(r).includes(n),
        );
      info = (r) =>
        block("Effects", bullets(sub ? r.effects : [r.effect, ...(r.info || [])].filter(Boolean))) +
        block("Placement", esc(r.placementPrereq)) +
        block("Tile bonus", bullets(r.tileBonus)) +
        block("Adjacency", bullets(r.adjacencyBonus)) +
        block("Listed resources", bullets(r.cost)) +
        block(
          "Research",
          unlocked(r.name)
            .map((t) => reference(t.name, "Technologies"))
            .join(" · "),
        );
    } else {
      cols = ["Resource", "Turn 1 · Dust", "Luxury effect"];
      values = (r) => [r.name, r.price, r.effect];
      info = (r) =>
        block("Opening market price", r.price + " Dust before buyer adjustments.") +
        block("Booster", esc(r.effect)) +
        block(
          "Used by",
          chips(
            units
              .filter((u) => String(u.cost).includes(r.name))
              .slice(0, 8)
              .map((u) => link(1, u.name, "/0/" + u.id)),
          ),
        );
    }
    const opts = facet ? [...new Set(data.flatMap((x) => facet(x.r)))].sort() : [];
    domain.innerHTML =
      head() +
      '<div class=toolbar><input id=find type=search aria-label="Filter records" placeholder="Search ' +
      groups[page][sub].toLowerCase() +
      '…" value="' +
      esc(state.q) +
      '">' +
      (opts.length
        ? '<select id=facet aria-label="Filter by ' +
          caption +
          '"><option value="">All ' +
          caption +
          "</option>" +
          opts
            .map((n) => "<option " + (state.filter === n ? "selected" : "") + ">" + esc(n) + "</option>")
            .join("") +
          "</select>"
        : "") +
      "<button id=clearList>Reset</button><small id=hits></small><button id=vs class=gold>Compare</button></div><div class=split><div class=matrix></div><section class=detail></section></div><footer>Prototype samples · " +
      (page === 2
        ? "Documented examples and UI test fixtures"
        : page === 4 && sub === 2
          ? "EW Data examples"
          : "Legacy EWShop records") +
      " · Counts apply to this sample.</footer>";
    function draw() {
      const rows = data.filter(
        (x) =>
          (!state.filter || facet(x.r).includes(state.filter)) &&
          [...values(x.r), x.text].join(" ").toLowerCase().includes(state.q.trim().toLowerCase()),
      );
      if (state.order >= 0)
        rows.sort(
          (a, b) =>
            state.sign *
            String(values(a.r)[state.order]).localeCompare(String(values(b.r)[state.order]), "en", {
              numeric: true,
            }),
        );
      const chosen = rows.find((x) => x.i === state.id) || rows[0];
      el("hits").textContent = rows.length + " / " + data.length;
      el("vs").disabled = state.marks.size < 2;
      el("vs").textContent = "Compare (" + state.marks.size + ")";
      $(".matrix").innerHTML =
        "<table><thead><tr>" +
        cols
          .map(
            (c, j) =>
              "<th>" +
              btn(c + (state.order === j ? (state.sign === 1 ? " ↑" : " ↓") : " ↕"), "data-order=" + j) +
              "</th>",
          )
          .join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (x) =>
              '<tr class="' +
              (chosen === x ? "active" : "") +
              '">' +
              values(x.r)
                .map(
                  (v, j) =>
                    "<td>" +
                    (j
                      ? esc(v || "—")
                      : '<div class=row><input type=checkbox aria-label="Compare ' +
                        esc(x.name) +
                        '" data-mark="' +
                        x.i +
                        '" ' +
                        (state.marks.has(x) ? "checked" : state.marks.size === 4 ? "disabled" : "") +
                        ">" +
                        (page === 0 && sub === 0 ? emblem(x.name) : "") +
                        btn(v, "class=name data-record=" + x.i) +
                        "</div>") +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table>" +
        (rows.length ? "" : "<p>No matches. Reset to see all records.</p>");
      $(".detail").innerHTML = chosen
        ? "<div class=kicker>" +
          esc(chosen.kind) +
          " &nbsp; / &nbsp; Inspector</div><h2>" +
          esc(chosen.name) +
          "</h2>" +
          info(chosen.r)
        : "";
      if (el("gear"))
        el("gear").onclick = () => {
          gear = !gear;
          draw();
        };
    }
    el("find").oninput = (e) => {
      state.q = e.target.value;
      draw();
    };
    if (el("facet"))
      el("facet").onchange = (e) => {
        state.filter = e.target.value;
        draw();
      };
    el("clearList").onclick = () => {
      delete states[key];
      selected = undefined;
      section();
    };
    $(".matrix").onclick = (e) => {
      const b = e.target.closest("button,input");
      if (!b) return;
      const d = b.dataset;
      if (d.order !== undefined) {
        state.sign = state.order === +d.order ? -state.sign : 1;
        state.order = +d.order;
      }
      if (d.record !== undefined) state.id = +d.record;
      if (d.mark !== undefined) {
        const x = data.find((x) => x.i === +d.mark);
        state.marks.has(x) ? state.marks.delete(x) : state.marks.add(x);
      }
      draw();
      if (d.record !== undefined && matchMedia("(max-width:850px)").matches)
        $(".detail").scrollIntoView({ block: "start" });
    };
    el("vs").onclick = () =>
      show(
        "<h2>Compare " +
          groups[page][sub].toLowerCase() +
          "</h2><div class=scroll><table>" +
          cols
            .map(
              (c, j) =>
                "<tr><td>" +
                c +
                "</td>" +
                [...state.marks].map((x) => "<td>" + esc(values(x.r)[j] ?? "—") + "</td>").join("") +
                "</tr>",
            )
            .join("") +
          "</table></div>",
      );
    draw();
  }
  function questPage() {
    let r = quests[selected] || quests.find((x) => x.f === "Necrophage");
    const labels = [...new Set(r.entries.map((x) => x.title))];
    const routes = (k) =>
      [...new Set(r.entries.flatMap((x) => x[k]))]
        .map((n) => {
          const other = quests.find((x) => x.f === r.f && x.ch + "." + x.step === n);
          return other && other !== r
            ? link(
                5,
                "Chapter " + n.split(".")[0] + " · Step " + n.split(".")[1],
                "/0/" + quests.indexOf(other),
              )
            : tag("Step " + n + " · unresolved");
        })
        .join(" ");
    const first = r.name === "Brave New World" && r.step === 1;
    domain.innerHTML =
      '<div class=chronicle><section class=chapters><div class=kicker>Quest lines</div><select id=story aria-label="Faction story">' +
      Object.entries(qNames)
        .map(([v, n]) => '<option value="' + v + '" ' + (r.f === v ? "selected" : "") + ">" + n + "</option>")
        .join("") +
      "</select><div class=steps>" +
      quests
        .map((q, i) =>
          q.f !== r.f
            ? ""
            : '<a href="#quests/0/' +
              i +
              '" ' +
              (q === r ? "aria-current=step" : "") +
              "><span>" +
              q.ch +
              "." +
              q.step +
              "</span>" +
              esc(q.name) +
              "</a>",
        )
        .join("") +
      "</div></section><article><div class=row><span class=kicker>Chapter " +
      r.ch +
      " · Step " +
      r.step +
      "</span>" +
      ["Lore", "Strategy"].map((m) => btn(m, "data-mode=" + m + " aria-pressed=" + (mode === m))).join("") +
      "</div><h2>" +
      esc(r.name) +
      "</h2>" +
      (mode === "Lore"
        ? (first
            ? "<p class=quote>This is the dawn of something vast and uncertain. The world beyond our borders is older than our people remember, yet it calls to us with a promise of renewal.</p>"
            : "") +
          '<div class=landscape role=img aria-label="A citadel above a river valley"></div>' +
          block(
            first ? "A land renewed" : "Chapter notes",
            first
              ? "Saiadha rises from the long hush of ages. Forests reclaim the broken earth. Rivers carve forgotten songs into stone."
              : bullets(labels),
          ) +
          "<small>Illustration from the Quest Explorer design reference. " +
          (first ? "Text from the same reference." : "Only step labels are available for this scene.") +
          "</small>"
        : block("Recorded alternatives", bullets(labels)) +
          "<button id=spoilers>" +
          (reveal ? "Hide" : "Reveal") +
          " recorded outcomes</button>" +
          (reveal
            ? block("Possible continuations", routes("next") || "Unresolved") +
              block("Failure", routes("fail")) +
              block("Convergence", routes("join")) +
              "<p class=muted>Legacy diagnostic targets are grouped by step. A specific choice cannot be assigned to an outcome here.</p>"
            : "")) +
      "</article></div>";
    el("story").onchange = (e) =>
      (location.hash = "quests/0/" + quests.findIndex((q) => q.f === e.target.value));
    domain.querySelectorAll("[data-mode]").forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          questPage();
        }),
    );
    if (el("spoilers"))
      el("spoilers").onclick = () => {
        reveal = !reveal;
        questPage();
      };
    const active = $(".steps [aria-current]");
    if (active) {
      active.parentElement.scrollTop = active.offsetTop - 45;
      active.parentElement.scrollLeft = active.offsetLeft;
    }
  }
  function results(q, kind = "") {
    const words = q.toLowerCase().trim().split(/\s+/);
    const matches = all.filter(
      (x) =>
        (!kind || x.kind === kind) &&
        words.every((w) => (x.name + " " + x.kind + " " + x.text).toLowerCase().includes(w)),
    );
    const query = q.trim().toLowerCase();
    function rank(item) {
      const name = item.name.toLowerCase();
      return name === query ? 3 : name.startsWith(query) ? 2 : name.includes(query) ? 1 : 0;
    }
    matches.sort((a, b) => rank(b) - rank(a));
    return (
      "<small>" +
      matches.length +
      " results in sample data</small><div class=matches>" +
      matches
        .map(
          (x) =>
            '<a href="#' +
            pages[x.p].toLowerCase() +
            "/" +
            x.tab +
            "/" +
            x.i +
            '">' +
            icon(x.p) +
            "<div><strong>" +
            esc(x.name) +
            "</strong><small>" +
            esc(x.text) +
            "</small></div>" +
            tag(x.kind) +
            "</a>",
        )
        .join("") +
      "</div>"
    );
  }
  function codex() {
    const categories = [...new Set(all.map((x) => x.kind))];
    const category = categories[Number(location.hash.split("/")[1])] || "";
    domain.innerHTML =
      '<div class=toolbar><input type=search id=universal aria-label="Search Codex" placeholder="Search the whole Codex…">' +
      (category
        ? link(6, "All categories") + tag(category)
        : "<small>" + categories.length + " categories · " + all.length + " sample entries</small>") +
      "</div><div id=directory></div>";
    function draw() {
      const q = el("universal").value;
      el("directory").innerHTML =
        q || category
          ? results(q, category)
          : "<div class=categories>" +
            categories
              .map((n, j) => {
                const entries = all.filter((x) => x.kind === n);
                return (
                  '<a href="#codex/' +
                  j +
                  '">' +
                  icon(entries[0].p) +
                  "<div><strong>" +
                  n +
                  "</strong><small>" +
                  esc(
                    entries
                      .slice(0, 2)
                      .map((x) => x.name)
                      .join(" · "),
                  ) +
                  "</small></div>" +
                  tag(entries.length) +
                  "</a>"
                );
              })
              .join("") +
            "</div>";
    }
    el("universal").oninput = draw;
    draw();
  }
  el("lookup").innerHTML = icon(7) + "<span>Search</span><kbd>/</kbd>";
  el("lookup").onclick = () => {
    menu(false);
    show(
      '<h2>Search all sections</h2><input id=everywhere type=search aria-label="Search all records" placeholder="Try Bridge, Sentinel or Titanium"><div id=globalResults></div>',
    );
    el("everywhere").focus();
    el("everywhere").oninput = (e) => (el("globalResults").innerHTML = results(e.target.value));
    el("globalResults").onclick = (e) => {
      if (e.target.closest("a")) dialog.close();
    };
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.classList.contains("expanded")) {
      menu(false);
      el("menu").focus();
    }
    if (e.key === "/" && !dialog.open && !e.target.matches("input,select,textarea") && !$("header").inert) {
      e.preventDefault();
      el("lookup").click();
    }
  });
  window.addEventListener("hashchange", route);
  document.addEventListener("click", (e) => {
    if (e.target.closest("a")?.hash === location.hash && location.hash) route();
  });
  route();
})();
