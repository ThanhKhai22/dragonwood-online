const socket = io();

socket.on("updateGame", (game) => {
    window.currentGame = game;
    renderGame(game);
});

socket.on("battleResult", (data) => {
    document.getElementById("result").innerText = 
        `${data.player} tấn công ${data.monster.name}\n` +
        `Combo: ${data.combo} | Tổng Roll: ${data.total} vs Target: ${data.target}\n` +
        `Kết quả: ${data.win ? "THẮNG" : "THUA"}`;
});

socket.on("needDiscard", (cardIds) => {
    window.discardMode = true;
    window.discardOptions = cardIds;
    // alert("Bạn thua trận! Hãy chọn 1 lá bài để bỏ.");
    renderGame(window.currentGame);
});