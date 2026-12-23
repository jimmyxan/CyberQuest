// Dati tecnici dell'incidente: uscite del terminale, backup, schede del piano di ricostruzione.
// Sono comandi e righe di log: uguali in italiano e in inglese. Indirizzi nei blocchi di documentazione (RFC 5737)
// e privati; domini .example. Hostaria Srl, web-07 e l'attaccante sono inventati.

export const ATTACKER = '203.0.113.77';
export const SERVER = 'web-07.hostaria.example';

// Ogni riga ha un id. ioc = indicatore di compromissione (categoria); decoy = riga normale (chiave della spiegazione).
// Le righe senza ioc né decoy sono intestazioni: non si segnano.
export const TERMINAL = [
  { id: 'last', cmd: 'last -i | head -5', lines: [
    { id: 'l1', text: 'deploy   pts/1   203.0.113.77   Sat Dec 12 02:14   still logged in', ioc: 'account' },
    { id: 'l2', text: 'admin    pts/0   192.168.20.5   Sat Dec 12 08:02 - 08:31  (00:29)', decoy: 'adminOffice' },
    { id: 'l3', text: 'admin    pts/0   192.168.20.5   Fri Dec 11 17:40 - 18:05  (00:25)', decoy: 'adminOffice' },
    { id: 'l4', text: 'reboot   system boot  5.15.0-91   Thu Dec 10 03:00', decoy: 'reboot' },
  ] },
  { id: 'ps', cmd: 'ps aux --sort=-%cpu | head -5', lines: [
    { id: 'p0', text: 'USER       PID %CPU %MEM COMMAND' },
    { id: 'p1', text: 'deploy   31337 97.5 12.1 /tmp/.x/kswapd0 -o 203.0.113.77:4444', ioc: 'process' },
    { id: 'p2', text: 'www-data  1201  4.2  2.0 nginx: worker process', decoy: 'nginx' },
    { id: 'p3', text: 'mysql      845  1.1  9.4 /usr/sbin/mysqld', decoy: 'mysql' },
    { id: 'p4', text: 'root       612  0.3  0.8 /usr/sbin/sshd -D', decoy: 'sshd' },
  ] },
  { id: 'ss', cmd: 'ss -tunp state established', lines: [
    { id: 's0', text: 'Netid Local Address:Port   Peer Address:Port      Process' },
    { id: 's1', text: 'tcp   10.0.1.7:51522       203.0.113.77:4444      users:(("kswapd0",pid=31337))', ioc: 'connection' },
    { id: 's2', text: 'tcp   10.0.1.7:443         198.51.100.34:50211    users:(("nginx",pid=1201))', decoy: 'customer' },
    { id: 's3', text: 'tcp   10.0.1.7:3306        10.0.1.8:40110         users:(("mysqld",pid=845))', decoy: 'db' },
    { id: 's4', text: 'tcp   10.0.1.7:22          192.168.20.5:61002     users:(("sshd",pid=7781))', decoy: 'adminSsh' },
  ] },
  { id: 'auth', cmd: 'tail -5 /var/log/auth.log', lines: [
    { id: 'a1', text: 'Dec 12 02:09:57 web-07 sshd[7012]: Failed password for deploy from 203.0.113.77 port 40912 ssh2', ioc: 'bruteforce' },
    { id: 'a2', text: 'Dec 12 02:09:58 web-07 sshd[7012]: message repeated 1187 times: [ Failed password for deploy from 203.0.113.77 ]', ioc: 'bruteforce' },
    { id: 'a3', text: 'Dec 12 02:14:06 web-07 sshd[7101]: Accepted password for deploy from 203.0.113.77 port 41877 ssh2', ioc: 'account' },
    { id: 'a4', text: 'Dec 12 02:15:40 web-07 crontab[7150]: (deploy) REPLACE (deploy)', ioc: 'persistence' },
    { id: 'a5', text: 'Dec 12 08:02:11 web-07 sshd[7781]: Accepted publickey for admin from 192.168.20.5 port 61002 ssh2', decoy: 'adminOffice' },
  ] },
];

// Backup disponibili per il ripristino (fase 4). when è mostrato così com'è.
export const BACKUPS = [
  { id: 'b0', when: '2026-12-11 01:00', size: '18 GB' },
  { id: 'b1', when: '2026-12-12 01:00', size: '18 GB' },
  { id: 'b2', when: '2026-12-12 03:00', size: '18 GB' },
  { id: 'ev', when: '2026-12-12 09:10', size: '23 GB' },
];

// Schede del piano di ricostruzione (fase 5), nell'ordine in cui compaiono mescolate.
export const CARDS = ['restore', 'online', 'rebuild', 'verify', 'creds', 'patch'];
