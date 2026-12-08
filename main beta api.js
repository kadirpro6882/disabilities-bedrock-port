// Disabilities - Bedrock portu (orijinal Java modu: odsens, MIT)
import { world, system, ItemStack, ItemLockMode, EquipmentSlot, InputPermissionCategory,
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const D = {
  blind: ["Körlük", "Kalıcı körlük"],
  color_blind: ["Renk Körlüğü", "Dünya gri görünür"],
  deaf: ["Sağırlık", "Hiçbir şey duyamazsın"],
  diabetes: ["Diyabet", "Şekerli yiyecekler hasar verir"],
  schizophrenia: ["Şizofreni", "Gerçek olmayan şeyler görüp duyarsın"],
  mute: ["Dilsizlik", "Sohbete yazamazsın"],
  seizures: ["Nöbet", "Hasar, açlık veya kötü efektler nöbet başlatabilir"],
  cancer: ["Kanser", "Azami canın yavaşça azalır"],
  ocd: ["OKB", "Gelen takıntıları yerine getirmelisin"],
  amputated_offhand: ["Kesik Sol El", "İkinci elin yok"],
  amputated_leg: ["Kesik Bacak", "İlerlemek için zıplamalısın"],
  dyslexia: ["Disleksi", "Yazıları okuyamazsın"],
  short: ["Kısa Boy", "Erişim mesafen kısalır"],
  dementia: ["Demans", "Eşyaların yeri karışır"],
  asthma: ["Astım", "Uzun koşunca nefessiz kalırsın"],
  cerebral_palsy: ["Serebral Palsi", "Rastgele hareketler"],
  narcolepsy: ["Narkolepsi", "Aniden uyuyakalırsın"],
  parkinsons: ["Parkinson", "Nişangahın titrer"],
  pollen_allergy: ["Polen Alerjisi", "Çiçek yakını zehirler"],
  insomnia: ["Uykusuzluk", "Uyuyamazsın"],
  arthritis: ["Artrit", "Kazma ve saldırı yavaşlar"],
  brittle_bones: ["Cam Kemik", "İki kat düşme hasarı"],
  adhd: ["DEHB", "Seçili slot rastgele değişir"],
  tourettes: ["Tourette", "Ani bakış sıçraması ve istemsiz sesler"],
  vertigo: ["Vertigo", "Dünya ara sıra döner"],
  prosopagnosia: ["Yüz Körlüğü", "Bütün yüzler aynı görünür"],
  scoliosis: ["Skolyoz", "Yürürken yana kayarsın"],
  kleptomania: ["Kleptomani", "Eşya atamazsın"],
  lactose: ["Laktoz İntoleransı", "Süt veya pasta öldürür"],
  anosognosia: ["Anozognozi", "Hastalıklarını göremezsin"],
};
const IDS = Object.keys(D);
const CHAT_OK = !!world.beforeEvents.chatSend; // yalnızca Beta API sürümünde
const POOL = IDS.filter(i => i !== "mute" || CHAT_OK);

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const chance = p => Math.random() < p;
const safe = f => { try { return f(); } catch (e) { console.warn("[dis] " + e); } };
const cmd = (p, c) => safe(() => p.runCommand(c));

const mem = new Map(); // geçici durum
const st = p => { let s = mem.get(p.id); if (!s) mem.set(p.id, s = {}); return s; };
const list = p => safe(() => JSON.parse(p.getDynamicProperty("dis:list") ?? "[]")) ?? [];
const has = (p, id) => list(p).includes(id);
const save = (p, l) => p.setDynamicProperty("dis:list", JSON.stringify(l));
const interval = () => world.getDynamicProperty("dis:interval") ?? 600; // sn, 0 = kapalı

function scramble(t) {
  return t.split(" ").map(w => w.length < 3 ? w : w[0] + [...w.slice(1)].sort(() => Math.random() - .5).join("")).join(" ");
}
function say(p, t) { p.sendMessage(has(p, "dyslexia") ? scramble(t) : t); }

function give(p, id) {
  const l = list(p);
  if (l.includes(id) || !D[id] || (id === "mute" && !CHAT_OK)) return false;
  l.push(id); save(p, l);
  if (id === "cancer") p.setDynamicProperty("dis:cap", 20);
  if (l.includes("anosognosia")) return true;
  p.onScreenDisplay.setTitle("§cYeni hastalık", { subtitle: D[id][0], fadeInDuration: 10, stayDuration: 60, fadeOutDuration: 10 });
  say(p, `§c${D[id][0]}§7: ${D[id][1]}`);
  return true;
}
function giveRandom(p) {
  const left = POOL.filter(i => !has(p, i));
  if (left.length) give(p, pick(left));
}
function remove(p, id) {
  const l = list(p);
  if (!l.includes(id)) return;
  save(p, l.filter(x => x !== id));
  const s = st(p);
  if (id === "blind") p.removeEffect("blindness");
  if (id === "arthritis") { p.removeEffect("mining_fatigue"); p.removeEffect("weakness"); }
  if (id === "color_blind") cmd(p, "fog @s remove dis_cb");
  if (id === "amputated_leg") safe(() => p.getComponent("minecraft:movement").resetToDefaultValue());
  if (id === "parkinsons" || id === "vertigo") cmd(p, "camerashake stop @s");
  if (id === "kleptomania") eachItem(p, it => { if (it.lockMode !== ItemLockMode.inventory) return false; it.lockMode = ItemLockMode.none; return true; });
  if (id === "dyslexia") restoreName(p);
  if (id === "narcolepsy" || id === "seizures") { s.frozen = 0; freeze(p, false); }
  if (id === "ocd") s.ocd = undefined;
  if (id === "cancer") p.setDynamicProperty("dis:cap", 20);
}

function eachItem(p, f) {
  const c = p.getComponent("minecraft:inventory").container;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (it && f(it)) c.setItem(i, it);
  }
}
// Disleksi: eldeki isimsiz eşyanın adı geçici olarak bozulur
const MARK = "§d§y§s§r";
function restoreName(p) {
  eachItem(p, it => { if (!it.nameTag?.startsWith(MARK)) return false; it.nameTag = undefined; return true; });
}
function dyslexiaTick(p) {
  const c = p.getComponent("minecraft:inventory").container;
  const slot = p.selectedSlotIndex, s = st(p);
  const held = c.getItem(slot);
  if (s.dslot === slot && (!held || held.nameTag)) return;
  restoreName(p);
  s.dslot = slot;
  const it = c.getItem(slot);
  if (it && !it.nameTag) {
    it.nameTag = MARK + scramble(it.typeId.split(":")[1].replace(/_/g, " "));
    c.setItem(slot, it);
  }
}

