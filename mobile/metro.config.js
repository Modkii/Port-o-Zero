/**
 * Metro (servidor de desenvolvimento do Expo).
 * Na versao web, as chamadas para /api/... sao repassadas para a API Spring Boot
 * (padrao http://localhost:8080): o navegador fala com uma unica origem e nao depende de CORS.
 * No celular (Expo Go) o app chama a API diretamente pelo IP do computador.
 */
const { getDefaultConfig } = require('expo/metro-config');
const http = require('http');

const config = getDefaultConfig(__dirname);
const API_ALVO = process.env.API_PROXY_TARGET || 'http://localhost:8080';

const middlewareAnterior = config.server?.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, server) => {
    const base = middlewareAnterior ? middlewareAnterior(middleware, server) : middleware;
    return (req, res, next) => {
      if (!req.url || !req.url.startsWith('/api/')) return base(req, res, next);
      const alvo = new URL(req.url, API_ALVO);
      const repasse = http.request(alvo, { method: req.method, headers: { ...req.headers, host: alvo.host } }, (resposta) => {
        res.writeHead(resposta.statusCode || 502, resposta.headers);
        resposta.pipe(res);
      });
      repasse.on('error', () => {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ mensagem: 'API indisponivel' }));
      });
      req.pipe(repasse);
    };
  },
};

module.exports = config;
