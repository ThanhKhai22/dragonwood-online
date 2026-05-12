const { 
    createAdventurerDeck, 
    createDragonwoodDeck, 
    rollDice, 
    checkCombo,
    calculateEnhancementBonus,
    applyEventEffect,
    reshuffleAdventurerDeck,
    checkGameEnd,
    shuffleArray
} = require("./gameLogic");

let rooms = {};

function handleSocket(io, socket) {
    
    // Helper kiểm tra combo
    const isStrikeCombo = (cards) => {
        const validCards = cards.filter(c => c.type === "number");
        if (validCards.length < 2) return false;
        const values = validCards.map(c => parseInt(c.value)).sort((a, b) => a - b);
        for (let i = 1; i < values.length; i++) {
            if (values[i] !== values[i-1] + 1) return false;
        }
        return true;
    };
    
    const isStompCombo = (cards) => {
        const validCards = cards.filter(c => c.type === "number");
        if (validCards.length < 2) return false;
        const values = validCards.map(c => parseInt(c.value));
        return values.every(v => v === values[0]);
    };
    
    const isScreamCombo = (cards) => {
        const validCards = cards.filter(c => c.type === "number");
        if (validCards.length < 2) return false;
        const colors = validCards.map(c => c.color);
        return colors.every(c => c === colors[0]);
    };
    
    // THAM GIA PHÒNG
    socket.on("joinGame", ({ roomId, name }) => {
        socket.join(roomId);
        
        if (!rooms[roomId]) {
            rooms[roomId] = {
                id: roomId,
                players: [],
                table: [],
                adventurerDeck: [],
                monsterDeck: [],
                discardPile: [],
                monsterDiscard: [],
                currentTurn: 0,
                status: "waiting",
                adventurerShuffleCount: 0,
                pendingEvents: []  // Mảng các event đang chờ
            };
        }
        
        const game = rooms[roomId];
        const playerName = name || `Player ${game.players.length + 1}`;
        
        game.players.push({
            id: socket.id,
            name: playerName,
            hand: [],
            enhancements: [],
            score: 0,
            hasDrawn: false,
            hasAttacked: false,
            pendingDiscard: false,
            pendingAttackCards: null,
            pendingTargetId: null
        });
        
        io.to(roomId).emit("updateGame", game);
        socket.emit("notification", `Chào mừng ${playerName} vào phòng!`);
    });
    
    // BẮT ĐẦU GAME
    socket.on("startGame", (roomId) => {
        const game = rooms[roomId];
        if (!game || game.status !== "waiting") return;
        
        game.adventurerDeck = createAdventurerDeck();
        game.monsterDeck = createDragonwoodDeck(game.players.length);
        game.discardPile = [];
        game.monsterDiscard = [];
        game.adventurerShuffleCount = 0;
        game.pendingEvents = [];
        
        game.players.forEach(p => { 
            p.hand = game.adventurerDeck.splice(0, 5);
            p.enhancements = [];
            p.score = 0;
            p.hasDrawn = false;
            p.hasAttacked = false;
            p.pendingDiscard = false;
            p.pendingAttackCards = null;
            p.pendingTargetId = null;
        });
        
        // Lật 5 lá ra bàn (Landscape)
        game.table = [];
        while (game.table.length < 5 && game.monsterDeck.length > 0) {
            const card = game.monsterDeck.shift();
            game.table.push(card);
            
            if (card.type === "event") {
                game.pendingEvents.push(card);
                io.to(roomId).emit("notification", `⚠️ SỰ KIỆN "${card.name}" xuất hiện trên bàn! Cần kích hoạt trước khi chơi tiếp.`);
            }
        }
        
        game.status = "playing";
        game.currentTurn = 0;
        
        io.to(roomId).emit("updateGame", game);
        io.to(roomId).emit("notification", "🎲 TRÒ CHƠI BẮT ĐẦU! 🎲");
    });
    
    // SỬ DỤNG LADYBUG
    socket.on("useLadybug", ({ roomId, cardId }) => {
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const player = game.players.find(p => p.id === socket.id);
        if (!player) return;
        
        if (player.hasDrawn || player.hasAttacked) {
            socket.emit("notification", "❌ Bạn đã thực hiện hành động trong lượt này!");
            return;
        }
        
        if (game.pendingEvents && game.pendingEvents.length > 0) {
            socket.emit("notification", `❌ Còn ${game.pendingEvents.length} sự kiện đang chờ! Hãy kích hoạt hết trước!`);
            return;
        }
        
        const cardIndex = player.hand.findIndex(c => c.id === cardId && c.type === "lucky");
        if (cardIndex === -1) return;
        
        const ladybugCard = player.hand.splice(cardIndex, 1)[0];
        game.discardPile.push(ladybugCard);
        
        for (let i = 0; i < 2; i++) {
            if (game.adventurerDeck.length === 0) {
                reshuffleAdventurerDeck(game);
            }
            if (game.adventurerDeck.length > 0) {
                player.hand.push(game.adventurerDeck.shift());
            }
        }
        
        player.hasDrawn = true;
        io.to(roomId).emit("notification", `🍀 ${player.name} đã sử dụng LADYBUG và rút 2 lá!`);
        io.to(roomId).emit("updateGame", game);
    });
    
    // RÚT BÀI (RELOAD)
    socket.on("drawCard", (roomId) => {
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const player = game.players[game.currentTurn];
        if (player.id !== socket.id) return;
        
        if (player.hasDrawn || player.hasAttacked) {
            socket.emit("notification", "❌ Bạn đã thực hiện hành động trong lượt này!");
            return;
        }
        
        if (game.pendingEvents && game.pendingEvents.length > 0) {
            socket.emit("notification", `❌ Còn ${game.pendingEvents.length} sự kiện đang chờ! Hãy kích hoạt hết trước khi rút bài!`);
            return;
        }
        
        if (player.hand.length >= 9) {
            socket.emit("notification", "❌ Tay bạn đã đầy (9 lá)! Hãy tấn công hoặc kết thúc lượt.");
            return;
        }
        
        if (game.adventurerDeck.length === 0) {
            const reshuffled = reshuffleAdventurerDeck(game);
            if (!reshuffled) {
                socket.emit("notification", "❌ Hết bài và không thể xào!");
                return;
            }
            io.to(roomId).emit("notification", "🃏 Xào lại bộ bài Adventurer!");
        }
        
        const card = game.adventurerDeck.shift();
        
        if (card.type === "lucky") {
            game.discardPile.push(card);
            const drawnCards = [];
            for (let i = 0; i < 2; i++) {
                if (game.adventurerDeck.length === 0) {
                    reshuffleAdventurerDeck(game);
                }
                if (game.adventurerDeck.length > 0) {
                    const newCard = game.adventurerDeck.shift();
                    player.hand.push(newCard);
                    drawnCards.push(newCard.name || `${newCard.value} ${newCard.color}`);
                }
            }
            player.hasDrawn = true;
            io.to(roomId).emit("notification", `🍀 ${player.name} rút trúng LADYBUG! Bỏ nó và rút 2 lá: ${drawnCards.join(", ")}`);
        } else {
            player.hand.push(card);
            player.hasDrawn = true;
            io.to(roomId).emit("notification", `📖 ${player.name} rút 1 lá bài.`);
        }
        
        io.to(roomId).emit("updateGame", game);
    });
    
    // KÍCH HOẠT SỰ KIỆN
    socket.on("triggerEvent", ({ roomId, eventId }) => {
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const player = game.players[game.currentTurn];
        if (player.id !== socket.id) return;
        
        if (player.hasDrawn || player.hasAttacked) {
            socket.emit("notification", "❌ Bạn đã thực hiện hành động trong lượt này! Phải kích hoạt event trước!");
            return;
        }
        
        // Tìm event trong danh sách đang chờ
        const eventIndex = game.pendingEvents.findIndex(e => e.id === eventId);
        if (eventIndex === -1) {
            socket.emit("notification", "❌ Không tìm thấy sự kiện này!");
            return;
        }
        
        const eventCard = game.pendingEvents[eventIndex];
        
        io.to(roomId).emit("notification", `⚠️ ${player.name} kích hoạt SỰ KIỆN: ${eventCard.name}!`);
        applyEventEffect(game, eventCard, io, roomId);
        
        // Xóa event khỏi bàn và khỏi danh sách đang chờ
        game.table = game.table.filter(c => c.id !== eventCard.id);
        game.pendingEvents.splice(eventIndex, 1);
        game.monsterDiscard.push(eventCard);
        
        // Rút bài thay thế nếu cần (giữ 5 lá trên bàn)
        while (game.table.length < 5 && game.monsterDeck.length > 0) {
            let newCard = game.monsterDeck.shift();
            game.table.push(newCard);
            if (newCard.type === "event") {
                game.pendingEvents.push(newCard);
                io.to(roomId).emit("notification", `⚠️ SỰ KIỆN "${newCard.name}" xuất hiện trên bàn!`);
            }
        }
        
        // Kiểm tra nếu vẫn còn event đang chờ
        if (game.pendingEvents.length > 0) {
            io.to(roomId).emit("notification", `⚠️ Còn ${game.pendingEvents.length} sự kiện chưa kích hoạt!`);
        }
        
        io.to(roomId).emit("updateGame", game);
    });
    
    // TẤN CÔNG (CAPTURE)
    socket.on("attackMonster", ({ roomId, cardIds, monsterId, selectedCombo }) => {
        console.log("🔥 attackMonster received:", { roomId, cardIds, monsterId, selectedCombo });
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const player = game.players[game.currentTurn];
        if (player.id !== socket.id) return;
        
        if (player.hasAttacked || player.hasDrawn) {
            socket.emit("notification", "❌ Bạn chỉ được thực hiện 1 hành động mỗi lượt!");
            return;
        }
        
        if (game.pendingEvents && game.pendingEvents.length > 0) {
            socket.emit("notification", `❌ Còn ${game.pendingEvents.length} sự kiện đang chờ! Hãy kích hoạt hết trước khi tấn công!`);
            return;
        }
        
        const targetIndex = game.table.findIndex(m => m.id === monsterId);
        if (targetIndex === -1) {
            socket.emit("notification", "❌ Mục tiêu không tồn tại!");
            return;
        }
        
        const targetCard = game.table[targetIndex];
        const attackCards = player.hand.filter(c => cardIds.includes(c.id));
        
        if (attackCards.length === 0) {
            socket.emit("notification", "❌ Chưa chọn bài để tấn công!");
            return;
        }
        
        // Kiểm tra combo
        // let combo = null;
        // if (selectedCombo) {
        //     const isValidCombo = (selectedCombo === "strike" && isStrikeCombo(attackCards)) ||
        //                           (selectedCombo === "stomp" && isStompCombo(attackCards)) ||
        //                           (selectedCombo === "scream" && isScreamCombo(attackCards));
        //     if (isValidCombo) {
        //         combo = selectedCombo.toUpperCase();
        //     } else {
        //         socket.emit("notification", "❌ Combo bạn chọn không hợp lệ với bài đã chọn!");
        //         return;
        //     }
        // } else {
        //     combo = checkCombo(attackCards);
        // }
        
        // if (!combo || combo === "INVALID") {
        //     socket.emit("notification", "❌ Combo không hợp lệ! (cần Strike/Stomp/Scream)");
        //     return;
        // }

        // Kiểm tra combo
        let combo = null;
        if (selectedCombo) {
            // Nếu selectedCombo là "single" hoặc không hợp lệ, dùng strike mặc định
            let comboToCheck = selectedCombo;
            if (selectedCombo === "single") {
                comboToCheck = "strike";
            }
            
            const isValidCombo = (comboToCheck === "strike" && isStrikeCombo(attackCards)) ||
                                (comboToCheck === "stomp" && isStompCombo(attackCards)) ||
                                (comboToCheck === "scream" && isScreamCombo(attackCards));
            
            // Nếu chỉ có 1 lá bài, cho phép tấn công (coi như strike)
            if (attackCards.filter(c => c.type === "number").length === 1) {
                combo = "STRIKE";
            } else if (isValidCombo) {
                combo = comboToCheck.toUpperCase();
            } else {
                socket.emit("notification", "❌ Combo bạn chọn không hợp lệ với bài đã chọn!");
                return;
            }
        } else {
            combo = checkCombo(attackCards);
        }

        if (!combo || combo === "INVALID") {
            // Nếu chỉ có 1 lá bài, cho phép tấn công (coi như strike)
            if (attackCards.filter(c => c.type === "number").length === 1) {
                combo = "STRIKE";
            } else {
                socket.emit("notification", "❌ Combo không hợp lệ! (cần Strike/Stomp/Scream)");
                return;
            }
        }
        
        const diceCount = Math.min(attackCards.filter(c => c.type === "number").length, 6);
        const rolls = rollDice(diceCount);
        const diceTotal = rolls.reduce((a, b) => a + b, 0);
        const bonus = calculateEnhancementBonus(player.enhancements, combo.toLowerCase());
        const totalRoll = diceTotal + bonus;
        const required = targetCard[combo.toLowerCase()] || 999;
        
        const resultMessage = {
            player: player.name,
            monster: targetCard,
            combo: combo,
            dice: rolls,
            diceTotal: diceTotal,
            bonus: bonus,
            total: totalRoll,
            required: required,
            win: totalRoll >= required
        };
        
        // Gửi dice roll trước
        io.to(roomId).emit("diceRoll", {
            player: player.name,
            dice: rolls,
            diceTotal: diceTotal,
            bonus: bonus,
            total: totalRoll,
            required: required,
            combo: combo,
            monsterName: targetCard.name
        });
        
        // Xử lý kết quả sau 1.5 giây
        setTimeout(() => {
            const currentGame = rooms[roomId];
            if (!currentGame || currentGame.status !== "playing") return;
            
            const currentPlayer = currentGame.players.find(p => p.id === player.id);
            if (!currentPlayer) return;
            
            const currentTargetIndex = currentGame.table.findIndex(m => m.id === targetCard.id);
            
            if (totalRoll >= required) {
                // THẮNG
                if (targetCard.type === "creature") {
                    currentPlayer.score += targetCard.points;
                    targetCard.owner = currentPlayer.id;
                    currentGame.monsterDiscard.push(targetCard);
                    io.to(roomId).emit("notification", `🎉 ${currentPlayer.name} đã thu phục ${targetCard.name} (+${targetCard.points} điểm)!`);
                } 
                else if (targetCard.type === "enhancement") {
                    currentPlayer.enhancements.push(targetCard);
                    io.to(roomId).emit("notification", `✨ ${currentPlayer.name} đã nhận được Cường hóa: ${targetCard.name}!`);
                }
                
                if (currentTargetIndex !== -1) {
                    currentGame.table.splice(currentTargetIndex, 1);
                }
                
                // Rút bài thay thế
                while (currentGame.table.length < 5 && currentGame.monsterDeck.length > 0) {
                    let newCard = currentGame.monsterDeck.shift();
                    currentGame.table.push(newCard);
                    if (newCard.type === "event") {
                        currentGame.pendingEvents.push(newCard);
                        io.to(roomId).emit("notification", `⚠️ SỰ KIỆN "${newCard.name}" xuất hiện trên bàn!`);
                    }
                }
                
                // Bỏ bài đã dùng
                attackCards.forEach(card => {
                    currentGame.discardPile.push(card);
                    currentPlayer.hand = currentPlayer.hand.filter(c => c.id !== card.id);
                });
                
                currentPlayer.hasAttacked = true;
                
            } else {
                // THUA
                currentPlayer.pendingDiscard = true;
                currentPlayer.pendingAttackCards = [...attackCards];
                
                const handCardsForDiscard = currentPlayer.hand.map(c => ({ 
                    id: c.id, 
                    value: c.value, 
                    color: c.color, 
                    type: c.type,
                    name: c.name 
                }));

                // Gửi cho NGƯỜI CHƠI THUA (socket, không phải io)
                socket.emit("needDiscard", {
                    message: `Tấn công thất bại! Hãy chọn 1 lá bài để bỏ làm penalty.`,
                    hand: handCardsForDiscard
                });
                
                // io.to(roomId).emit("needDiscard", {
                //     message: `Tấn công thất bại! Hãy chọn 1 lá bài để bỏ làm penalty.`,
                //     hand: handCardsForDiscard
                // });
                
                io.to(roomId).emit("notification", `${currentPlayer.name} tấn công thất bại! Đang chọn bài để bỏ...`);
                io.to(roomId).emit("updateGame", currentGame);
                return;
            }
            
            io.to(roomId).emit("battleResult", resultMessage);
            
            const ended = checkGameEnd(currentGame, io, roomId);
            if (!ended) {
                io.to(roomId).emit("updateGame", currentGame);
            }
        }, 1500);
    });
    
    // XỬ LÝ PENALTY
    socket.on("discardPenalty", ({ roomId, cardId }) => {
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const player = game.players[game.currentTurn];
        if (!player || player.id !== socket.id) return;
        
        if (!player.pendingDiscard) {
            socket.emit("notification", "❌ Không có penalty đang chờ xử lý!");
            return;
        }
        
        const cardToDiscard = player.hand.find(c => c.id === cardId);
        if (!cardToDiscard) {
            socket.emit("notification", "❌ Không tìm thấy lá bài để bỏ!");
            return;
        }
        
        game.discardPile.push(cardToDiscard);
        player.hand = player.hand.filter(c => c.id !== cardId);
        
        player.hasAttacked = true;
        player.pendingDiscard = false;
        player.pendingAttackCards = null;
        
        io.to(roomId).emit("notification", `😖 ${player.name} thua trận và mất 1 lá bài!`);
        
        const ended = checkGameEnd(game, io, roomId);
        if (!ended) {
            io.to(roomId).emit("updateGame", game);
        }
    });
    
    // KẾT THÚC LƯỢT
    socket.on("endTurn", (roomId) => {
        const game = rooms[roomId];
        if (!game || game.status !== "playing") return;
        
        const currentPlayer = game.players[game.currentTurn];
        if (currentPlayer.id !== socket.id) return;
        
        currentPlayer.hasDrawn = false;
        currentPlayer.hasAttacked = false;
        currentPlayer.pendingDiscard = false;
        currentPlayer.pendingAttackCards = null;
        
        game.currentTurn = (game.currentTurn + 1) % game.players.length;
        
        io.to(roomId).emit("notification", `🔄 Kết thúc lượt của ${currentPlayer.name}. Đến lượt ${game.players[game.currentTurn].name}`);
        io.to(roomId).emit("updateGame", game);
    });
    
    // NGẮT KẾT NỐI
    socket.on("disconnect", () => {
        for (const roomId in rooms) {
            const game = rooms[roomId];
            const playerIndex = game.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                const playerName = game.players[playerIndex].name;
                game.players.splice(playerIndex, 1);
                io.to(roomId).emit("notification", `🚪 ${playerName} đã rời phòng.`);
                
                if (game.players.length === 0) {
                    delete rooms[roomId];
                } else {
                    if (game.currentTurn >= game.players.length) {
                        game.currentTurn = 0;
                    }
                    io.to(roomId).emit("updateGame", game);
                }
                break;
            }
        }
    });
}

module.exports = { handleSocket };