function freeze(p, on) {
  for (const k of [InputPermissionCategory.Movement, InputPermissionCategory.Camera, InputPermissionCategory.Jump])
    safe(() => p.inputPermissions.setPermissionCategory(k, !on));
}
function blackout(p, seconds) {
  st(p).frozen = seconds * 20;
  freeze(p, true);
  safe(() => p.camera.fade({ fadeTime: { fadeInTime: 1, holdTime: seconds - 2, fadeOutTime: 1 }, fadeColor: { red: 0, green: 0, blue: 0 } }));
}
// Işık hassasiyeti riski olmasın diye yanıp sönme yok
function seizure(p) {
  const s = st(p);
  if (s.frozen > 0 || (s.seizeCd ?? 0) > system.currentTick) return;
  s.seizeCd = system.currentTick + 1200;
  say(p, "§5Nöbet geçiriyorsun...");
  cmd(p, "camerashake add @s 0.6 5 rotational");
  blackout(p, 5);
}

const look = (p, dy, dp) => safe(() => {
  const r = p.getRotation();
  p.setRotation({ x: Math.max(-89, Math.min(89, r.x + dp)), y: r.y + dy });
});
const push = (p, x, z, y) => safe(() => p.applyKnockback({ x, z }, y));

const OCD = [
  ["3 kez zıpla", (p, s) => { if (p.isJumping && !s.was) s.n++; s.was = p.isJumping; return s.n >= 3; }],
  ["3 kez eğil", (p, s) => { if (p.isSneaking && !s.was) s.n++; s.was = p.isSneaking; return s.n >= 3; }],
  ["Gökyüzüne bak", p => p.getRotation().x < -70],
  ["Ayaklarına bak", p => p.getRotation().x > 70],
];

