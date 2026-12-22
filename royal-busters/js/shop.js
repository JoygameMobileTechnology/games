// Store rows. Contents: decompile/data/classes/IAPRewardSO.json. Local price labels: captures (rows marked * have no capture and follow the same price tier).
(function (G) {
  "use strict";
  G.RB_SHOP = {
    special: [
      { id: "special", name: "Special Bundle", price: "599,99", coins: 3000, b: [3, 3, 3, 3], hours: 1, art: 4, tag: "MUST BUY", skin: "gold" },
      { id: "starter", name: "Starter Pack", price: "119,99", coins: 1000, b: [1, 1, 1, 0], hours: 0, art: 3, skin: "gold starter" },
      { id: "noads", name: "No more disruptive Ads", price: "599,99", ads: true },
    ],
    bundles: [
      { id: "value", name: "Value Bundle", price: "1.199,99", coins: 12000, b: [4, 2, 2, 2], hours: 3, art: 1 },
      { id: "mega", name: "Mega Bundle", price: "1.789,99", coins: 20000, b: [6, 3, 3, 3], hours: 6, art: 1, tag: "MUST BUY" },
      { id: "ultimate", name: "Ultimate Bundle", price: "2.389,99", coins: 45000, b: [8, 4, 4, 4], hours: 9, art: 2, tag: "BEST VALUE" },
    ],
    support: [
      { id: "support1", name: "Support Bundle", price: "299,99", coins: 3000, b: [1, 1, 1, 1], hours: 0.5, art: 0 }, // *
      { id: "support2", name: "Support Bundle 2", price: "479,99", coins: 2500, b: [2, 2, 2, 2], hours: 1, art: 1 },
      { id: "support3", name: "Support Bundle 3", price: "779,99", coins: 6000, b: [3, 3, 3, 3], hours: 2, art: 1 }, // *
    ],
    coins: [[1000, "119,99", -1], [4500, "299,99", 0], [10000, "599,99", 0], [26000, "1.489,99", 1], [55000, "2.989,99", 1], [125000, "5.979,99", 2]],
    piggy: "299,99",
  };
})(window);
