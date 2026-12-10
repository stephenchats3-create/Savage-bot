import makeWASocket, { useMultiFileAuthState, DisconnectReason } from '@whiskeysockets/baileys'
import pino from 'pino' 
import http from 'http';
http.createServer((req, res) => res.end('Savage Bot Online')).listen(process.env.PORT || 3000);

const PHONE_NUMBER = '263788096392'

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('savage-auth')
    const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false })
    sock.ev.on('creds.update', saveCreds)

    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(PHONE_NUMBER)
                console.log('YOUR PAIRING CODE IS: ' + code)
            } catch(e) { console.log('Pairing failed, restart: ', e.message) }
        }, 3000)
    }

    sock.ev.on('connection.update', (u) => {
        if (u.connection === 'open') console.log('✅ SUPER BOT ONLINE!')
        if (u.connection === 'close') startBot()
    })

    sock.ev.on('messages.upsert', async ({ messages }) => { 
        console.log('📩 NEW MESSAGE RECEIVED:', JSON.stringify(messages[0]?.message));
        const msg = messages[0]
        if (!msg.message || msg.key.fromMe) return
        const groupId = msg.key.remoteJid
        if (!groupId.endsWith('@g.us')) return
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
        const lower = text.toLowerCase()
        if (lower === '!savage') await sock.sendMessage(groupId, { text: '🔥 SAVAGE SQUAD - UNTAMED. UNSTOPPED. UNMATCHED. 🔥' })
        if (lower === '!rules') await sock.sendMessage(groupId, { text: '📜 SAVAGE SQUAD RULES:\n1. No links\n2. No NSFW\n3. No spam\n4. Respect everyone\n5. Stay Savage' })
        if (lower === '!menu') await sock.sendMessage(groupId, { text: '🤖 SUPER BOT MENU:\n!savage\n!rules\n!owner' })
        if (lower === '!owner') await sock.sendMessage(groupId, { text: '👑 Owner: Jay Savage' })
    })
}
startBot()
