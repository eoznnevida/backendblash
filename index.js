const express = require('express');
const fs = require('fs');
const app = express();
app.use(express.json());

const DB_FILES = {
    bans: './banlist.json',
    profiles: './profiles.json'
};

let bannedNicks = fs.existsSync(DB_FILES.bans) ? JSON.parse(fs.readFileSync(DB_FILES.bans)) : [];
let playerProfiles = fs.existsSync(DB_FILES.profiles) ? JSON.parse(fs.readFileSync(DB_FILES.profiles)) : {};

const save = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

const ADMIN_KEY = "123"; 
const GAME_CONFIG = {
    min_v: "0.51",
    max_v: "0.64",
    map: "level19_block",
    force: true
};

app.post('/admin/set-nick', (req, res) => {
    const { hwid, nick, key } = req.body;
    if (key !== ADMIN_KEY) return res.status(401).send("Acesso negado");

    playerProfiles[hwid] = nick;
    save(DB_FILES.profiles, playerProfiles);
    res.json({ status: "Sucesso", msg: `ID ${hwid} agora é ${nick}` });
});

app.post('/admin/ban', (req, res) => {
    const { nick, key } = req.body;
    if (key !== ADMIN_KEY) return res.status(401).send("Acesso negado");

    if (!bannedNicks.includes(nick)) {
        bannedNicks.push(nick);
        save(DB_FILES.bans, bannedNicks);
    }
    res.json({ status: "Banido", nick });
});

app.get('/game/connect', (req, res) => {
    const { hwid, v } = req.query;

    if (v < GAME_CONFIG.min_v || v > GAME_CONFIG.max_v) {
        return res.status(403).json({ error: "Versao Invalida" });
    }

    const playerNick = playerProfiles[hwid];
    if (!playerNick) {
        return res.status(403).json({ error: "Aguarde o Admin setar seu Nick." });
    }

    if (bannedNicks.includes(playerNick)) {
        return res.status(401).json({ error: "Seu Nick esta banido." });
    }

    res.json({
        nick: playerNick,
        map: GAME_CONFIG.map,
        force_start: GAME_CONFIG.force,
        ping_optimization: {
            route: "SA-TO-USA-DIRECT",
            buffer: "optimized",
            priority: 1
        }
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("Servidor rodando");
});