// ---- Hızlı döngü (2 tick) ----
function fast(p) {
  const l = list(p), s = st(p), on = id => l.includes(id);
  if (s.frozen > 0) { s.frozen -= 2; if (s.frozen <= 0) freeze(p, false); }
  if (on("deaf")) { cmd(p, "stopsound @s"); }
  if (on("amputated_leg")) safe(() => {
    const m = p.getComponent("minecraft:movement");
    if (p.isOnGround && !p.isJumping && !p.isInWater) m.setCurrentValue(0.005);
    else m.resetToDefaultValue();
  });
  if (on("amputated_offhand")) safe(() => {
    const eq = p.getComponent("minecraft:equippable");
    const it = eq.getEquipment(EquipmentSlot.Offhand);
    if (!it) return;
    eq.setEquipment(EquipmentSlot.Offhand, undefined);
    const rest = p.getComponent("minecraft:inventory").container.addItem(it);
    if (rest) p.dimension.spawnItem(rest, p.location);
  });
  if (on("ocd") && s.ocd) {
    if (OCD[s.ocd.i][1](p, s.ocd)) { s.ocd = undefined; say(p, "§aRahatladın."); }
    else if (system.currentTick > s.ocd.end) { s.ocd = undefined; p.applyDamage(4, { cause: "magic" }); say(p, "§cTakıntını yapmadın!"); }
  }
}

const FLOWERS = ["dandelion", "poppy", "blue_orchid", "allium", "azure_bluet", "red_tulip", "orange_tulip", "white_tulip",
  "pink_tulip", "oxeye_daisy", "cornflower", "lily_of_the_valley", "sunflower", "lilac", "rose_bush", "peony",
  "torchflower", "pitcher_plant", "pink_petals", "wildflowers", "wither_rose", "flowering_azalea", "azalea_leaves_flowered",
  "spore_blossom", "cactus_flower", "open_eyeblossom", "closed_eyeblossom"].map(x => "minecraft:" + x);
const BAD = ["poison", "wither", "hunger", "nausea", "weakness", "slowness", "blindness", "darkness"];
function nearFlower(p) {
  const b = p.location;
  for (let x = -3; x <= 3; x++) for (let y = -1; y <= 2; y++) for (let z = -3; z <= 3; z++) {
    const t = safe(() => p.dimension.getBlock({ x: b.x + x, y: b.y + y, z: b.z + z })?.typeId);
    if (FLOWERS.includes(t)) return true;
  }
  return false;
}

