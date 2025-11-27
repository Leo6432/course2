const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const DATA_FILE = './data.json';

// Sert les fichiers statiques du dossier 'public'
app.use(express.static('public'));

let shoppingLists = {};

// --- Gestion des données ---
function loadLists() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE);
            shoppingLists = JSON.parse(data);
        } else {
            // Fichier par défaut si non existant
            shoppingLists = { 'Liste principale': ['Pommes', 'Pain'] };
            saveLists();
        }
    } catch (error) {
        console.error("Erreur lors du chargement des listes:", error);
        shoppingLists = {};
    }
}

function saveLists() {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(shoppingLists, null, 2));
    } catch (error)
        {
        console.error("Erreur lors de la sauvegarde des listes:", error);
    }
}

// Charger les listes au démarrage
loadLists();

io.on('connection', (socket) => {
    console.log('Un utilisateur est connecté');
    socket.emit('update all lists', shoppingLists);

    socket.on('create list', (listName) => {
        if (!shoppingLists[listName]) {
            shoppingLists[listName] = [];
            saveLists();
            io.emit('update all lists', shoppingLists);
        }
    });

    socket.on('delete list', (listName) => {
        delete shoppingLists[listName];
        saveLists();
        io.emit('update all lists', shoppingLists);
    });
    
    socket.on('add item', ({ listName, item }) => {
        if (shoppingLists[listName]) {
            shoppingLists[listName].push(item);
            saveLists();
            io.emit('update all lists', shoppingLists);
        }
    });

    socket.on('remove item', ({ listName, itemToRemove }) => {
        if (shoppingLists[listName]) {
            shoppingLists[listName] = shoppingLists[listName].filter(item => item !== itemToRemove);
            saveLists();
            io.emit('update all lists', shoppingLists);
        }
    });

    socket.on('disconnect', () => {
        console.log('Un utilisateur s\'est déconnecté');
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Le serveur écoute sur le port ${PORT}`);
});
