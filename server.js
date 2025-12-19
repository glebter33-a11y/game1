const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Раздаем статические файлы ИЗ ТЕКУЩЕЙ ПАПКИ
app.use(express.static(__dirname));

// Маршрут для главной страницы
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;

// Игровые объекты
const players = {};
const bullets = [];

io.on('connection', (socket) => {
    console.log('Новый игрок:', socket.id);
    
    players[socket.id] = {
        id: socket.id,
        x: Math.random() * 800,
        y: Math.random() * 600,
        rotation: 0,
        color: `hsl(${Math.random() * 360}, 100%, 50%)`,
        health: 100,
        lastShot: 0
    };
    
    socket.emit('currentPlayers', players);
    socket.broadcast.emit('newPlayer', players[socket.id]);
    
    socket.on('playerMovement', (data) => {
        if (players[socket.id]) {
            players[socket.id] = { ...players[socket.id], ...data };
            socket.broadcast.emit('playerMoved', players[socket.id]);
        }
    });
    
    socket.on('playerShoot', (bulletData) => {
        const bullet = {
            id: `${socket.id}-${Date.now()}`,
            ...bulletData,
            playerId: socket.id,
            createdAt: Date.now()
        };
        
        bullets.push(bullet);
        io.emit('bulletCreated', bullet);
    });
    
    socket.on('disconnect', () => {
        console.log('Игрок отключился:', socket.id);
        delete players[socket.id];
        io.emit('playerDisconnected', socket.id);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Сервер запущен: http://localhost:${PORT}`);
});