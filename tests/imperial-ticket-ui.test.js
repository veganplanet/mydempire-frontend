"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../js/goods-ticket.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "../factory-products.html"), "utf8");
const hook = '  document.addEventListener("DOMContentLoaded", setupTicketMintFrontend);';
assert.ok(source.includes(hook));
const industries = ["FOOD", "TEXTILE", "PHARMA", "CHEMICAL", "SUPERMARKET"];
function inventory(r2) {
  let id = 0;
  const good = (rank, industry, stars) => ({id: ++id, product_level: rank, industry, quality: stars + "★", final_value: 50, status: "AVAILABLE"});
  return [
    ...industries.flatMap(industry => [good("R1", industry, 3), good("R1", industry, 3)]),
    ...r2.map(([industry, stars]) => good("R2", industry, stars)),
    ...industries.slice(0, 4).map(industry => good("R3", industry, 2)),
    good("R4", "FOOD", 2), good("R4", "TEXTILE", 1), good("R4", "PHARMA", 1),
    good("R5", "FOOD", 2),
  ];
}
function harness(goods) {
  const cells = {};
  const document = {
    querySelector: () => null,
    getElementById(id) {
      return cells[id] ||= {textContent: "", classList: {add(){}, remove(){}}, style: {}, removeAttribute(){}};
    },
  };
  const run = source.replace(hook, `window.testRecipe = (goods) => {
    ticketInventory = goods;
    ticketEmpBalance = 50;
    renderTicketRecipe();
    return buildTicketAutoSelection();
  };`);
  const window = {location: {hostname: "localhost"}};
  vm.runInNewContext(run, {window, document});
  return {result: window.testRecipe(goods), cells};
}
const base = industries.slice(0, 4).map(industry => [industry, 2]);

test("select two separate same-industry R2 3★ goods and enable 24-goods mint", () => {
  const {result, cells} = harness(inventory([...base, ["FOOD", 3], ["FOOD", 3]]));
  assert.equal(result.selectedR2Goods.length, 4);
  assert.equal(result.extraR2Goods.length, 2);
  assert.equal(result.selectedGoods.length, 24);
  assert.equal(new Set(result.selectedGoods.map(g => g.id)).size, 24);
  assert.equal(cells["ticket-r2-extra-count"].textContent, "✅ 2 / 2");
  assert.equal(cells["ticket-selected-goods-count"].textContent, "24 / 24");
  assert.equal(cells["ticket-mint-btn"].disabled, false);
  assert.match(html, /id="ticket-r2-extra-count"/);
  assert.match(html, /0 \/ 24/);
});

test("3★ can fill a distinct-industry base slot, leaving two other 3★ goods available", () => {
  const {result, cells} = harness(inventory([...base.slice(0, 3), ["CHEMICAL", 3], ["FOOD", 3], ["FOOD", 3]]));
  assert.equal(result.selectedR2Goods.length, 4);
  assert.equal(result.extraR2Goods.length, 2);
  assert.equal(cells["ticket-mint-btn"].disabled, false);
});

test("missing extra 3★ goods are shown, and original 22-goods recipe cannot mint", () => {
  const {result, cells} = harness(inventory([...base, ["FOOD", 2], ["TEXTILE", 3]]));
  assert.equal(result.extraR2Goods.length, 1);
  assert.equal(cells["ticket-r2-extra-count"].textContent, "❌ 1 / 2");
  assert.match(cells["ticket-mint-status"].textContent, /1 additional R2 3★/);
  assert.equal(cells["ticket-mint-btn"].disabled, true);
});