// ---- Saniyelik döngü ----
function slow(p) {
  const l = list(p), s = st(p), on = id => l.includes(id);
  const eff = (n, a = 0, t = 60) => p.addEffect(n, t, { amplifier: a, showParticles: false });
  if (on("blind")) eff("blindness", 0, 100);
  if (on("color_blind") && system.currentTick % 100 < 20) { cmd(p, "fog @s remove dis_cb"); cmd(p, "fog @s push dis:gray dis_cb"); }
  if (on("arthritis")) { eff("mining_fatigue", 0); eff("weakness", 0); }
  if (on("parkinsons")) cmd(p, "camerashake add @s 0.06 1.2 rotational");
  if (on("cancer")) {
    let cap = p.getDynamicProperty("dis:cap") ?? 20;
    s.cancer = (s.cancer ?? 0) + 1;
    if (s.cancer >= 60) { s.cancer = 0; cap = Math.max(2, cap - 1); p.setDynamicProperty("dis:cap", cap); }
    const h = p.getComponent("minecraft:health");
    if (h.currentValue > cap) h.setCurrentValue(cap);
  }
  if (on("schizophrenia")) {
    if (chance(.06)) p.playSound(pick(["mob.zombie.say", "random.fuse", "mob.skeleton.say", "mob.enderman.stare", "random.door_open", "mob.spider.say", "step.stone"]));
    if (chance(.03)) {
      const a = Math.random() * Math.PI * 2, d = 6 + rnd(6);
      s.ghost = { x: p.location.x + Math.cos(a) * d, y: p.location.y + 1, z: p.location.z + Math.sin(a) * d, left: 4 };
    }
    if (chance(.01)) p.sendMessage(pick(["§7§oArkanda biri var...", "§7§oSeni izliyorlar.", "§7§oBunu duydun mu?"]));
  }
  if (on("asthma")) {
    s.run = p.isSprinting ? (s.run ?? 0) + 1 : Math.max(0, (s.run ?? 0) - 2);
    if (s.run === 5) say(p, "§eNefesin daralıyor...");
    if (s.run > 7) p.applyDamage(2, { cause: "suffocation" });
  }
  if (on("ocd") && !s.ocd && chance(1 / 90)) {
    const i = rnd(OCD.length);
    s.ocd = { i, n: 0, was: false, end: system.currentTick + 200 };
    say(p, `§dTakıntı (10 sn): §f${OCD[i][0]}`);
  }
  if (on("dementia") && chance(1 / 45)) {
    const c = p.getComponent("minecraft:inventory").container;
    const full = [...Array(c.size).keys()].filter(i => c.getItem(i));
    if (full.length) safe(() => c.swapItems(pick(full), rnd(c.size), c));
  }
  if (on("narcolepsy") && !(s.frozen > 0) && chance(1 / 150)) { say(p, "§9Zzz..."); blackout(p, 6); }
  if (on("cerebral_palsy") && chance(1 / 12)) {
    const k = rnd(3);
    if (k === 0) push(p, Math.random() - .5, Math.random() - .5, .15);
    if (k === 1) look(p, rnd(60) - 30, rnd(30) - 15);
    if (k === 2) p.selectedSlotIndex = rnd(9);
  }
  if (on("adhd") && chance(1 / 8)) p.selectedSlotIndex = rnd(9);
  if (on("tourettes") && chance(1 / 30)) {
    look(p, rnd(120) - 60, rnd(40) - 20);
    world.sendMessage(`<${p.name}> ${pick(["Hık!", "Hop!", "Vak!", "Bip bip!", "Hmm-hmm!", "Hey!"])}`);
  }
  if (on("vertigo") && chance(1 / 60)) { cmd(p, "camerashake add @s 0.8 6 rotational"); eff("nausea", 0, 160); }
  if (on("pollen_allergy") && nearFlower(p)) eff("poison", 0, 50);
  if (on("scoliosis")) {
    const v = p.getVelocity();
    if (p.isOnGround && Math.hypot(v.x, v.z) > .08) {
      const y = p.getRotation().y * Math.PI / 180;
      push(p, v.x + Math.cos(y) * .07, v.z + Math.sin(y) * .07, 0);
    }
  }
  if (on("seizures")) {
    const hungry = (safe(() => p.getComponent("minecraft:player.hunger")?.currentValue) ?? 20) <= 6;
    const bad = p.getEffects().some(e => BAD.includes(e.typeId.replace("minecraft:", "")) && !(on("blind") && e.typeId.includes("blindness")) && !(on("arthritis") && e.typeId.includes("weakness")));
    if ((hungry || bad) && chance(.02)) seizure(p);
  }
  if (on("kleptomania")) eachItem(p, it => { if (it.lockMode !== ItemLockMode.none) return false; it.lockMode = ItemLockMode.inventory; return true; });

  if (interval() > 0) {
    let t = (p.getDynamicProperty("dis:left") ?? interval()) - 1;
    if (t <= 0) { giveRandom(p); t = interval(); }
    p.setDynamicProperty("dis:left", t);
  }
}

