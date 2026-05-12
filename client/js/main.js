// client/js/main.js
console.log("[MAIN] Loading main.js...");

// Khởi tạo âm thanh
if (typeof AudioManager !== 'undefined') {
    AudioManager.init();
}

// Biến để theo dõi đã kích hoạt âm thanh chưa
let audioActivated = false;

// Hàm kích hoạt âm thanh khi người dùng click chuột
function activateAudioOnUserInteraction() {
    if (audioActivated) return;
    audioActivated = true;
    
    console.log("[MAIN] User interacted - activating audio");
    
    // Phát nhạc nền
    if (typeof AudioManager !== 'undefined') {
        AudioManager.playBackgroundMusic();
    }
    
    // Gỡ bỏ event listeners sau khi đã kích hoạt
    document.removeEventListener('click', activateAudioOnUserInteraction);
    document.removeEventListener('touchstart', activateAudioOnUserInteraction);
    document.removeEventListener('keydown', activateAudioOnUserInteraction);
}

// Đợi người dùng tương tác để kích hoạt âm thanh
document.addEventListener('click', activateAudioOnUserInteraction);
document.addEventListener('touchstart', activateAudioOnUserInteraction);
document.addEventListener('keydown', activateAudioOnUserInteraction);

// Hàm gọi renderGame an toàn
function safeRenderGame(game) {
    if (typeof renderGame === 'function') {
        renderGame(game);
    } else {
        console.log("[MAIN] renderGame chưa sẵn sàng, thử lại sau 100ms...");
        setTimeout(() => safeRenderGame(game), 100);
    }
}

function setupSocketEvents() {
    if (!socket) {
        setTimeout(setupSocketEvents, 100);
        return;
    }
    
    socket.on("needDiscard", (data) => {
        console.log("[MAIN] needDiscard received");
        if (data.hand && data.hand.length > 0 && typeof showPenaltyModal === 'function') {
            showPenaltyModal(data.hand, (cardId) => {
                socket.emit("discardPenalty", { roomId: "room1", cardId });
                if (typeof AudioManager !== 'undefined') AudioManager.play('discard');
            });
        }
    });
    
    socket.on("notification", (message) => {
        const resultDiv = document.getElementById("result");
        if (resultDiv) {
            const timestamp = new Date().toLocaleTimeString();
            resultDiv.innerHTML = `[${timestamp}] ${message}\n` + (resultDiv.innerHTML || "");
        }
    });
    
    socket.on("battleResult", (data) => {
        console.log("[MAIN] battleResult received:", data.win ? "WIN" : "LOSE");
        
        if (typeof AudioManager !== 'undefined') {
            AudioManager.play(data.win ? 'victory' : 'defeat');
        }
        
        const resultDiv = document.getElementById("result");
        if (resultDiv) {
            const timestamp = new Date().toLocaleTimeString();
            const diceText = data.dice ? `[${data.dice.join(", ")}]` : "[]";
            const resultText = `
[${timestamp}] 📊 ${data.player} → ${data.monster?.name || "???"}
  🎲 Combo: ${data.combo} | Xúc xắc: ${diceText} = ${data.diceTotal || 0}
  ✨ Bonus: +${data.bonus || 0} | Tổng: ${data.total || 0} / ${data.required || 0}
  🏆 ${data.win ? "✅ THẮNG!" : "❌ THUA!"}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
            resultDiv.innerHTML = resultText + resultDiv.innerHTML;
        }
    });
    
    // socket.on("gameEnded", (data) => {
    //     console.log("[MAIN] Game ended, winner:", data.winner?.name);
        
    //     if (typeof AudioManager !== 'undefined') {
    //         AudioManager.play('game-win');
    //     }
        
    //     let scoreBoard = `\n🏆 KẾT THÚC TRẬN ĐẤU 🏆\n`;
    //     scoreBoard += `Lý do: ${data.reason}\n`;
    //     scoreBoard += `🥇 Người thắng: ${data.winner?.name}\n━━━━━━━━━━━━━━━━━━━━━━\n`;
    //     if (data.players) {
    //         data.players.forEach(p => {
    //             scoreBoard += `${p.name}: ${p.score} điểm (${p.creatures} quái vật)\n`;
    //         });
    //     }
    //     const resultDiv = document.getElementById("result");
    //     if (resultDiv) {
    //         resultDiv.innerHTML = scoreBoard + "\n" + resultDiv.innerHTML;
    //     }
    //     alert(`🏆 GAME KẾT THÚC!\nNgười thắng: ${data.winner?.name}\nĐiểm: ${data.winner?.score}`);
    // });
    
    socket.on("gameEnded", (data) => {
    console.log("[MAIN] Game ended, winner:", data.winner?.name);
    
    if (typeof AudioManager !== 'undefined') {
        AudioManager.play('game-win');
    }
    
    let scoreBoard = `\n🏆 KẾT THÚC TRẬN ĐẤU 🏆\n`;
    scoreBoard += `Lý do: ${data.reason}\n`;
    scoreBoard += `🥇 Người thắng: ${data.winner?.name}\n━━━━━━━━━━━━━━━━━━━━━━\n`;
    if (data.players) {
        data.players.forEach(p => {
            scoreBoard += `${p.name}: ${p.score} điểm (${p.creatures} quái vật)\n`;
        });
    }
    const resultDiv = document.getElementById("result");
    if (resultDiv) {
        resultDiv.innerHTML = scoreBoard + "\n" + resultDiv.innerHTML;
    }
    // BỎ ALERT - thay bằng thông báo trong log
    // alert(`🏆 GAME KẾT THÚC!\nNgười thắng: ${data.winner?.name}\nĐiểm: ${data.winner?.score}`);
});

    socket.on("updateGame", (game) => {
        console.log("[MAIN] updateGame received");
        window.currentGame = game;
        
        if (typeof window.isWaitingForPenalty !== 'undefined' && window.isWaitingForPenalty) {
            const myIndex = game.players.findIndex(p => p.id === socket.id);
            if (game.currentTurn !== myIndex && typeof closePenaltyModal === 'function') {
                closePenaltyModal();
            }
        }
        
        safeRenderGame(game);
    });
    
    socket.on("diceRoll", (data) => {
        console.log("[MAIN] diceRoll received:", data);
        
        if (typeof AudioManager !== 'undefined') {
            AudioManager.play('dice-roll');
        }
        
        if (typeof showDiceRoll === 'function') {
            showDiceRoll(
                data.dice, 
                data.diceTotal, 
                data.bonus, 
                data.total, 
                data.required, 
                data.combo, 
                data.monsterName,
                data.player
            );
        } else {
            console.error("[MAIN] showDiceRoll is not defined!");
        }
    });
    
    socket.on("joinGame", (data) => {
        console.log("[MAIN] joinGame received");
        if (typeof AudioManager !== 'undefined') AudioManager.play('join-game');
    });
    
    socket.on("leaveGame", (data) => {
        console.log("[MAIN] leaveGame received");
        if (typeof AudioManager !== 'undefined') AudioManager.play('leave-game');
    });
    
    console.log("[MAIN] Socket events ready");
}

setupSocketEvents();

console.log("[MAIN] Main.js loaded");