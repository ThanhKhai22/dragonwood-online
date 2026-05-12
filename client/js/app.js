// client/js/app.js

// Lưu ID của host (người đầu tiên join)
let hostId = null;

function join() {
    const nameInput = document.getElementById("name");
    const name = nameInput ? nameInput.value.trim() : "";
    if (!name) {
        socket.emit("notification", "Vui lòng nhập tên!");
        return;
    }
    if (typeof AudioManager !== 'undefined') AudioManager.play('click');
    socket.emit("joinGame", { roomId: "room1", name });
    document.getElementById("setup").style.display = "none";
}

function start() {
    // Chỉ host mới được bắt đầu
    if (socket.id !== hostId) {
        socket.emit("notification", "⚠️ Chỉ host mới có thể bắt đầu game!");
        return;
    }
    
    if (typeof AudioManager !== 'undefined') {
        AudioManager.play('start-game');
    }
    socket.emit("startGame", "room1");
}

function endTurn() {
    const game = window.currentGame;
    if (!game) return;
    
    const me = game.players.find(p => p.id === socket.id);
    if (!me) return;
    
    if (!me.hasDrawn && !me.hasAttacked) {
        socket.emit("notification", "⚠️ Bạn chưa thực hiện hành động nào! Hãy rút bài hoặc tấn công trước khi kết thúc lượt.");
        return;
    }
    
    if (typeof AudioManager !== 'undefined') AudioManager.play('turn-start');
    socket.emit("endTurn", "room1");
}

function copyInviteLink() {
    if (typeof AudioManager !== 'undefined') AudioManager.play('click');
    const link = window.location.href;
    navigator.clipboard.writeText(link);
    socket.emit("notification", "✅ Đã copy link mời bạn bè!");
}

// Cập nhật hostId khi nhận danh sách người chơi
function updateHost(game) {
    if (game && game.players && game.players.length > 0) {
        hostId = game.players[0].id;
        
        // Cập nhật trạng thái nút "Bắt đầu"
        const startBtn = document.getElementById("startBtn");
        if (startBtn) {
            const isHost = (socket.id === hostId);
            startBtn.disabled = !isHost;
            startBtn.style.opacity = isHost ? "1" : "0.5";
            startBtn.style.cursor = isHost ? "pointer" : "not-allowed";
            
            // Nếu game đã bắt đầu, disable luôn
            if (game.status === "playing") {
                startBtn.disabled = true;
                startBtn.style.opacity = "0.5";
            }
        }
    }
}

// Lắng nghe updateGame để cập nhật host
if (typeof socket !== 'undefined') {
    socket.on("updateGame", (game) => {
        updateHost(game);
    });
}

window.join = join;
window.start = start;
window.endTurn = endTurn;
window.copyInviteLink = copyInviteLink;
