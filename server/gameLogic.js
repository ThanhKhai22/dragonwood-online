const dragonwoodData = require('./data/dragonwood_deck.json');
const adventurerData = require('./data/adventurer_deck.json');

// Tạo bộ bài Adventurer (64 lá)
const createAdventurerDeck = () => {
    let deck = [];
    let idCounter = 1;

    adventurerData.cards.forEach(group => {
        if (group.color && group.range) {
            for (let v = group.range[0]; v <= group.range[1]; v++) {
                for (let i = 0; i < group.count_per_value; i++) {
                    deck.push({ 
                        id: `adv-${idCounter++}`, 
                        color: group.color, 
                        value: v, 
                        type: "number" 
                    });
                }
            }
        } else if (group.special === "Lucky Ladybug") {
            for (let i = 0; i < group.count; i++) {
                deck.push({ 
                    id: `adv-${idCounter++}`, 
                    name: "Lucky Ladybug", 
                    type: "lucky", 
                    value: 0,
                    color: "gold"
                });
            }
        }
    });

    return shuffleArray(deck);
};

// Tạo bộ bài Dragonwood theo luật Setup
const createDragonwoodDeck = (playerCount) => {
    let creatures = [];
    let enhancements = [];
    let events = [];
    let dragons = [];

    dragonwoodData.creatures.forEach(c => {
        for (let i = 0; i < c.count; i++) {
            let card = { 
                ...c, 
                type: 'creature', 
                id: `cre-${Date.now()}-${Math.random().toString(36).substr(2, 6)}` 
            };
            if (c.is_dragon) dragons.push(card);
            else creatures.push(card);
        }
    });

    dragonwoodData.enhancements.forEach(e => {
        for (let i = 0; i < e.count; i++) {
            enhancements.push({ 
                ...e, 
                type: 'enhancement', 
                id: `enh-${Date.now()}-${Math.random().toString(36).substr(2, 6)}` 
            });
        }
    });

    dragonwoodData.events.forEach(ev => {
        for (let i = 0; i < ev.count; i++) {
            events.push({ 
                ...ev, 
                type: 'event', 
                id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}` 
            });
        }
    });

    let mainDeck = shuffleArray([...creatures, ...enhancements, ...events]);
    let cardsToRemove = playerCount === 2 ? 12 : (playerCount === 3 ? 10 : 8);
    mainDeck = mainDeck.slice(cardsToRemove);

    let halfIndex = Math.floor(mainDeck.length / 2);
    let topHalf = mainDeck.slice(0, halfIndex);
    let bottomHalf = mainDeck.slice(halfIndex);
    
    bottomHalf = shuffleArray([...bottomHalf, ...dragons]);

    return [...topHalf, ...bottomHalf];
};

// Hàm xào bài
const shuffleArray = (array) => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
};

// Xúc xắc Dragonwood: 1 mặt 1, 2 mặt 2, 2 mặt 3, 1 mặt 4
const DICE_FACES = [1, 2, 2, 3, 3, 4];

const rollDice = (count) => {
    const diceCount = Math.min(count, 6);
    const rolls = [];
    for (let i = 0; i < diceCount; i++) {
        const randomIndex = Math.floor(Math.random() * DICE_FACES.length);
        rolls.push(DICE_FACES[randomIndex]);
    }
    return rolls;
};

// Kiểm tra combo
const checkCombo = (cards) => {
    if (!cards || cards.length === 0) return null;
    
    const validCards = cards.filter(c => c.type === "number");
    if (validCards.length === 0) return "INVALID";
    
    const values = validCards.map(c => parseInt(c.value)).sort((a, b) => a - b);
    const colors = validCards.map(c => c.color);

    if (values.every(v => v === values[0])) return "STOMP";
    
    let isSeq = true;
    for (let i = 1; i < values.length; i++) {
        if (values[i] !== values[i - 1] + 1) { isSeq = false; break; }
    }
    if (isSeq) return "STRIKE";
    
    if (colors.every(c => c === colors[0])) return "SCREAM";
    
    return "INVALID";
};

// Tính điểm bonus từ Enhancement
const calculateEnhancementBonus = (enhancements, combo) => {
    let bonus = 0;
    enhancements.forEach(e => {
        if (e.type === "enhancement") {
            if (e.name === "Magical Unicorn") {
                bonus += 1;
            } else if (e.name === "Cloak of Darkness") {
                bonus += 2;
            } else if (e.target && e.target.toLowerCase() === combo.toLowerCase()) {
                bonus += 2;
            }
        }
    });
    return bonus;
};

// Xử lý hiệu ứng Event
const applyEventEffect = (game, eventCard, io, roomId) => {
    switch (eventCard.name) {
        case "Quicksand":
            const beforeCount = game.table.filter(c => c.type === "enhancement").length;
            game.table = game.table.filter(card => card.type !== "enhancement");
            io.to(roomId).emit("notification", `🌪️ QUICKSAND: Đã xóa ${beforeCount} lá Cường hóa trên bàn!`);
            break;
            
        case "Sunny Day":
            game.players.forEach(player => {
                for (let i = 0; i < 2; i++) {
                    if (game.adventurerDeck.length > 0) {
                        player.hand.push(game.adventurerDeck.shift());
                    } else {
                        reshuffleAdventurerDeck(game);
                        if (game.adventurerDeck.length > 0) {
                            player.hand.push(game.adventurerDeck.shift());
                        }
                    }
                }
            });
            io.to(roomId).emit("notification", "☀️ SUNNY DAY: Tất cả người chơi rút 2 lá bài!");
            break;
            
        case "Thunderstorm":
            game.players.forEach(player => {
                if (player.hand.length > 0) {
                    const randomCard = player.hand[Math.floor(Math.random() * player.hand.length)];
                    game.discardPile.push(randomCard);
                    player.hand = player.hand.filter(c => c.id !== randomCard.id);
                }
            });
            io.to(roomId).emit("notification", "⛈️ THUNDERSTORM: Tất cả người chơi mất 1 lá bài ngẫu nhiên!");
            break;
            
        case "Wind Storm":
            const handsCopy = game.players.map(p => [...p.hand]);
            for (let i = 0; i < game.players.length; i++) {
                const nextIndex = (i + 1) % game.players.length;
                if (handsCopy[i].length > 0) {
                    const cardToPass = handsCopy[i].pop();
                    game.players[nextIndex].hand.push(cardToPass);
                    game.players[i].hand = game.players[i].hand.filter(c => c.id !== cardToPass.id);
                }
            }
            io.to(roomId).emit("notification", "💨 WIND STORM: Người chơi chuyền 1 lá bài sang phải!");
            break;
            
        default:
            io.to(roomId).emit("notification", `❓ Sự kiện không xác định: ${eventCard.name}`);
            break;
    }
};

// Xào lại bộ bài Adventurer
const reshuffleAdventurerDeck = (game) => {
    if (game.adventurerDeck.length === 0 && game.discardPile.length > 0) {
        game.adventurerDeck = shuffleArray([...game.discardPile]);
        game.discardPile = [];
        game.adventurerShuffleCount = (game.adventurerShuffleCount || 0) + 1;
        return true;
    }
    return false;
};

// Kiểm tra kết thúc game
const checkGameEnd = (game, io, roomId) => {
    const dragonsDefeated = game.monsterDiscard.filter(c => c.is_dragon === true).length;
    if (dragonsDefeated >= 2) {
        endGame(game, io, roomId, "Hai con rồng đã bị tiêu diệt!");
        return true;
    }
    
    if (game.adventurerShuffleCount >= 2 && game.adventurerDeck.length === 0) {
        endGame(game, io, roomId, "Bộ bài Adventurer đã hết!");
        return true;
    }
    
    return false;
};

// Kết thúc game và tính điểm
const endGame = (game, io, roomId, reason) => {
    game.status = "ended";
    
    let maxCreatures = 0;
    game.players.forEach(p => {
        p.creaturesCaptured = game.monsterDiscard.filter(c => 
            c.type === "creature" && c.owner === p.id
        ).length;
        maxCreatures = Math.max(maxCreatures, p.creaturesCaptured);
    });
    
    game.players.forEach(p => {
        if (p.creaturesCaptured === maxCreatures && maxCreatures > 0) {
            p.score += 3;
        }
        p.finalScore = p.score;
    });
    
    const sorted = [...game.players].sort((a, b) => {
        if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
        return b.creaturesCaptured - a.creaturesCaptured;
    });
    
    game.winner = sorted[0];
    
    io.to(roomId).emit("gameEnded", {
        reason,
        winner: game.winner,
        players: game.players.map(p => ({
            name: p.name,
            score: p.finalScore,
            creatures: p.creaturesCaptured
        }))
    });
    
    io.to(roomId).emit("notification", `🎉 GAME KẾT THÚC! ${game.winner.name} chiến thắng! 🎉`);
};

module.exports = { 
    createAdventurerDeck, 
    createDragonwoodDeck, 
    rollDice,
    shuffleArray,
    checkCombo,
    calculateEnhancementBonus,
    applyEventEffect,
    reshuffleAdventurerDeck,
    checkGameEnd
};