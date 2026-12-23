// Kullanıcının kendi antrenman programı (Arda Build). Her hareket: n=ad, s=set/tekrar, note=ek bilgi, rest=dinlenme.
const R = "45sn";
const E = (n, s, note = "", rest = R) => ({ n, s, note, rest });
export const DEFAULT_PROGRAM = {
  name: "Arda Build programı",
  days: [
    { title: "Gün 1 · Göğüs - Ön Kol", ex: [
      E("Chest press", "3-4 Set 12-10-8-MAX Tekrar", "Son Set Drop (10-10-10)"),
      E("Incline dumbbell fly", "2-3 Set 12 Tekrar"),
      E("Incline press machine", "3-4 Set 10-10-8-8 Tekrar"),
      E("Cable crossover", "2-3 Set 12 Tekrar"),
      E("Alternate curl", "3-4 Set 12-12-12-MAX Tekrar"),
      E("Cable hammer curl", "2-3 Set 12 Tekrar"),
      E("Concentration curl", "2-3 Set MAX Tekrar"),
      E("Kardiyo", "10 Dk", "", "")] },
    { title: "Gün 2 · Sırt - Arka Kol", ex: [
      E("Lat pull down", "3-4 Set 12-10-8-MAX Tekrar", "Son Set Drop (10-10-10)"),
      E("Seated cable row", "2-3 Set 15-12-10 Tekrar"),
      E("Wide grip cable row", "3-4 Set 12 Tekrar"),
      E("Straight arm lat pull", "2-3 Set 12 Tekrar"),
      E("Triceps Push down", "3-4 Set 12-12-12-MAX Tekrar"),
      E("Reverse push down", "3 Set 12 Tekrar"),
      E("One arm dumbbell triceps extension", "2-3 Set MAX Tekrar"),
      E("Kardiyo", "10 Dk", "", "")] },
    { title: "Gün 3 · Bacak - Omuz", ex: [
      E("Leg extension", "2-3 Set 12-11-10 Tekrar"),
      E("Leg press", "2-3 Set 15-12-10 Tekrar"),
      E("Leg curl", "2-3 Set 12-11-10 Tekrar"),
      E("Standing calf raises", "2-3 Set MAX Tekrar"),
      E("Dumbbell shoulder press", "2-3 Set 12-11-10 Tekrar"),
      E("Dumbbell lateral raises", "3 Set MAX Tekrar", "Drop Set"),
      E("Dumbbell front raises", "2 Set 10 Tekrar"),
      E("Rear delt machine", "2-3 Set 12 Tekrar"),
      E("Kardiyo", "10 Dk", "", "")] },
    { title: "Gün 4 · Full Body", ex: [
      E("Leg extension", "3 Set 12-11-10 Tekrar", "Süper Set (2. hareket ile)"),
      E("Leg curl", "3 Set 12-11-10 Tekrar"),
      E("Decline press machine", "2-3 Set 12 Tekrar"),
      E("Dumbbell fly", "2-3 Set 12 Tekrar"),
      E("Reverse lat pulldown", "2-3 Set 12-10-8 Tekrar"),
      E("Dumbbell row", "2-3 Set 10 Tekrar"),
      E("Machine shoulder press", "2-3 Set 12 Tekrar"),
      E("Dumbbell lateral raises", "2-3 Set MAX Tekrar"),
      E("Cable curl", "3 Set 12 Tekrar"),
      E("Rope push down", "2-3 Set 12 Tekrar"),
      E("Kardiyo", "10 Dk", "", "")] },
    { title: "Karın Hareketleri", sub: "Gün aşırı: 1 gün yap, 1 gün dinlen", ex: [
      E("Crunch", "2-3 Set 15 Tekrar"),
      E("Mountain climber", "2-3 Set 12 Tekrar", "Süper Set (3. hareket ile)"),
      E("Plank", "2-3 Set MAX Saniye")] }
  ]
};

// Hareket görselleri (img/ex/<ad>-0.webp ve -1.webp): Free Exercise DB, Unlicense (kamu malı) lisanslı.
export const EXIMG = {
 "chest press": "leverage-chest-press",
 "incline dumbbell fly": "incline-dumbbell-flyes",
 "incline press machine": "leverage-incline-chest-press",
 "cable crossover": "cable-crossover",
 "alternate curl": "alternate-incline-dumbbell-curl",
 "cable hammer curl": "cable-hammer-curls-rope-attachment",
 "concentration curl": "concentration-curls",
 "lat pull down": "wide-grip-lat-pulldown",
 "seated cable row": "seated-cable-rows",
 "wide grip cable row": "seated-cable-rows",
 "straight arm lat pull": "straight-arm-pulldown",
 "triceps push down": "triceps-pushdown",
 "reverse push down": "reverse-grip-triceps-pushdown",
 "one arm dumbbell triceps extension": "dumbbell-one-arm-triceps-extension",
 "leg extension": "leg-extensions",
 "leg press": "leg-press",
 "leg curl": "lying-leg-curls",
 "standing calf raises": "standing-calf-raises",
 "dumbbell shoulder press": "dumbbell-shoulder-press",
 "dumbbell lateral raises": "side-lateral-raise",
 "dumbbell front raises": "front-dumbbell-raise",
 "rear delt machine": "reverse-machine-flyes",
 "decline press machine": "leverage-decline-chest-press",
 "dumbbell fly": "dumbbell-flyes",
 "reverse lat pulldown": "underhand-cable-pulldowns",
 "dumbbell row": "one-arm-dumbbell-row",
 "machine shoulder press": "machine-shoulder-military-press",
 "cable curl": "standing-biceps-cable-curl",
 "rope push down": "triceps-pushdown-rope-attachment",
 "crunch": "crunches",
 "mountain climber": "mountain-climbers",
 "plank": "plank"
};
