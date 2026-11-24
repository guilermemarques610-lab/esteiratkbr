// @vitest-environment jsdom
import { test, expect } from "vitest";
import fs from "fs";
Object.defineProperty(HTMLElement.prototype, "innerText", { configurable: true, get() { return this.textContent; } });
test("desc", () => {
  document.body.innerHTML = `<script>${JSON.stringify({a:{product_base:{title:"X",desc_detail:JSON.stringify([{type:"text",text:"Linha um da descrição"},{type:"image",image:{url_list:["https://x"]}},{type:"text",text:"Linha dois"}])}, sku:1, filler:"x".repeat(300)}})}</script><div><h3>Descrição</h3><div>Texto da tela bem longo para teste aqui ok ok ok</div></div>`;
  const fn = new Function(fs.readFileSync("/dev-server/extension/extract.js","utf8")+";return clonadorExtract;")();
  expect(fn().description).toBe("Linha um da descrição\nLinha dois");
  document.body.innerHTML = `<div><h3>Descrição</h3><div>Texto da tela bem longo para teste aqui ok ok ok</div></div>`;
  expect(fn().description).toContain("Texto da tela");
});
import { cleanDescription } from "./clone-import";
test("descarta texto genérico do TikTok", () => {
  expect(cleanDescription("Siga suas contas favoritas, explore novas tendências e crie seus próprios vídeos")).toBeNull();
  expect(cleanDescription("Ar condicionado 9000 BTUs")).toBe("Ar condicionado 9000 BTUs");
});
