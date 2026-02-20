# Topluyo Bot Examples

[![GitHub](https://img.shields.io/badge/GitHub-bot--examples-blue?logo=github)](https://github.com/topluyo/bot-examples)

🌐 **Dil Seçimi / Language Selection:**

[🇹🇷 Türkçe](#-türkçe) · [🇬🇧 English](#-english) · [🇦🇿 Azərbaycanca](#-azərbaycanca) · [🇨🇳 中文](#-中文)

📦 **Repo:** [github.com/topluyo/bot-examples](https://github.com/topluyo/bot-examples)

---

# 🇹🇷 Türkçe

Topluyo platformunda kendi botunuzu oluşturmak için ihtiyacınız olan her şey bu dokümantasyonda yer almaktadır. Bu repo ([bot-examples](https://github.com/topluyo/bot-examples)) örnek bot kodlarını içerir. Bot sistemi **WebSocket** üzerinden çalışır; gelen mesajları dinler ve **REST API** aracılığıyla yanıt gönderir.

> ⚠️ **Zorunlu Kural:** Bot sistemi kullanacak hesapların kullanıcı adının (nickname) **başında** veya **sonunda** `bot` kelimesi bulunmak **zorundadır**.
> Örnekler: `botMuzo`, `MuzoBot`, `bot-yardimci`, `havabot`

---

## Gereksinimler

- **Node.js** (v14 veya üzeri önerilir)
- **ws** paketi — WebSocket bağlantısı için
- Topluyo panelinden alınmış bir **Bot Token'ı**

```bash
npm install ws
```

---

## Proje Yapısı

```
proje/
├── .token.json      # Bot token'ınızı içerir (string olarak)
└── index.js         # Bot kodunuz
```

`.token.json` dosyanız sadece token string'inizi içermelidir:

```json
"BOT_TOKENINIZ_BURAYA"
```

> ⚠️ Token dosyanızı asla paylaşmayın ve `.gitignore`'a eklemeyi unutmayın.

---

## Bağlantı Kurma

Bot, Topluyo sunucusuna WebSocket ile bağlanır. Bağlantı açıldığında token gönderilerek kimlik doğrulanır:

```javascript
const WebSocket = require('ws');
const TOKEN = require("./.token.json");

const ws = new WebSocket('wss://topluyo.com/!bot');

ws.on('open', () => {
    console.log('Bağlantı açıldı ✅');
    ws.send(TOKEN); // Kimlik doğrulama
});
```

### Bağlantıyı Canlı Tutma

```javascript
setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
}, 30000);
```

### Bağlantı Olayları

```javascript
ws.on('close', () => console.log('Bağlantı kapandı ❌'));
ws.on('error', (err) => console.error('Hata:', err));
```

---

## Mesaj Dinleme

```javascript
ws.on('message', (data) => {
    try {
        const message = JSON.parse(data);
        console.log('Gelen mesaj:', message);
        // Mesajı işle
    } catch (err) {
        console.log('Gelen mesaj (raw):', data.toString());
    }
});
```

### Mesaj Objesi

| Alan           | Tip      | Açıklama                              |
|----------------|----------|---------------------------------------|
| `message`      | `string` | Kullanıcının gönderdiği mesaj içeriği |
| `channel_id`   | `string` | Mesajın geldiği kanalın ID'si         |

---

## API ile Yanıt Gönderme

```
POST https://topluyo.com/!api/post/add
```

| Alan           | Tip      | Açıklama                              |
|----------------|----------|---------------------------------------|
| `channel_id`   | `string` | Yanıt göndermek istediğiniz kanal     |
| `text`         | `string` | Göndermek istediğiniz mesaj içeriği   |
| `code`         | `string` | Kod bloğu (boş bırakılabilir: `""`)  |

### Post Fonksiyonu

```javascript
const https = require('https');
const http = require('http');
const { URL } = require('url');

function post(url, data) {
    data = JSON.stringify(data);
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
            res.on('data', (chunk) => { responseData += chunk; });
            res.on('end', () => { resolve(responseData); });
        });
        req.on('error', (error) => { reject(error); });
        req.write(data);
        req.end();
    });
}
```

> 💡 Dilerseniz `fetch` (Node.js 18+) veya `axios` gibi kütüphaneler de kullanabilirsiniz. Önemli olan `Authorization: Bearer TOKEN` header'ının gönderilmesidir.

---

## Komut İşleme

```javascript
function onMessage(message) {
    if (message.message === "!selam") {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id,
            code: "",
            text: "Selam kardeş"
        });
    }
}
```

### Dinamik Yanıtlar

```javascript
// "!merhaba" → "sana merhaba kardeş"
post("https://topluyo.com/!api/post/add", {
    channel_id: message.channel_id,
    code: "",
    text: "sana " + message.message.substring(1) + " kardeş"
});
```

---

## İleri Düzey İpuçları

### Komut Haritası

```javascript
const komutlar = {
    "!selam": (msg) => "Selam! 👋",
    "!saat": (msg) => `Şu an saat: ${new Date().toLocaleTimeString('tr-TR')}`,
    "!yardım": (msg) => "Komutlar: !selam, !saat, !yardım"
};

function onMessage(message) {
    const handler = komutlar[message.message];
    if (handler) {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id, code: "", text: handler(message)
        });
    }
}
```

### Otomatik Yeniden Bağlanma

```javascript
function baglan() {
    const ws = new WebSocket('wss://topluyo.com/!bot');
    ws.on('open', () => { ws.send(TOKEN); });
    ws.on('close', () => { setTimeout(baglan, 5000); });
    ws.on('error', () => { ws.close(); });
}
baglan();
```

### Kod Bloğu Gönderme

```javascript
post("https://topluyo.com/!api/post/add", {
    channel_id: message.channel_id,
    code: "console.log('Merhaba Dünya!');",
    text: "İşte bir kod örneği:"
});
```

---

## Hızlı Başlangıç

```bash
git clone https://github.com/topluyo/bot-examples.git
cd bot-examples
npm install ws
echo "\"TOKEN_BURAYA\"" > .token.json
# index.js dosyanı düzenle, token'ını ekle
node index.js
```

---
---

# 🇬🇧 English

Everything you need to create your own bot on the Topluyo platform. This repo ([bot-examples](https://github.com/topluyo/bot-examples)) contains example bot code. The bot system works over **WebSocket** — it listens for incoming messages and responds via the **REST API**.

> ⚠️ **Mandatory Rule:** Accounts using the bot system **must** have the word `bot` at the **beginning** or **end** of their nickname.
> Examples: `botMuzo`, `MuzoBot`, `bot-helper`, `weatherbot`

---

## Requirements

- **Node.js** (v14 or higher recommended)
- **ws** package — for WebSocket connection
- A **Bot Token** obtained from the Topluyo panel

```bash
npm install ws
```

---

## Project Structure

```
project/
├── .token.json      # Contains your bot token (as a string)
└── index.js         # Your bot code
```

`.token.json` should contain only your token string:

```json
"YOUR_BOT_TOKEN_HERE"
```

> ⚠️ Never share your token file and remember to add it to `.gitignore`.

---

## Establishing Connection

The bot connects to Topluyo's server via WebSocket. Once connected, send your token to authenticate:

```javascript
const WebSocket = require('ws');
const TOKEN = require("./.token.json");

const ws = new WebSocket('wss://topluyo.com/!bot');

ws.on('open', () => {
    console.log('Connected ✅');
    ws.send(TOKEN); // Authentication
});
```

### Keeping the Connection Alive

```javascript
setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
}, 30000);
```

### Connection Events

```javascript
ws.on('close', () => console.log('Disconnected ❌'));
ws.on('error', (err) => console.error('Error:', err));
```

---

## Listening for Messages

```javascript
ws.on('message', (data) => {
    try {
        const message = JSON.parse(data);
        console.log('Received:', message);
        // Handle message
    } catch (err) {
        console.log('Received (raw):', data.toString());
    }
});
```

### Message Object

| Field          | Type     | Description                          |
|----------------|----------|--------------------------------------|
| `message`      | `string` | The message content sent by the user |
| `channel_id`   | `string` | The channel ID where the message came from |

---

## Sending Responses via API

```
POST https://topluyo.com/!api/post/add
```

| Field          | Type     | Description                          |
|----------------|----------|--------------------------------------|
| `channel_id`   | `string` | The channel to send the reply to     |
| `text`         | `string` | The message content to send          |
| `code`         | `string` | Code block (can be empty: `""`)      |

### Post Function

```javascript
const https = require('https');
const http = require('http');
const { URL } = require('url');

function post(url, data) {
    data = JSON.stringify(data);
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
            res.on('data', (chunk) => { responseData += chunk; });
            res.on('end', () => { resolve(responseData); });
        });
        req.on('error', (error) => { reject(error); });
        req.write(data);
        req.end();
    });
}
```

> 💡 You can also use `fetch` (Node.js 18+) or `axios`. The important thing is that the `Authorization: Bearer TOKEN` header is sent.

---

## Command Handling

```javascript
function onMessage(message) {
    if (message.message === "!hello") {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id,
            code: "",
            text: "Hello there!"
        });
    }
}
```

### Dynamic Responses

```javascript
// "!hello" → "back at you: hello"
post("https://topluyo.com/!api/post/add", {
    channel_id: message.channel_id,
    code: "",
    text: "back at you: " + message.message.substring(1)
});
```

---

## Advanced Tips

### Command Map

```javascript
const commands = {
    "!hello": (msg) => "Hello! 👋",
    "!time": (msg) => `Current time: ${new Date().toLocaleTimeString()}`,
    "!help": (msg) => "Commands: !hello, !time, !help"
};

function onMessage(message) {
    const handler = commands[message.message];
    if (handler) {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id, code: "", text: handler(message)
        });
    }
}
```

### Auto-Reconnect

```javascript
function connect() {
    const ws = new WebSocket('wss://topluyo.com/!bot');
    ws.on('open', () => { ws.send(TOKEN); });
    ws.on('close', () => { setTimeout(connect, 5000); });
    ws.on('error', () => { ws.close(); });
}
connect();
```

---

## Quick Start

```bash
git clone https://github.com/topluyo/bot-examples.git
cd bot-examples
npm install ws
echo "\"YOUR_TOKEN\"" > .token.json
# Edit index.js, add your token
node index.js
```

---
---

# 🇦🇿 Azərbaycanca

Topluyo platformasında öz botunuzu yaratmaq üçün lazım olan hər şey bu sənəddə yer alır. Bu repo ([bot-examples](https://github.com/topluyo/bot-examples)) nümunə bot kodlarını ehtiva edir. Bot sistemi **WebSocket** üzərindən işləyir; gələn mesajları dinləyir və **REST API** vasitəsilə cavab göndərir.

> ⚠️ **Məcburi Qayda:** Bot sistemindən istifadə edəcək hesabların istifadəçi adının (nickname) **əvvəlində** və ya **sonunda** `bot` sözü olması **məcburidir**.
> Nümunələr: `botMuzo`, `MuzoBot`, `bot-kömekçi`, `havabot`

---

## Tələblər

- **Node.js** (v14 və ya daha yuxarı tövsiyə olunur)
- **ws** paketi — WebSocket bağlantısı üçün
- Topluyo panelindən alınmış **Bot Token'ı**

```bash
npm install ws
```

---

## Layihə Strukturu

```
layihe/
├── .token.json      # Bot tokeninizi saxlayır (string olaraq)
└── index.js         # Bot kodunuz
```

`.token.json` faylınız yalnız token stringinizi ehtiva etməlidir:

```json
"BOT_TOKENINIZ_BURAYA"
```

> ⚠️ Token faylınızı heç vaxt paylaşmayın və `.gitignore`'a əlavə etməyi unutmayın.

---

## Bağlantı Qurma

Bot, Topluyo serverinə WebSocket ilə bağlanır. Bağlantı açıldıqda token göndərilərək kimlik doğrulanır:

```javascript
const WebSocket = require('ws');
const TOKEN = require("./.token.json");

const ws = new WebSocket('wss://topluyo.com/!bot');

ws.on('open', () => {
    console.log('Bağlantı açıldı ✅');
    ws.send(TOKEN); // Kimlik doğrulama
});
```

### Bağlantını Canlı Saxlama

```javascript
setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
}, 30000);
```

### Bağlantı Hadisələri

```javascript
ws.on('close', () => console.log('Bağlantı bağlandı ❌'));
ws.on('error', (err) => console.error('Xəta:', err));
```

---

## Mesaj Dinləmə

```javascript
ws.on('message', (data) => {
    try {
        const message = JSON.parse(data);
        console.log('Gələn mesaj:', message);
        // Mesajı emal et
    } catch (err) {
        console.log('Gələn mesaj (raw):', data.toString());
    }
});
```

### Mesaj Obyekti

| Sahə           | Tip      | Açıqlama                              |
|----------------|----------|---------------------------------------|
| `message`      | `string` | İstifadəçinin göndərdiyi mesaj        |
| `channel_id`   | `string` | Mesajın gəldiyi kanalın ID'si        |

---

## API ilə Cavab Göndərmə

```
POST https://topluyo.com/!api/post/add
```

| Sahə           | Tip      | Açıqlama                              |
|----------------|----------|---------------------------------------|
| `channel_id`   | `string` | Cavab göndərmək istədiyiniz kanal     |
| `text`         | `string` | Göndərmək istədiyiniz mesaj           |
| `code`         | `string` | Kod bloku (boş ola bilər: `""`)       |

> 💡 `fetch` (Node.js 18+) və ya `axios` kimi kitabxanalardan da istifadə edə bilərsiniz. Vacib olan `Authorization: Bearer TOKEN` header'ıdır.

---

## Əmr İdarəetməsi

```javascript
function onMessage(message) {
    if (message.message === "!salam") {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id,
            code: "",
            text: "Salam qardaş!"
        });
    }
}
```

### Əmr Xəritəsi

```javascript
const əmrlər = {
    "!salam": (msg) => "Salam! 👋",
    "!saat": (msg) => `İndi saat: ${new Date().toLocaleTimeString('az-AZ')}`,
    "!kömək": (msg) => "Əmrlər: !salam, !saat, !kömək"
};
```

### Avtomatik Yenidən Bağlanma

```javascript
function baglan() {
    const ws = new WebSocket('wss://topluyo.com/!bot');
    ws.on('open', () => { ws.send(TOKEN); });
    ws.on('close', () => { setTimeout(baglan, 5000); });
    ws.on('error', () => { ws.close(); });
}
baglan();
```

---

## Sürətli Başlanğıc

```bash
git clone https://github.com/topluyo/bot-examples.git
cd bot-examples
npm install ws
echo "\"TOKEN_BURAYA\"" > .token.json
# index.js faylını redaktə edin, tokeninizi əlavə edin
node index.js
```

---
---

# 🇨🇳 中文

在 Topluyo 平台上创建您自己的机器人所需的一切都在本文档中。此仓库（[bot-examples](https://github.com/topluyo/bot-examples)）包含示例机器人代码。机器人系统通过 **WebSocket** 运行——监听传入消息并通过 **REST API** 发送回复。

> ⚠️ **强制规则：** 使用机器人系统的账户，其昵称（nickname）的 **开头** 或 **结尾** 必须包含 `bot` 一词。
> 示例：`botMuzo`、`MuzoBot`、`bot-helper`、`weatherbot`

---

## 要求

- **Node.js**（建议 v14 或更高版本）
- **ws** 包 — 用于 WebSocket 连接
- 从 Topluyo 面板获取的 **Bot Token**

```bash
npm install ws
```

---

## 项目结构

```
project/
├── .token.json      # 包含您的 Bot Token（作为字符串）
└── index.js         # 您的机器人代码
```

`.token.json` 文件只包含您的 token 字符串：

```json
"YOUR_BOT_TOKEN_HERE"
```

> ⚠️ 切勿分享您的 token 文件，并记得将其添加到 `.gitignore`。

---

## 建立连接

机器人通过 WebSocket 连接到 Topluyo 服务器。连接建立后，发送 token 进行身份验证：

```javascript
const WebSocket = require('ws');
const TOKEN = require("./.token.json");

const ws = new WebSocket('wss://topluyo.com/!bot');

ws.on('open', () => {
    console.log('已连接 ✅');
    ws.send(TOKEN); // 身份验证
});
```

### 保持连接活跃

```javascript
setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
}, 30000);
```

### 连接事件

```javascript
ws.on('close', () => console.log('连接断开 ❌'));
ws.on('error', (err) => console.error('错误:', err));
```

---

## 监听消息

```javascript
ws.on('message', (data) => {
    try {
        const message = JSON.parse(data);
        console.log('收到消息:', message);
        // 处理消息
    } catch (err) {
        console.log('收到消息 (raw):', data.toString());
    }
});
```

### 消息对象

| 字段           | 类型     | 说明                                 |
|----------------|----------|--------------------------------------|
| `message`      | `string` | 用户发送的消息内容                   |
| `channel_id`   | `string` | 消息来源的频道 ID                    |

---

## 通过 API 发送回复

```
POST https://topluyo.com/!api/post/add
```

| 字段           | 类型     | 说明                                 |
|----------------|----------|--------------------------------------|
| `channel_id`   | `string` | 要回复的频道                         |
| `text`         | `string` | 要发送的消息内容                     |
| `code`         | `string` | 代码块（可为空：`""`）               |

> 💡 您也可以使用 `fetch`（Node.js 18+）或 `axios`。重要的是发送 `Authorization: Bearer TOKEN` 头部。

---

## 命令处理

```javascript
function onMessage(message) {
    if (message.message === "!你好") {
        post("https://topluyo.com/!api/post/add", {
            channel_id: message.channel_id,
            code: "",
            text: "你好！"
        });
    }
}
```

### 命令映射

```javascript
const commands = {
    "!你好": (msg) => "你好！👋",
    "!时间": (msg) => `当前时间：${new Date().toLocaleTimeString('zh-CN')}`,
    "!帮助": (msg) => "命令：!你好、!时间、!帮助"
};
```

### 自动重新连接

```javascript
function connect() {
    const ws = new WebSocket('wss://topluyo.com/!bot');
    ws.on('open', () => { ws.send(TOKEN); });
    ws.on('close', () => { setTimeout(connect, 5000); });
    ws.on('error', () => { ws.close(); });
}
connect();
```

---

## 快速开始

```bash
git clone https://github.com/topluyo/bot-examples.git
cd bot-examples
npm install ws
echo "\"YOUR_TOKEN\"" > .token.json
# 编辑 index.js，添加您的 token
node index.js
```
