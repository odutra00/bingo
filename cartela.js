// Regras da cartela. Têm de dar o mesmo resultado que Cartela.kt, no app de quem conduz o bingo.
(function (raiz) {
  "use strict";
  var ALFABETO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

  // O sexto caractere confere os cinco primeiros, para pegar erros de digitação.
  function verificador(valores) {
    return valores.reduce(function (soma, v, i) { return soma + v * (2 * i + 1); }, 0) % 32;
  }

  function codigoDe(semente) {
    var v = [20, 15, 10, 5, 0].map(function (d) { return (semente >>> d) & 31; });
    return v.concat(verificador(v)).map(function (x) { return ALFABETO[x]; }).join("");
  }

  // Devolve o código limpo, ou null se for inválido.
  function normalizar(texto) {
    var limpo = texto.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
    if (limpo.length !== 6) return null;
    var v = limpo.split("").map(function (c) { return ALFABETO.indexOf(c); });
    if (v.indexOf(-1) >= 0 || verificador(v.slice(0, 5)) !== v[5]) return null;
    return limpo;
  }

  function sementeDe(codigo) {
    return codigo.slice(0, 5).split("").reduce(function (s, c) { return s * 32 + ALFABETO.indexOf(c); }, 0);
  }

  // Gerador mulberry32: só usa contas de 32 bits, iguais em JavaScript e em Kotlin.
  function gerador(semente) {
    var a = semente | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    };
  }

  // Cinco linhas de cinco números; o centro é null (livre).
  function gerar(codigo, inicio, fim) {
    var total = fim - inicio + 1;
    var sorteio = gerador(sementeDe(codigo));
    var colunas = [0, 1, 2, 3, 4].map(function (c) {
      var de = inicio + Math.floor(c * total / 5), ate = inicio + Math.floor((c + 1) * total / 5);
      var opcoes = [];
      for (var n = de; n < ate; n++) opcoes.push(n);
      for (var i = 0; i < 5; i++) {
        var j = i + sorteio() % (opcoes.length - i);
        var troca = opcoes[i]; opcoes[i] = opcoes[j]; opcoes[j] = troca;
      }
      return opcoes.slice(0, 5).sort(function (x, y) { return x - y; });
    });
    return [0, 1, 2, 3, 4].map(function (l) {
      return colunas.map(function (coluna, c) { return l === 2 && c === 2 ? null : coluna[l]; });
    });
  }

  // "#K7M2QX" (1 a 75) ou "#K7M2QX.1-90". A cartela gerada na página termina com "~" e a hora
  // em que foi gerada (segundos desde 1970, em base 36): só vale se for anterior à primeira bola.
  function lerEndereco(hash) {
    var m = /^#?([0-9A-Za-z-]+)(?:\.(\d{1,3})-(\d{1,3}))?(?:~([0-9a-z]{1,8}))?$/.exec(hash);
    var codigo = m && normalizar(m[1]);
    if (!codigo) return null;
    var inicio = m[2] ? +m[2] : 1, fim = m[3] ? +m[3] : 75;
    return inicio >= 1 && fim - inicio + 1 >= 25 ? { codigo: codigo, inicio: inicio, fim: fim, geradaEm: m[4] ? parseInt(m[4], 36) : null } : null;
  }

  var api = { codigoDe: codigoDe, normalizar: normalizar, gerar: gerar, lerEndereco: lerEndereco };
  if (typeof module !== "undefined") module.exports = api; else raiz.Cartela = api;
})(this);
