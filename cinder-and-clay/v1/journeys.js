// Campaign pages and input. Each action updates the same inventory and battle.
const roadTabs = ["journey", "jobs", "pals", "gates"];
let petPulls = [];
const nextJobLevel = () =>
  D.ConfigGlobal.transfer_job_level[D.Jobs[s.job].change_times] || 0;
const availableJob = (id) =>
  mode === "full" ||
  (D.Jobs_fusion[id]?.prereq_job === s.job && canOpen(121)) ||
  (D.Jobs[s.job].job_change?.includes(id) && s.level >= nextJobLevel());
const fmt = (n) => (Math.abs(n) < 1000000 ? num(n) : compactNumber(n));
const fullSelect = () =>
  row(
    '<input type="number" inputmode="numeric" id="dest" min="1" max="10000" value="' +
      b.stage +
      '" aria-label="Stage number">',
    button("travel", "Go • 1–10,000", "btn gold"),
  );
function imprintPanel() {
  if (!imprints().length) return "";
  if (!canOpen(60)) return card("Imprints open at Lv.100");
  if (!s.awake)
    return button(
      "awaken",
      "Awaken • " + money(...limits.jobs_wakeup_cost[0]),
      "btn gold",
    );

  return (
    card(line("Imprints", money(1024, s.wallet[1024] || 0))) +
    list(imprints(), (id) => {
      const next = engraving(id, 1),
        item = next || engraving(id);
      const key = D.Attribute[item.value_plus[0][0]].key
        .replace(/^id_/, "")
        .replace(/(_base)?_add$/, "")
        .replaceAll("_", " ");
      return button(
        "engrave:" + id,
        line(
          key + " • Lv." + (s.wake[id] || 0),
          next ? money(...imprintCost(id)[0]) : "Max",
        ),
        "card job available",
      );
    })
  );
}
function journal() {
  const w = D.Chapter1[b.stage * 5],
    boss = D.MainUnit1[w.monster_refresh1[0][0]],
    p = stats(),
    job = D.Jobs[s.job];
  let body = "";
  if (modal === "journey") {
    body =
      card(
        row(
          art(foeArt(boss.model), 82),
          flow(
            "<b>" +
              stageName(b.stage) +
              "</b>" +
              assignedModels[boss.model] +
              " • " +
              w.time +
              "s" +
              line("HP", fmt(boss.hp)) +
              line("Attack", fmt(boss.att)),
          ),
        ),
      ) +
      line("Road " + b.stage + " / 10,000", s.cleared + " cleared") +
      card(
        line(jobName(s.job), "Lv." + s.level) +
          line("Attack", fmt(p.att)) +
          line("HP", fmt(p.hp)) +
          line("Defense", fmt(p.def)) +
          "<p>Tempering　" +
          s.temper +
          " / 520</p>" +
          "<small>Local balance estimate • Each rank raises attack, HP and defense by 10%.</small>",
      ) +
      row(
        coin(1),
        button("temper:1", money(1, temperCost()), "btn gold"),
        button("temper:10", "Up to 10", "btn green"),
      ) +
      row(
        button("go:upgrade", "Kiln Lv." + s.kiln),
        button("fast", "Speed ×" + (s.fast || 1)),
      ) +
      card(
        line("Road income", clock(s.income.online.seconds)) +
          line("While away", clock(s.income.offline.seconds)) +
          "<small>Coins every minute • Supplies every 10 min • 8h limit</small>" +
          button(
            "collect",
            incomeReady() ? "Collect" : "Collect after 5 min",
            "btn " + (incomeReady() ? "green" : "off"),
          ),
      ) +
      (mode === "full" ? fullSelect() : "") +
      "<small>Clear the four groups and challenge the guardian. Collect coins on repeat runs to temper your glaze.</small>";
  } else if (modal === "jobs") {
    body =
      card(
        row(
          art(jobArt(s.job), 80),
          flow(
            jobName(s.job) +
              " • Lv." +
              s.level +
              "<br>" +
              spellName(innate()) +
              "<br>" +
              (nextJobLevel()
                ? "Evolve at Lv." + nextJobLevel()
                : "Final form"),
          ),
        ),
      ) +
      (s.job !== 1001
        ? button(
            "resetJob",
            "Reset class • " + money(...limits.reset_job),
            "btn",
          )
        : "") +
      imprintPanel() +
      list(jobList, (v, i) => {
        const allowed = availableJob(v.id),
          lv = D.ConfigGlobal.transfer_job_level[v.change_times - 1];
        const skill = v.skill[0][1][0];
        return button(
          "evolve:" + v.id,
          row(
            art(jobArt(v.id), 55),
            "<span>" +
              jobNames[i] +
              "<small>" +
              spellName(skill) +
              " · " +
              (s.job === v.id
                ? "Wearing"
                : allowed
                  ? "Choose"
                  : D.Jobs_fusion[v.id]
                    ? "Lv.120 · Day 180"
                    : "Lv." + (lv || 1)) +
              "</small></span>",
          ),
          "card job " +
            (allowed ? "available" : s.job === v.id ? "selected" : ""),
        );
      });
  } else if (modal === "pals") {
    const tier = vals(D.Card_pool).find(
      (x) => x.type === 2 && (!x.num || x.num > s.petDraws),
    );
    body =
      row(coin(1013), coin(2)) +
      "<b>Familiar press Lv." +
      tier.level +
      " • " +
      s.petDraws +
      " draws</b>" +
      row(
        ...(tier.level >= 15 ? [15, 35, 999] : [15, 35]).map((n) => {
          const [t, cost] = pressQuote(2, n);
          return button(
            "hatch:" + n,
            "×" +
              n +
              " " +
              (t ? money(1013, t) : "") +
              (cost ? money(2, cost) : ""),
            "btn gold",
          );
        }),
      ) +
      row(
        button("bond", "Enhance all", "btn green"),
        button("bestTeam", "Quick Equip"),
      ) +
      (mode === "road"
        ? button(
            "go:visitors",
            s.visitor
              ? "Visiting • " + petName(s.visitor)
              : "Meet visiting familiars",
            "btn",
          )
        : "") +
      "<b>Team　" +
      s.team.length +
      " / " +
      positions("Pet_pos") +
      "</b>" +
      (Object.keys(s.crafts).length
        ? card(
            list(Object.keys(s.crafts), (k) => {
              const c = craftData(k),
                stars = s.team.reduce(
                  (n, id) =>
                    n + (D.Pet[id].talent?.find(([v]) => v === +k)?.[1] || 0),
                  c.extra_star,
                );
              const talent = D.Pet_talent[k + "-" + Math.min(10, stars)];
              return line(
                "Craft " + k + " • Lv." + c.level,
                (talent?.all_star || 0) +
                  " ★　+" +
                  c.own_attrs[0][1] / 100 +
                  "%",
              );
            }),
          )
        : "") +
      (Object.keys(s.pals).length
        ? list(
            Object.keys(s.pals).sort(
              (a, b) =>
                Number(s.team.includes(+b)) - Number(s.team.includes(+a)) ||
                petData(b).partner_dam - petData(a).partner_dam,
            ),
            (id) => {
              const [lv, n] = s.pals[id],
                pet = petData(id),
                cost = D.Petlevel[id + "-" + (lv + 1)]?.expend?.[0]?.[1];
              return button(
                "companion:" + id,
                row(
                  art(petTile(id), 52),
                  "<span>" +
                    petName(id) +
                    " Lv." +
                    lv +
                    "<small>" +
                    pet.partner_dam / 100 +
                    "% attack • " +
                    n +
                    "/" +
                    (cost || "Max") +
                    "</small></span>",
                  s.team.includes(+id) ? "✓" : "+",
                ),
                "card job " + (s.team.includes(+id) ? "available" : ""),
              );
            },
          )
        : card(
            art("a13", 90) + "<p>Spend seals to meet your first familiar.</p>",
          ));
  } else {
    body =
      card(
        "Available gates use your level, orders and last clear. Time-limited features are previews.",
      ) +
      list(vals(D.NewFuncOpen), (g) =>
        card(
          line(
            "<small>" + g.key.slice(5).replaceAll("_", " ") + "</small>",
            canOpen(g.id) ? "✓" : "◇",
          ) +
            "<small>" +
            [
              g.level ? "Lv." + g.level : "",
              g.taskId ? "Order " + g.taskId : "",
              g.guankaId ? "Part " + g.guankaId : "",
              g.open_day ? "Day " + g.open_day : "",
              g.open_date ? "Event" : "",
            ]
              .filter(Boolean)
              .join(" • ") +
            "</small>",
        ),
      );
  }
  return sheet(
    "Kiln journal",
    '<div class="flow scroll journal">' +
      body +
      "</div>" +
      tabs(
        ["Road", "Classes", "Pals", "Gates"],
        roadTabs.map((k) => "book:" + k),
        "book:" + modal,
      ),
    324,
  );
}
function roadAction(a, n, v) {
  switch (a) {
    case "maxLevel":
      if (mode !== "full") return true;
      s.level = 220;
      s.wallet[3] = D.Level[220].expend;
      s.kiln = 35;
      s.heat = 0;
      s.paid = 0;
      break;
    case "resetJob": {
      const [id, cost] = limits.reset_job;
      if (!(s.wallet[id] >= cost)) {
        toast("A class reset token is required");
        return true;
      }
      grant(id, -cost);
      s.job = 1001;
      s.team = s.team.slice(0, positions("Pet_pos"));
      break;
    }
    case "awaken": {
      const [id, n] = limits.jobs_wakeup_cost[0];
      if (!canOpen(60) || s.awake || !(s.wallet[id] >= n)) {
        toast("An awakening seal is required");
        return true;
      }
      grant(id, -n);
      s.awake = true;
      snd("glaze");
      break;
    }
    case "collect": {
      if (!incomeReady()) {
        toast("The next collection is still warming");
        return true;
      }
      const receipt = collectIncome();
      prizes = receipt.map(([id, n]) => [
        goods[id] ??
          (id > 20000
            ? petTile(Math.floor(id / 10))
            : skillIcon(Math.floor(id / 10))),
        "×" + fmt(n),
      ]);
      snd("coin");
      base();
      showModal("reward");
      return true;
    }
    case "trial":
      if (!beginTrial(n)) {
        toast("Wait for the next fight or clear the gate");
        return true;
      }
      openPage("home");
      return true;
    case "book":
      if (v === "pals" && !canOpen(10)) {
        toast("Claim order 21 to meet familiars");
        return true;
      }
      if (v === "journey" && !later()) {
        toast("Clear 1–6 to temper your glaze");
        return true;
      }
      snd("slide");
      showModal(v, !roadTabs.includes(modal));
      return true;
    case "temper":
      if (!later() || !temper(n)) {
        toast("More coins needed");
        return true;
      }
      snd("glaze");
      break;
    case "travel": {
      let stage = Number($("#dest")?.value);
      if (
        mode !== "full" ||
        !Number.isInteger(stage) ||
        stage < 1 ||
        stage > LAST_STAGE
      ) {
        toast("Choose a stage from 1 to 10,000");
        return true;
      }
      press("level:" + stage);
      return true;
    }
    case "fast":
      if (!canOpen(22)) {
        toast("Clear stage 40 to run twice as fast");
        return true;
      }
      s.fast = (s.fast || 1) >= (canOpen(23) ? 3 : 2) ? 1 : (s.fast || 1) + 1;
      break;
    case "engrave":
      if (!engrave(n)) {
        toast("Collect more imprint seals");
        return true;
      }
      snd("glaze");
      break;
    case "evolve":
      if (!availableJob(n)) {
        toast("Follow your class branch at the next evolution");
        return true;
      }
      s.job = n;
      progress(0);
      snd("glaze");
      float(jobName(n));
      break;
    case "hatch": {
      const ids = openPals(n);
      if (!ids) {
        toast("More Diamonds needed");
        return true;
      }
      petPulls = ids;
      snd("reveal");
      showModal("hatched");
      return true;
    }
    case "invite":
      if (!invitePal(n)) {
        toast("A team slot opens at stage 10");
        return true;
      }
      snd("confirm");
      back();
      break;
    case "bestTeam":
      s.visitor = 0;
      s.team = Object.keys(s.pals)
        .map(Number)
        .sort(
          (a, b) =>
            petData(b).partner_dam * petData(b).att_speed -
            petData(a).partner_dam * petData(a).att_speed,
        )
        .slice(0, positions("Pet_pos"));
      snd("confirm");
      break;
    case "companion":
      equipPet(n);
      snd("confirm");
      break;
    case "bond":
      if (!enhancePets()) {
        toast("Collect more copies");
        return true;
      }
      snd("glaze");
      break;
    case "bulk":
      if (!canOpen(24)) {
        toast("Auto bellows opens at Lv.16");
        return true;
      }
      if (s.bag.length) {
        toast("Resolve the waiting treasure first");
        return true;
      }
      s.sweep = !s.sweep;
      if (s.sweep) {
        autoFire();
        if (s.sweep)
          toast("Auto • " + batchSize() + " per firing • Best gear kept");
      } else toast("Auto bellows off");
      break;
    default:
      return false;
  }
  save();
  redraw();
  return true;
}
function guestBook() {
  return sheet(
    "Visiting familiars",
    '<div class="flow scroll journal">' +
      card(
        "Local event simulation • Invite one Lv.1 guest to a team slot. Tap again to send them home. Guests grant no collection bonus.",
      ) +
      list(visitors, (id) =>
        button(
          "invite:" + id,
          row(
            art(petTile(id), 48),
            flow(
              petName(id) +
                "<small>" +
                D.Petlevel[id + "-1"].partner_dam / 100 +
                "% attack • " +
                (id === s.visitor ? "Send home" : "Invite") +
                "</small>",
            ),
          ),
          "card job " + (s.visitor === id ? "available" : ""),
        ),
      ) +
      "</div>",
    324,
  );
}
function trials() {
  return sheet(
    "Kiln trials",
    flow(
      list([2, 3], (type) => {
        const t = trialData(type, Math.min(150, (s.trials[type] || 0) + 1));
        return card(
          row(
            art(type === 2 ? "m68" : "m69", 85),
            flow(
              (type === 2 ? "Fuel" : "Seals") + " • " + t.n + " / 150",
              t.time + "s",
            ),
          ) +
            row(...(t.reward || []).map((pair) => money(...pair))) +
            row(
              button(
                "trial:" + type,
                canOpen(type + 1) ? "Challenge" : "Clear stage 25",
                "btn " + (canOpen(type + 1) ? "green" : "off"),
              ),
            ),
        );
      }) +
        "<small>First clear rewards • Return to the current road after battle</small>",
    ),
  );
}