// Kişiye özel parçacıklar: yüz maskesi ve hayaletler
function visuals(p) {
  const s = st(p);
  if (has(p, "prosopagnosia")) {
    for (const e of p.dimension.getEntities({ location: p.location, maxDistance: 24, excludeTypes: ["minecraft:item", "minecraft:xp_orb", "minecraft:arrow"] })) {
      if (e.id === p.id || !e.getComponent("minecraft:health")) continue;
      safe(() => {
        const h = e.getHeadLocation(), m = p.getHeadLocation();
        const dx = m.x - h.x, dy = m.y - h.y, dz = m.z - h.z, n = Math.hypot(dx, dy, dz) || 1;
        p.spawnParticle("dis:mask", { x: h.x + dx / n * .6, y: h.y + dy / n * .6, z: h.z + dz / n * .6 });
      });
    }
  }
  if (s.ghost && s.ghost.left > 0) { s.ghost.left -= .1; safe(() => p.spawnParticle("dis:ghost", s.ghost)); }
}

const each = f => () => { for (const p of world.getAllPlayers()) safe(() => f(p)); };
system.runInterval(each(fast), 2);
system.runInterval(each(slow), 20);
system.runInterval(each(visuals), 2);
system.runInterval(each(p => { if (has(p, "dyslexia")) dyslexiaTick(p); }), 5);

// ---- Olaylar ----
const SUGAR = { cookie: 4, cake: 6, pumpkin_pie: 6, honey_bottle: 8, sweet_berries: 2, glow_berries: 2,
  apple: 2, melon_slice: 2, golden_apple: 3, enchanted_golden_apple: 3, golden_carrot: 2, carrot: 1, beetroot: 1, chorus_fruit: 2 };
