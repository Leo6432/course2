const socket = io();

// --- Éléments du DOM ---
const listForm = document.getElementById('list-form');
const listInput = document.getElementById('list-input');
const listsList = document.getElementById('lists-list');

const itemForm = document.getElementById('item-form');
const itemInput = document.getElementById('item-input');
const shoppingListEl = document.getElementById('shopping-list');
const currentListNameEl = document.getElementById('current-list-name');

// --- État de l'application ---
let allLists = {};
let selectedList = null;

// --- Fonctions de rendu ---

function renderLists() {
    listsList.innerHTML = '';
    for (const listName in allLists) {
        const li = document.createElement('li');
        
        const listNameSpan = document.createElement('span');
        listNameSpan.textContent = listName;
        li.appendChild(listNameSpan);

        const deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>';
        deleteBtn.classList.add('delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Empêche la sélection de la liste
            if (confirm(`Êtes-vous sûr de vouloir supprimer la liste "${listName}" ?`)) {
                socket.emit('delete list', listName);
            }
        });
        li.appendChild(deleteBtn);
        
        li.dataset.listName = listName;

        if (listName === selectedList) {
            li.classList.add('active');
        }

        // Clic pour sélectionner une liste
        li.addEventListener('click', () => {
            selectedList = listName;
            renderAll();
        });
        
        listsList.appendChild(li);
    }
}

function renderItems() {
    shoppingListEl.innerHTML = '';
    if (selectedList && allLists[selectedList]) {
        currentListNameEl.textContent = selectedList;
        itemInput.disabled = false;
        itemInput.placeholder = "Ajouter un article...";

        const items = allLists[selectedList];
        items.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item;
            // Clic pour supprimer un article
            li.addEventListener('click', () => {
                socket.emit('remove item', { listName: selectedList, itemToRemove: item });
            });
            shoppingListEl.appendChild(li);
        });
    } else {
        currentListNameEl.textContent = 'Sélectionnez une liste';
        itemInput.disabled = true;
        itemInput.placeholder = "Aucune liste sélectionnée";
    }
}

function renderAll() {
    renderLists();
    renderItems();
}

// --- Écouteurs d'événements Socket.IO ---

socket.on('update all lists', (receivedLists) => {
    allLists = receivedLists;
    // Si la liste sélectionnée n'existe plus, on la déselectionne
    if (selectedList && !allLists[selectedList]) {
        selectedList = null;
    }
    renderAll();
});

// --- Écouteurs d'événements du DOM ---

// Créer une nouvelle liste
listForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (listInput.value) {
        socket.emit('create list', listInput.value);
        selectedList = listInput.value;
        listInput.value = '';
    }
});

// Ajouter un nouvel article
itemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (itemInput.value && selectedList) {
        socket.emit('add item', { listName: selectedList, item: itemInput.value });
        itemInput.value = '';
    }
});

// --- Recettes IA ---
const aiRecipesBtn = document.getElementById('ai-recipes-btn');

aiRecipesBtn.addEventListener('click', () => {
    if (!selectedList || !allLists[selectedList] || allLists[selectedList].length === 0) {
        alert("Veuillez sélectionner une liste avec des articles pour obtenir des suggestions de recettes.");
        return;
    }

    const items = allLists[selectedList].map(item => item.toLowerCase());
    let suggestions = [];

    // Logique de suggestion très simple
    if (items.includes('pâtes') && items.includes('tomate') && (items.includes('boeuf') || items.includes('viande hachée'))) {
        suggestions.push("Pâtes Bolognaise");
    }
    if (items.includes('oeuf') && (items.includes('fromage') || items.includes('jambon'))) {
        suggestions.push("Omelette garnie");
    }
    if (items.includes('salade') && items.includes('tomate') && items.includes('concombre')) {
        suggestions.push("Salade composée");
    }
    if (items.includes('pain') && items.includes('jambon') && items.includes('fromage')) {
        suggestions.push("Croque-monsieur");
    }
    if (items.includes('poulet') && items.includes('crème')) {
        suggestions.push("Poulet à la crème");
    }

    if (suggestions.length === 0) {
        alert("Je n'ai pas d'idée de recette simple avec ces ingrédients. Essayez une omelette ou une salade composée !");
    } else {
        alert("Idées de recettes simples :\n- " + suggestions.join("\n- "));
    }
});
