const TOKEN = require("./.token.json")
const WebSocket = require('ws');
const ws = new WebSocket('wss://topluyo.com/!bot');
const https = require('https');
const http = require('http');
const { URL } = require('url');
function post(url, data) {
    data = JSON.stringify(data)
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const lib = parsedUrl.protocol === 'https:' ? https : http;
        const options = {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
            path: parsedUrl.pathname + parsedUrl.search,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
                'Authorization': `Bearer ${TOKEN}`
            }
        };
        const req = lib.request(options, (res) => {
            let responseData = '';
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            res.on('end', () => {
                resolve(responseData);
            });
        });
        req.on('error', (error) => {
            reject(error);
        });
        req.write(data);
        req.end();
    });
}
ws.on('open', () => {
    console.log('Bağlantı açıldı ✅');
    ws.send(TOKEN);
    setInterval(() => { if (ws.readyState === WebSocket.OPEN) { ws.ping(); } }, 30000);
});
ws.on('message', (data) => {
    // Sunucudan gelen mesajları alıyoruz
    try {
        const message = JSON.parse(data);
        console.log('Gelen mesaj:', message);
        onMessage(message)
    } catch (err) {
        console.log('Gelen mesaj (raw):', data.toString());
        onMessage(message)
    }
});
ws.on('close', () => {
    console.log('Bağlantı kapandı ❌');
});
ws.on('error', (err) => {
    console.error('Hata oluştu:', err);
});
function onMessage(message) {
    if (message.message == "!selam") {
        post("https://topluyo.com/!api/post/add", { channel_id: message.channel_id, code: "", "text": "Selam kardeş" })
    } else {
        post("https://topluyo.com/!api/post/add", { channel_id: message.channel_id, code: "", "text": "sana " + message.message.substring(1) + " kardeş" })
    }
}