world.afterEvents.itemCompleteUse.subscribe(({ source: p, itemStack }) => {
  const id = itemStack.typeId.replace("minecraft:", "");
  if (id === "milk_bucket" && has(p, "lactose")) return void p.kill();
  if (has(p, "diabetes") && SUGAR[id]) p.applyDamage(SUGAR[id], { cause: "magic" });
});
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => { if (itemStack.typeId === "dis:menu") menu(source); });
world.afterEvents.playerInteractWithBlock.subscribe(({ player: p, block }) => {
  if (!block.typeId.endsWith("cake")) return;
  if (has(p, "lactose")) p.kill();
  else if (has(p, "diabetes")) p.applyDamage(2, { cause: "magic" });
});
const far = (p, loc) => { const h = p.getHeadLocation(); return Math.hypot(loc.x + .5 - h.x, loc.y + .5 - h.y, loc.z + .5 - h.z) > 3.2; };
world.beforeEvents.playerInteractWithBlock.subscribe(ev => {
  const p = ev.player;
  if (has(p, "insomnia") && /(^|[:_])bed$/.test(ev.block.typeId)) { ev.cancel = true; system.run(() => say(p, "§7Gözüne uyku girmiyor...")); }
  else if (has(p, "short") && far(p, ev.block.location)) ev.cancel = true;
});
world.beforeEvents.playerBreakBlock.subscribe(ev => {
  if (has(ev.player, "short") && far(ev.player, ev.block.location)) ev.cancel = true;
});
world.afterEvents.entityHurt.subscribe(({ hurtEntity: p, damage, damageSource }) => {
  if (p.typeId !== "minecraft:player" || !p.isValid) return;
  if (damageSource.cause === "fall" && has(p, "brittle_bones")) system.run(() => safe(() => p.applyDamage(damage, { cause: "override" })));
  if (has(p, "seizures") && damageSource.cause !== "override" && chance(.12)) system.run(() => safe(() => seizure(p)));
});
if (CHAT_OK) world.beforeEvents.chatSend.subscribe(ev => {
  if (has(ev.sender, "mute")) { ev.cancel = true; system.run(() => say(ev.sender, "§7Sesin çıkmıyor...")); }
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  const s = st(p); s.frozen = 0; freeze(p, false);
  if (has(p, "cancer") && !initialSpawn) p.setDynamicProperty("dis:cap", 20);
  if (!p.getDynamicProperty("dis:welcomed")) {
    p.setDynamicProperty("dis:welcomed", true);
    p.getComponent("minecraft:inventory").container.addItem(new ItemStack("dis:menu"));
  }
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => mem.delete(playerId));

// ---- Menü ----
const names = p => list(p).map(i => `§c${D[i][0]}§7 - ${D[i][1]}`).join("\n") || "Hastalığın yok.";
async function menu(p) {
  const hidden = has(p, "anosognosia");
  let body = hidden ? "Gayet sağlıklısın!" : names(p);
  if (!hidden && interval() > 0) body += `\n\n§fSıradaki: ${p.getDynamicProperty("dis:left") ?? interval()} sn`;
  if (has(p, "dyslexia")) body = scramble(body);
  await new ActionFormData().title("Hastalıklar").body(body).button("Kapat").show(p);
}

// ---- Komutlar ----
system.beforeEvents.startup.subscribe(({ customCommandRegistry: r }) => {
  r.registerEnum("dis:id", [...IDS, "all", "random"]);
  const players = { name: "oyuncu", type: CustomCommandParamType.PlayerSelector };
  const reg = (name, description, params, fn, level = CommandPermissionLevel.GameDirectors) =>
    r.registerCommand({ name: "dis:" + name, description, permissionLevel: level, cheatsRequired: false, mandatoryParameters: params },
      (origin, ...args) => { system.run(() => safe(() => fn(origin.sourceEntity, ...args))); return { status: CustomCommandStatus.Success }; });
  const idp = { name: "dis:id", type: CustomCommandParamType.Enum };
  reg("give", "Hastalık ver", [players, idp], (_, ps, id) => ps.forEach(p =>
    id === "all" ? POOL.forEach(i => give(p, i)) : id === "random" ? giveRandom(p) : give(p, id)));
  reg("remove", "Hastalık kaldır", [players, idp], (_, ps, id) => ps.forEach(p => {
    const l = list(p);
    if (id === "all") l.forEach(i => remove(p, i));
    else if (id === "random") { if (l.length) remove(p, pick(l)); }
    else remove(p, id);
  }));
  reg("list", "Oyuncunun hastalıkları", [players], (src, ps) => ps.forEach(p => (src ?? world).sendMessage(`${p.name}:\n${names(p)}`)));
  reg("next", "Sıradaki hastalığı hemen ver", [players], (_, ps) => ps.forEach(p => { giveRandom(p); p.setDynamicProperty("dis:left", interval()); }));
  reg("reset", "Herkesi sıfırla", [], () => world.getAllPlayers().forEach(p => { list(p).forEach(i => remove(p, i)); p.setDynamicProperty("dis:left", undefined); }));
  reg("timer", "Süre (saniye, 0 = kapalı)", [{ name: "saniye", type: CustomCommandParamType.Integer }], (_, n) => {
    world.setDynamicProperty("dis:interval", Math.max(0, n));
    world.getAllPlayers().forEach(p => p.setDynamicProperty("dis:left", undefined));
    world.sendMessage(n > 0 ? `Süre: ${n} sn` : "Zamanlayıcı kapalı");
  });
  reg("menu", "Hastalık listeni aç", [], src => src && menu(src), CommandPermissionLevel.Any);
});
