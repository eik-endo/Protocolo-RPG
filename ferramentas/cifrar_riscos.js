#!/usr/bin/env node
/* Protocolo 2.0 · cifra o texto dos seis Riscos na ficha.

   O texto de cada Risco (a Lei, a maldição, o combustível, a árvore, as Distorções e a maestria do
   Sintonizador) fica num JSON FORA do repositório. Este script lê esse JSON e as senhas, cifra cada
   Risco com a senha dele e grava o resultado no Ficha/data.js, entre
   /* <riscos-cifrados> *\/ e /* </riscos-cifrados> *\/.

   A cifra: AES-GCM de 256 bits, com a chave tirada da senha por PBKDF2 (SHA-256, 200 mil voltas)
   e um sal novo por Risco. A senha vale em minúsculas, sem acento e sem espaços nas pontas: é o
   mesmo jeito que a ficha lê o que o jogador escreve. A senha nunca vai para o data.js, nem hash
   dela: quem não tem a senha não abre.

   Uso (na raiz do repositório, com Node 18 ou mais novo):

     node ferramentas/cifrar_riscos.js <riscos.json> <senhas.json>
         senhas.json: {"ger":"...","vaz":"...","pac":"...","asc":"...","obs":"...","eco":"..."}
         (Germe, Vazio, Pacto, Ascensão, Observação, Eco). Guarde este arquivo fora do repositório.

     node ferramentas/cifrar_riscos.js <riscos.json>
         sem o arquivo de senhas, o script pergunta a senha de cada Risco aqui no terminal.

     node ferramentas/cifrar_riscos.js <riscos.json> --senha-unica teste
         a mesma senha para os seis. Só para testar a ficha: a senha "teste" é provisória.

   Um terceiro argumento opcional troca o destino (o padrão é Ficha/data.js, ao lado desta pasta). */
"use strict";
const fs = require("fs"), path = require("path"), readline = require("readline");
const { webcrypto } = require("crypto");
const subtle = webcrypto.subtle;

const IDS = ["ger", "vaz", "pac", "asc", "obs", "eco"];
const NOME = { ger: "Germe", vaz: "Vazio", pac: "Pacto", asc: "Ascensão", obs: "Observação", eco: "Eco" };
const VOLTAS = 200000;
const PROIBIDAS = /escultor|apice|forja|acordo|sem-nome|chefe|retoque|elemento|exposi|marcado|magia|brio|sintonizar|gente/i;
/* o mesmo jeito da ficha (core.js, normSenha) */
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const b64 = u8 => Buffer.from(u8).toString("base64");

async function cifra(texto, senha) {
  const sal = webcrypto.getRandomValues(new Uint8Array(16)), iv = webcrypto.getRandomValues(new Uint8Array(12));
  const base = await subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveKey"]);
  const chave = await subtle.deriveKey({ name: "PBKDF2", salt: sal, iterations: VOLTAS, hash: "SHA-256" }, base,
    { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const c = await subtle.encrypt({ name: "AES-GCM", iv }, chave, new TextEncoder().encode(texto));
  return { s: b64(sal), iv: b64(iv), c: b64(new Uint8Array(c)) };
}

function pergunta(q) {
  return new Promise(res => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(q, a => { rl.close(); res(a); }); });
}

(async () => {
  const [, , fonte, arg2, arg3, arg4] = process.argv;
  if (!fonte) { console.error("uso: node ferramentas/cifrar_riscos.js <riscos.json> [senhas.json | --senha-unica SENHA] [data.js]"); process.exit(1); }
  const doc = JSON.parse(fs.readFileSync(fonte, "utf8"));
  const riscos = doc.riscos || doc;
  let senhas = {}, destino = path.join(__dirname, "..", "Ficha", "data.js");
  if (arg2 === "--senha-unica") { for (const id of IDS) senhas[id] = arg3; if (arg4) destino = arg4; }
  else if (arg2) { senhas = JSON.parse(fs.readFileSync(arg2, "utf8")); if (arg3) destino = arg3; }
  else for (const id of IDS) senhas[id] = await pergunta(`senha do ${NOME[id]}: `);

  const out = {};
  for (const id of IDS) {
    if (!riscos[id]) throw new Error("o JSON não tem o Risco " + id);
    const s = norm(senhas[id]);
    if (!s) throw new Error("falta a senha do " + NOME[id]);
    /* o texto cifrado é aleatório e pode formar, por acaso, uma palavra que a busca de nomes
       proibidos da ficha acusa ("brio", "magia"...). nesse caso, sorteia outro sal e cifra de novo */
    do out[id] = await cifra(JSON.stringify(riscos[id]), s); while (PROIBIDAS.test(out[id].s + out[id].iv + out[id].c));
    process.stdout.write(`${NOME[id]}: cifrado (${out[id].c.length} caracteres)\n`);
  }
  let src = fs.readFileSync(destino, "utf8");
  const bloco = "/* <riscos-cifrados> */\n/* gravado por ferramentas/cifrar_riscos.js: não edite à mão */\nconst RISCO_CIFRADO=" +
    JSON.stringify(out).replace(/\},"/g, '},\n"') + ";\n/* </riscos-cifrados> */";
  if (!/\/\* <riscos-cifrados> \*\/[\s\S]*?\/\* <\/riscos-cifrados> \*\//.test(src)) throw new Error("não achei o bloco <riscos-cifrados> em " + destino);
  src = src.replace(/\/\* <riscos-cifrados> \*\/[\s\S]*?\/\* <\/riscos-cifrados> \*\//, () => bloco);
  fs.writeFileSync(destino, src);
  console.log("gravado em", destino);
})().catch(e => { console.error("erro:", e.message); process.exit(1); });
