/**
 * npm start -> inicia o Expo anunciando o IP da rede local (Wi-Fi/Ethernet).
 * Evita que o Expo escolha o IP de VPNs (Radmin, Hamachi...) ou adaptadores virtuais,
 * o que faria o celular nao encontrar o app nem a API.
 * Para forcar um IP: set REACT_NATIVE_PACKAGER_HOSTNAME=192.168.0.10 && npm start
 */
const os = require('os');
const { spawn } = require('child_process');

const VIRTUAL = /vpn|radmin|hamachi|zerotier|tailscale|virtual|vethernet|hyper-v|wsl|docker|vmware|vbox|loopback|bluetooth/i;

function prioridade(ip) {
  if (ip.startsWith('192.168.')) return 1;
  if (ip.startsWith('10.')) return 2;
  const [a, b] = ip.split('.').map(Number);
  if (a === 172 && b >= 16 && b <= 31) return 3;
  return 99;
}

function ipDaRede() {
  const candidatos = [];
  for (const [nome, enderecos] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL.test(nome)) continue;
    for (const e of enderecos || []) {
      if (e.family !== 'IPv4' && e.family !== 4) continue;
      if (e.internal || e.address.startsWith('169.254.')) continue;
      candidatos.push({ ip: e.address, nota: prioridade(e.address) });
    }
  }
  candidatos.sort((x, y) => x.nota - y.nota);
  return candidatos.find((c) => c.nota < 99)?.ip || null;
}

const ip = process.env.REACT_NATIVE_PACKAGER_HOSTNAME || ipDaRede();
const env = { ...process.env };
if (ip) env.REACT_NATIVE_PACKAGER_HOSTNAME = ip;

console.log('');
console.log('  PortaoZero - iniciando o Expo');
console.log(`  App no celular : exp://${ip || 'IP-NAO-ENCONTRADO'}:8081  (Expo Go, mesmo Wi-Fi)`);
console.log(`  API esperada   : http://${ip || 'localhost'}:8080  (Spring Boot precisa estar rodando)`);
console.log('  Versao web     : tecla "w" ou http://localhost:8081');
console.log('');

const filho = spawn('npx', ['expo', 'start', '--lan', '--port', '8081', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true,
  env,
});
filho.on('exit', (codigo) => process.exit(codigo ?? 0));
