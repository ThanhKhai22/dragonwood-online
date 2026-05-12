// client/js/ui.js - PHIÊN BẢN HOÀN CHỈNH


// ========== BIẾN GLOBAL ==========
if (!window.selected) window.selected = [];
if (!window.currentGame) window.currentGame = null;
if (!window.discardMode) window.discardMode = false;
if (!window.discardOptions) window.discardOptions = [];

// Các biến này đã có trong penaltyModal.js, chỉ dùng để tránh lỗi undefined
if (typeof window.isWaitingForPenalty === 'undefined') window.isWaitingForPenalty = false;

// ========== HÀM RÚT BÀI TỪ CHỒNG BÀI ==========
function drawCardFromDeck() {
    const game = window.currentGame;
    if (!game) return;
    
    const me = game.players.find(p => p.id === socket.id);
    const myIndex = game.players.findIndex(p => p.id === socket.id);
    const isMyTurn = myIndex === game.currentTurn;
    const hasPendingEvents = game.pendingEvents && game.pendingEvents.length > 0;
    
    if (!isMyTurn) {
        if (typeof AudioManager !== 'undefined') AudioManager.play('click');
        return;
    }
    if (hasPendingEvents) {
        if (typeof AudioManager !== 'undefined') AudioManager.play('click');
        // alert("Có sự kiện đang chờ! Hãy kích hoạt sự kiện trước.");
        return;
    }
    if (me.hasDrawn || me.hasAttacked) {
        if (typeof AudioManager !== 'undefined') AudioManager.play('click');
        // alert("Bạn đã thực hiện hành động trong lượt này!");
        return;
    }
    if (me.hand.length >= 9) {
        if (typeof AudioManager !== 'undefined') AudioManager.play('click');
        // alert("Tay bạn đã đầy 9 lá! Không thể rút thêm.");
        return;
    }
    
    if (typeof AudioManager !== 'undefined') AudioManager.play('draw-card');
    socket.emit("drawCard", "room1");
}

// ========== TIMER ==========
let turnTimer = null;
let timerInterval = null;
let timerSeconds = 60;

function startTurnTimer() {
    if (turnTimer) clearTimeout(turnTimer);
    if (timerInterval) clearInterval(timerInterval);
    
    timerSeconds = 60;
    updateTimerDisplay();
    
    // Hiển thị timer container
    const timerContainer = document.getElementById("timer-container");
    if (timerContainer) timerContainer.style.display = "block";
    
    // Cập nhật mỗi giây
    timerInterval = setInterval(() => {
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            return;
        }
        timerSeconds--;
        updateTimerDisplay();
    }, 1000);
    
    // Timeout sau 60 giây
    turnTimer = setTimeout(() => {
        console.log("Hết thời gian lượt! Tự động rút bài hoặc kết thúc lượt.");
        clearInterval(timerInterval);
        timerInterval = null;
        
        const game = window.currentGame;
        if (!game) return;
        const me = game.players.find(p => p.id === socket.id);
        const myIndex = game.players.findIndex(p => p.id === socket.id);
        const isMyTurn = myIndex === game.currentTurn;
        if (!isMyTurn) return;
        
        if (!me.hasDrawn && !me.hasAttacked && me.hand.length < 9) {
            drawCardFromDeck();
        } else {
            socket.emit("endTurn", "room1");
        }
        
        // Ẩn timer sau khi kết thúc
        const timerContainer = document.getElementById("timer-container");
        if (timerContainer) timerContainer.style.display = "none";
    }, 60000);
}

function stopTurnTimer() {
    if (turnTimer) {
        clearTimeout(turnTimer);
        turnTimer = null;
    }
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    // Ẩn timer container
    const timerContainer = document.getElementById("timer-container");
    if (timerContainer) timerContainer.style.display = "none";
}

function updateTimerDisplay() {
    const timerBar = document.getElementById("timer-bar");
    const timerText = document.getElementById("timer-text");
    if (timerBar) {
        const percent = (timerSeconds / 60) * 100;
        timerBar.style.width = percent + "%";
        // Đổi màu khi gần hết giờ
        if (percent < 20) {
            timerBar.style.background = "#e74c3c";
        } else if (percent < 50) {
            timerBar.style.background = "#e67e22";
        } else {
            timerBar.style.background = "#ffd43b";
        }
    }
    if (timerText) {
        timerText.innerText = timerSeconds + "s";
    }
}

// ========== RENDER GAME ==========
function renderGame(game) {
    if (!game) return;
    window.currentGame = game;
    const container = document.getElementById("game-container");
    if (!container) return;
    container.innerHTML = "";

    const me = game.players.find(p => p.id === socket.id);
    const myIndex = game.players.findIndex(p => p.id === socket.id);
    const isMyTurn = (myIndex === game.currentTurn);
    
    const hasPendingEvents = game.pendingEvents && game.pendingEvents.length > 0;
    const canActivateEvent = isMyTurn && me && !me.hasDrawn && !me.hasAttacked && hasPendingEvents && game.status === "playing";
    const canDrawOrAttack = isMyTurn && me && !me.hasDrawn && !me.hasAttacked && !hasPendingEvents && !window.discardMode && !window.isWaitingForPenalty && game.status === "playing";

    // Cập nhật timer
    if (isMyTurn && game.status === "playing" && !me.hasDrawn && !me.hasAttacked) {
        startTurnTimer();
    } else {
        stopTurnTimer();
    }

    // Nút kết thúc lượt - CHỈ HIỆN KHI ĐÃ THỰC HIỆN HÀNH ĐỘNG
    const endTurnBtn = document.getElementById("endTurnBtn");
    if (endTurnBtn && game.status === "playing" && me) {
        const canEndTurn = isMyTurn && (me.hasDrawn || me.hasAttacked);
        endTurnBtn.disabled = !canEndTurn;
        endTurnBtn.style.opacity = canEndTurn ? "1" : "0.5";
        endTurnBtn.style.cursor = canEndTurn ? "pointer" : "not-allowed";
    } else if (endTurnBtn) {
        endTurnBtn.disabled = true;
        endTurnBtn.style.opacity = "0.5";
        endTurnBtn.style.cursor = "not-allowed";
    }

    // Tính combo (phần này vẫn giữ vì liên quan trực tiếp đến render)
    let comboDisplay = "Chưa chọn";
    let availableCombos = [];
    let selectedLadybugId = null;

    if (me && window.selected.length > 0 && !window.discardMode && !isWaitingForPenalty && canDrawOrAttack) {
        const selectedCards = me.hand.filter(c => window.selected.includes(c.id));
        
        if (selectedCards.some(c => c.type === "lucky")) {
            if (selectedCards.length === 1 && selectedCards[0].type === "lucky") {
                comboDisplay = "🐞 LADYBUG (Dùng để rút bài)";
                selectedLadybugId = selectedCards[0].id;
            } else {
                comboDisplay = "❌ Không thể kết hợp Ladybug với bài khác!";
            }
        } else {
            const validCards = selectedCards.filter(c => c.type === "number");
            if (validCards.length > 0) {
                const values = validCards.map(c => parseInt(c.value)).sort((a, b) => a - b);
                const colors = validCards.map(c => c.color);

                const isStomp = values.every(v => v === values[0]);
                const isStrike = values.every((v, i) => i === 0 || v === values[i-1] + 1);
                const isScream = colors.every(c => c === colors[0]);

                if (isStomp) availableCombos.push({ type: "stomp", name: "STOMP (Giẫm đạp) 👞", value: "stomp" });
                if (isStrike) availableCombos.push({ type: "strike", name: "STRIKE (Đánh trực diện) ⚔️", value: "strike" });
                if (isScream) availableCombos.push({ type: "scream", name: "SCREAM (Tiếng thét) 😱", value: "scream" });
                
                if (availableCombos.length === 0) {
                    comboDisplay = "❌ COMBO KHÔNG HỢP LỆ!";
                } else if (availableCombos.length === 1) {
                    comboDisplay = availableCombos[0].name;
                    window.selectedCombo = availableCombos[0].type;
                } else {
                    comboDisplay = "🔽 CHỌN COMBO:";
                }
            } else if (selectedCards.length > 0) {
                comboDisplay = "❌ Không có bài số hợp lệ!";
            }
        }
    }

    // Thông tin game
    const gameInfoDiv = document.createElement("div");
    gameInfoDiv.style.display = "flex";
    gameInfoDiv.style.justifyContent = "space-between";
    gameInfoDiv.style.alignItems = "center";
    gameInfoDiv.style.padding = "10px";
    gameInfoDiv.style.background = "#111";
    gameInfoDiv.style.borderRadius = "8px";
    gameInfoDiv.style.marginBottom = "10px";
    gameInfoDiv.style.flexWrap = "wrap";
    
    gameInfoDiv.innerHTML = `
        <div style="display: flex; gap: 20px; flex-wrap: wrap;">
            <div style="color:#4dabf7">🎴 Adventurer: ${game.adventurerDeck?.length || 0}</div>
            <div style="color:#adb5bd">🗑️ Discard: ${game.discardPile?.length || 0}</div>
            <div style="color:#69db7c">🐉 Dragonwood: ${game.monsterDeck?.length || 0}</div>
            <div style="color:#ffd43b">🔄 Xào bài lần: ${game.adventurerShuffleCount || 0}/2</div>
            ${hasPendingEvents ? `<div style="color:#e67e22">⚠️ CÒN ${game.pendingEvents.length} SỰ KIỆN ĐANG CHỜ!</div>` : ''}
        </div>
        ${game.status === "ended" ? '<div style="color:#e74c3c; font-weight:bold">🏆 GAME ĐÃ KẾT THÚC 🏆</div>' : ''}
    `;
    container.appendChild(gameInfoDiv);

    // Danh sách người chơi trong phòng
    const playersListDiv = document.createElement("div");
    playersListDiv.style.background = "#1a1a2e";
    playersListDiv.style.padding = "10px";
    playersListDiv.style.borderRadius = "8px";
    playersListDiv.style.marginBottom = "10px";
    playersListDiv.innerHTML = `<strong>👥 Trong phòng (${game.players.length}/4):</strong> ${game.players.map(p => p.name).join(", ")}`;
    container.appendChild(playersListDiv);

    // Điểm số
    const scoreDiv = document.createElement("div");
    scoreDiv.style.display = "flex";
    scoreDiv.style.gap = "15px";
    scoreDiv.style.padding = "10px";
    scoreDiv.style.background = "#1a1a2e";
    scoreDiv.style.borderRadius = "8px";
    scoreDiv.style.marginBottom = "10px";
    scoreDiv.style.flexWrap = "wrap";
    
    game.players.forEach(p => {
        const isCurrent = game.players[game.currentTurn]?.id === p.id;
        scoreDiv.innerHTML += `
            <div style="padding: 5px 10px; background: ${p.id === socket.id ? '#2c2c3e' : '#1e1e2f'}; border-radius: 8px; border-left: 3px solid ${isCurrent ? '#ffd43b' : '#555'}">
                <strong>${p.name} ${p.id === socket.id ? '(BẠN)' : ''}</strong><br>
                <span style="color: #f1c40f">⭐ ${p.score || 0} VP</span>
                ${p.enhancements?.length > 0 ? `<br><span style="color: #9b59b6">✨ +${p.enhancements.length} enh</span>` : ''}
                ${isCurrent ? '<br><span style="color: #ffd43b; font-size: 11px">▶ ĐANG LƯỢT</span>' : ''}
            </div>
        `;
    });
    container.appendChild(scoreDiv);

    // Landscape + Chồng bài
    const centerWrapper = document.createElement("div");
    centerWrapper.style.display = "flex";
    centerWrapper.style.flexDirection = "column";
    centerWrapper.style.alignItems = "center";
    centerWrapper.style.gap = "20px";
    centerWrapper.style.margin = "20px 0";

    // 5 lá bài trên bàn
    const tableDiv = document.createElement("div");
    tableDiv.style.display = "flex";
    tableDiv.style.gap = "15px";
    tableDiv.style.flexWrap = "wrap";
    tableDiv.style.justifyContent = "center";

    if (game.table && game.table.length > 0) {
        game.table.forEach(card => {
            const cardDiv = document.createElement("div");
            
            cardDiv.style.width = "160px";
            cardDiv.style.minHeight = "224px";
            cardDiv.style.border = `3px solid ${getBorderColor(card)}`;
            cardDiv.style.borderRadius = "12px";
            cardDiv.style.background = "#2c2c3e";
            cardDiv.style.padding = "12px";
            cardDiv.style.position = "relative";
            cardDiv.style.display = "flex";
            cardDiv.style.flexDirection = "column";
            cardDiv.style.boxShadow = "0 4px 8px rgba(0,0,0,0.3)";
            
            const topDiv = document.createElement("div");
            topDiv.style.textAlign = "center";
            topDiv.style.marginBottom = "12px";
            topDiv.style.borderBottom = "1px solid #444";
            topDiv.style.paddingBottom = "8px";
            
            const bottomDiv = document.createElement("div");
            bottomDiv.style.display = "flex";
            bottomDiv.style.justifyContent = "space-between";
            bottomDiv.style.alignItems = "flex-start";
            bottomDiv.style.flex = "1";
            
            const leftCol = document.createElement("div");
            leftCol.style.flex = "1";
            leftCol.style.textAlign = "left";
            leftCol.style.fontSize = "12px";
            leftCol.style.paddingRight = "8px";
            
            const rightCol = document.createElement("div");
            rightCol.style.textAlign = "center";
            rightCol.style.minWidth = "45px";
            
            const imageUrl = typeof getCardImage === 'function' ? getCardImage(card) : null;
            
            if (imageUrl && typeof showCardPreview === 'function') {
                cardDiv.addEventListener("mouseenter", (e) => {
                    showCardPreview(card, e.clientX, e.clientY, "large");
                });
                cardDiv.addEventListener("mousemove", (e) => {
                    if (typeof hoverPreview !== 'undefined' && hoverPreview) {
                        let left = e.clientX + 20;
                        let top = e.clientY + 20;
                        if (left + 300 > window.innerWidth) left = e.clientX - 310;
                        if (top + 420 > window.innerHeight) top = e.clientY - 430;
                        hoverPreview.style.left = left + "px";
                        hoverPreview.style.top = top + "px";
                    }
                });
                cardDiv.addEventListener("mouseleave", () => {
                    if (typeof hideCardPreview === 'function') hideCardPreview();
                });
            }
            
            if (card.type === "creature") {
                if (imageUrl) {
                    cardDiv.style.backgroundImage = `url('${imageUrl}')`;
                    cardDiv.style.backgroundSize = "contain";
                    cardDiv.style.backgroundPosition = "center";
                    cardDiv.style.backgroundRepeat = "no-repeat";
                    cardDiv.style.backgroundColor = "#1a1a2e";
                    topDiv.innerHTML = "";
                    leftCol.innerHTML = "";
                    rightCol.innerHTML = "";
                    cardDiv.title = `${card.name} (${card.points} VP) | Strike:${card.strike} Stomp:${card.stomp} Scream:${card.scream}`;
                } else {
                    const dragonMark = card.is_dragon ? '🐉 ' : '👾 ';
                    topDiv.innerHTML = `
                        <div style="font-size: 28px;">${dragonMark}</div>
                        <div style="font-weight: bold; font-size: 16px; margin-top: 4px;">${card.name}</div>
                        ${card.is_dragon ? '<div style="color:#e74c3c; font-size: 11px;">🔥 RỒNG 🔥</div>' : ''}
                    `;
                    leftCol.innerHTML = `
                        <div style="background: #f1c40f20; padding: 6px; border-radius: 6px; text-align: center;">
                            <div style="font-size: 11px; color: #aaa;">GIÁ TRỊ</div>
                            <div style="font-size: 20px; font-weight: bold; color: #f1c40f;">🏆 ${card.points}</div>
                            <div style="font-size: 10px;">VP</div>
                        </div>
                    `;
                    rightCol.innerHTML = `
                        <div style="background: #2c2c3e; padding: 6px; border-radius: 6px;">
                            <div style="display: flex; flex-direction: column; gap: 6px;">
                                <div><span style="color: #e74c3c;">⚔️</span> <strong>${card.strike || 0}</strong></div>
                                <div><span style="color: #3498db;">👞</span> <strong>${card.stomp || 0}</strong></div>
                                <div><span style="color: #9b59b6;">😱</span> <strong>${card.scream || 0}</strong></div>
                            </div>
                        </div>
                    `;
                }
                
                // Kiểm tra hiển thị nút tấn công
                if (canDrawOrAttack && window.selectedCombo && !hasPendingEvents) {
                    const required = card[window.selectedCombo];
                    // Nếu required không tồn tại, thử dùng "strike" cho tấn công đơn
                    let finalRequired = required;
                    if (!finalRequired && window.selectedCombo === "single") {
                        finalRequired = card.strike; // Dùng chỉ số strike mặc định
                    }
                    if (finalRequired) {
                        const attackBtn = document.createElement("button");
                        attackBtn.textContent = `⚔️ Tấn công (cần ${finalRequired})`;
                        attackBtn.style.marginTop = "12px";
                        attackBtn.style.padding = "8px";
                        attackBtn.style.background = "#e74c3c";
                        attackBtn.style.border = "none";
                        attackBtn.style.borderRadius = "6px";
                        attackBtn.style.cursor = "pointer";
                        attackBtn.style.color = "white";
                        attackBtn.style.fontWeight = "bold";
                        attackBtn.style.width = "100%";
                        attackBtn.onclick = () => attack(card.id);
                        cardDiv.appendChild(attackBtn);
                    }
                }
            }
            else if (card.type === "enhancement") {
                if (imageUrl) {
                    cardDiv.style.backgroundImage = `url('${imageUrl}')`;
                    cardDiv.style.backgroundSize = "contain";
                    cardDiv.style.backgroundPosition = "center";
                    cardDiv.style.backgroundRepeat = "no-repeat";
                    cardDiv.style.backgroundColor = "#1a1a2e";
                    topDiv.innerHTML = "";
                    leftCol.innerHTML = "";
                    rightCol.innerHTML = "";
                    cardDiv.title = `${card.name} | ✨ Cường hóa`;
                } else {
                    let effectText = card.effect || "";
                    if (!effectText) {
                        if (card.name === "Friendly Bunny") effectText = "Roll 1 extra die";
                        else if (card.name === "Charmed Potion") effectText = "Use as any card";
                        else if (card.name === "Lightning Bolt") effectText = "Add 4 points (once)";
                        else if (card.name === "Lucky Mushroom") effectText = "Re-roll 1 die";
                        else if (card.name === "Magical Unicorn") effectText = "+1 to all attempts";
                        else if (card.name === "Silver Sword") effectText = "+2 to Strikes";
                        else if (card.name === "Bucket of Spinach") effectText = "+2 to Stomps";
                        else if (card.name === "Ghost Disguise") effectText = "+2 to Screams";
                        else if (card.name === "Cloak of Darkness") effectText = "+2 to all attempts";
                    }
                    topDiv.innerHTML = `
                        <div style="font-size: 28px;">✨</div>
                        <div style="font-weight: bold; font-size: 15px; margin-top: 4px; color: #9b59b6;">${card.name}</div>
                        <div style="font-size: 10px; color: #9b59b6;">Cường hóa</div>
                    `;
                    leftCol.innerHTML = `
                        <div style="background: #9b59b620; padding: 6px; border-radius: 6px;">
                            <div style="font-size: 10px; color: #aaa;">HIỆU ỨNG</div>
                            <div style="font-size: 11px; font-weight: bold; color: #ffd43b; word-break: break-word;">📖 ${effectText}</div>
                        </div>
                    `;
                    rightCol.innerHTML = `
                        <div style="background: #2c2c3e; padding: 6px; border-radius: 6px;">
                            <div style="display: flex; flex-direction: column; gap: 4px;">
                                <div><span style="color: #e74c3c;">⚔️</span> ${card.strike || 0}</div>
                                <div><span style="color: #3498db;">👞</span> ${card.stomp || 0}</div>
                                <div><span style="color: #9b59b6;">😱</span> ${card.scream || 0}</div>
                            </div>
                        </div>
                    `;
                }
                
                if (canDrawOrAttack && window.selectedCombo && !hasPendingEvents) {
                    const required = card[window.selectedCombo];
                    if (required) {
                        const attackBtn = document.createElement("button");
                        attackBtn.textContent = `✨ Thu phục (cần ${required})`;
                        attackBtn.style.marginTop = "12px";
                        attackBtn.style.padding = "8px";
                        attackBtn.style.background = "#9b59b6";
                        attackBtn.style.border = "none";
                        attackBtn.style.borderRadius = "6px";
                        attackBtn.style.cursor = "pointer";
                        attackBtn.style.color = "white";
                        attackBtn.style.fontWeight = "bold";
                        attackBtn.style.width = "100%";
                        attackBtn.onclick = () => {
                            if (typeof attack === 'function') attack(card.id);
                        };
                        cardDiv.appendChild(attackBtn);
                    }
                }
            }
            else if (card.type === "event") {
                let effectText = card.effect || "";
                if (!effectText) {
                    if (card.name === "Quicksand") effectText = "Remove all enhancements from Landscape";
                    else if (card.name === "Sunny Day") effectText = "All players draw 2 cards";
                    else if (card.name === "Thunderstorm") effectText = "All players discard 1 card";
                    else if (card.name === "Wind Storm") effectText = "All players pass 1 card to the right";
                }
                
                topDiv.innerHTML = `
                    <div style="font-size: 28px;">⚡</div>
                    <div style="font-weight: bold; font-size: 16px; margin-top: 4px; color: #e67e22;">${card.name}</div>
                    <div style="font-size: 10px; color: #e67e22;">Sự kiện</div>
                `;
                
                leftCol.innerHTML = `
                    <div style="background: #e67e2220; padding: 8px; border-radius: 6px; width: 100%;">
                        <div style="font-size: 11px; color: #ffd43b; word-break: break-word;">📖 ${effectText}</div>
                    </div>
                `;
                
                rightCol.innerHTML = "";
                
                const isPendingEvent = game.pendingEvents && game.pendingEvents.some(e => e.id === card.id);
                if (canActivateEvent && isPendingEvent) {
                    const eventBtn = document.createElement("button");
                    eventBtn.textContent = `⚡ KÍCH HOẠT SỰ KIỆN`;
                    eventBtn.style.marginTop = "12px";
                    eventBtn.style.padding = "8px";
                    eventBtn.style.background = "#e67e22";
                    eventBtn.style.border = "none";
                    eventBtn.style.borderRadius = "6px";
                    eventBtn.style.cursor = "pointer";
                    eventBtn.style.color = "white";
                    eventBtn.style.fontWeight = "bold";
                    eventBtn.style.width = "100%";
                    eventBtn.onclick = () => {
                        if (typeof triggerEvent === 'function') triggerEvent(card.id);
                    };
                    cardDiv.appendChild(eventBtn);
                }
            }
            
            if (card.type !== "event" || !imageUrl) {
                cardDiv.appendChild(topDiv);
                bottomDiv.appendChild(leftCol);
                bottomDiv.appendChild(rightCol);
                cardDiv.appendChild(bottomDiv);
            }
            
            tableDiv.appendChild(cardDiv);
        });
    } else {
        tableDiv.innerHTML = '<div style="color: #888">Không có quái vật trên bàn</div>';
    }
    centerWrapper.appendChild(tableDiv);

    // Chồng bài (Rút, Bỏ, Rồng)
    const deckArea = document.createElement("div");
    deckArea.style.display = "flex";
    deckArea.style.gap = "30px";
    deckArea.style.justifyContent = "center";
    deckArea.style.marginTop = "10px";

    const canDraw = canDrawOrAttack && me && !me.hasDrawn && !me.hasAttacked && me.hand.length < 9;

    deckArea.innerHTML = `
        <div class="deck-card ${canDraw ? 'draw-deck' : 'disabled'}" onclick="${canDraw ? 'drawCardFromDeck()' : ''}" style="text-align: center; cursor: ${canDraw ? 'pointer' : 'not-allowed'}; opacity: ${canDraw ? '1' : '0.5'};">
            <div class="deck-image" style="width: 80px; height: 112px; background: #1a1a2e; border: 2px solid #ffd43b; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 40px; margin-bottom: 5px;">🎴</div>
            <div class="deck-count" style="font-size: 12px; color: #ffd43b; font-weight: bold;">Rút: ${game.adventurerDeck?.length || 0}</div>
        </div>
        <div class="deck-card" style="text-align: center;">
            <div class="deck-image" style="width: 80px; height: 112px; background: #1a1a2e; border: 2px solid #ffd43b; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 40px; margin-bottom: 5px;">🗑️</div>
            <div class="deck-count" style="font-size: 12px; color: #ffd43b; font-weight: bold;">Bỏ: ${game.discardPile?.length || 0}</div>
        </div>
        <div class="deck-card" style="text-align: center;">
            <div class="deck-image" style="width: 80px; height: 112px; background: #1a1a2e; border: 2px solid #ffd43b; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 40px; margin-bottom: 5px;">🐉</div>
            <div class="deck-count" style="font-size: 12px; color: #ffd43b; font-weight: bold;">Rồng: ${game.monsterDeck?.length || 0}</div>
        </div>
    `;
    centerWrapper.appendChild(deckArea);
    container.appendChild(centerWrapper);

    // Combo area
    const comboArea = document.createElement("div");
    comboArea.style.padding = "10px";
    comboArea.style.background = "#222";
    comboArea.style.textAlign = "center";
    comboArea.style.borderRadius = "8px";
    comboArea.style.margin = "10px 0";
    
    let bonusDisplay = "";
    if (me && me.enhancements && me.enhancements.length > 0 && window.selectedCombo) {
        let bonus = 0;
        let bonusDetails = [];
        me.enhancements.forEach(e => {
            if (e.name === "Magical Unicorn") {
                bonus += 1;
                bonusDetails.push("Unicorn +1");
            } else if (e.name === "Cloak of Darkness") {
                bonus += 2;
                bonusDetails.push("Cloak +2");
            } else if (e.target === window.selectedCombo) {
                bonus += 2;
                bonusDetails.push(`${e.name} +2 ${window.selectedCombo}`);
            }
        });
        if (bonus > 0) {
            bonusDisplay = `<span style="color: #9b59b6">✨ Bonus từ Enhancement: +${bonus} (${bonusDetails.join(", ")})</span>`;
        }
    }

    let comboHTML = `<h3>🎲 Combo: <span style="color: #ffd43b">${comboDisplay}</span></h3>`;
    
    if (availableCombos && availableCombos.length > 1 && !selectedLadybugId) {
        if (window.selectedCombo) {
            const selectedComboName = availableCombos.find(c => c.type === window.selectedCombo)?.name || window.selectedCombo.toUpperCase();
            comboHTML += `
                <div id="combo-selection" style="margin: 10px 0; display: flex; justify-content: center; align-items: center; gap: 10px; flex-wrap: wrap; z-index: 9999; position: relative;">
                    <span style="color: #2ecc71;">✅ Đã chọn: <strong>${selectedComboName}</strong></span>
                    <select id="combo-select" onchange="onComboChange()" style="padding: 8px 12px; border-radius: 6px; background: #3a3a5a; color: white; border: 1px solid #ffd43b; font-size: 14px; cursor: pointer;">
                        <option value="">-- Đổi combo --</option>
                        ${availableCombos.map(c => `<option value="${c.type}" ${window.selectedCombo === c.type ? 'selected' : ''}>${c.name}</option>`).join('')}
                    </select>
                </div>
            `;
        } else {
            comboHTML += `
                <div id="combo-selection" style="margin: 10px 0; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; z-index: 9999; position: relative;">
                    <select id="combo-select" onchange="onComboChange()" style="padding: 8px 12px; border-radius: 6px; background: #3a3a5a; color: white; border: 1px solid #ffd43b; font-size: 14px; cursor: pointer;">
                        <option value="">-- Chọn combo --</option>
                        ${availableCombos.map(c => `<option value="${c.type}">${c.name}</option>`).join('')}
                    </select>
                </div>
            `;
        }
        window.availableCombos = availableCombos;
    } else if (availableCombos && availableCombos.length === 1 && !window.selectedCombo) {
        window.selectedCombo = availableCombos[0].type;
    } else if (window.selectedCombo && availableCombos && availableCombos.length > 0) {
        const selectedComboName = availableCombos.find(c => c.type === window.selectedCombo)?.name || window.selectedCombo.toUpperCase();
        comboHTML += `<div style="margin: 5px 0;"><span style="color: #2ecc71;">✅ Đã chọn: ${selectedComboName}</span></div>`;
    }
    
    comboHTML += bonusDisplay;
    
    if (selectedLadybugId && isMyTurn && canDrawOrAttack && !hasPendingEvents && game.status === "playing") {
        comboHTML += `<div style="margin-top: 10px;"><button onclick="useLadybug('${selectedLadybugId}')" style="background:#27ae60; padding:8px 15px; border:none; border-radius:5px; cursor:pointer; font-weight:bold; color:white">🐞 SỬ DỤNG LADYBUG</button></div>`;
    }
    
    comboArea.style.pointerEvents = "auto";
    comboArea.style.zIndex = "1000";
    comboArea.style.position = "relative";
    comboArea.innerHTML = comboHTML;
    container.appendChild(comboArea);    

    // Bài trên tay người chơi
    for (let idx = 0; idx < game.players.length; idx++) {
        const p = game.players[idx];
        const isThisPlayerMe = p.id === socket.id;
        const playerDiv = document.createElement("div");
        playerDiv.style.marginTop = "20px";
        playerDiv.style.padding = "10px";
        playerDiv.style.background = "#1a1a2e";
        playerDiv.style.borderRadius = "8px";
        playerDiv.innerHTML = `<h4>${p.name} ${isThisPlayerMe ? '(BẠN)' : ''} ${idx === game.currentTurn ? '🔥' : ''} - ${p.hand.length}/9 lá</h4>`;
        
        const handDiv = document.createElement("div");
        handDiv.className = "hand";
        handDiv.style.display = "flex";
        handDiv.style.gap = "10px";
        handDiv.style.flexWrap = "wrap";
        
        if (p.hand && p.hand.length > 0) {
            for (let c = 0; c < p.hand.length; c++) {
                const card = p.hand[c];
                const isSelected = window.selected.includes(card.id);
                const cDiv = document.createElement("div");
                
                const cardImageUrl = typeof getCardImage === 'function' ? getCardImage(card) : null;
                
                if (cardImageUrl) {
                    cDiv.style.backgroundImage = `url('${cardImageUrl}')`;
                    cDiv.style.backgroundSize = "contain";
                    cDiv.style.backgroundPosition = "center";
                    cDiv.style.backgroundRepeat = "no-repeat";
                    cDiv.style.backgroundColor = "#1a1a2e";
                    cDiv.innerHTML = "";
                    
                    if (typeof showCardPreview === 'function') {
                        cDiv.addEventListener("mouseenter", (e) => {
                            showCardPreview(card, e.clientX, e.clientY, "medium");
                        });
                        cDiv.addEventListener("mousemove", (e) => {
                            if (typeof hoverPreview !== 'undefined' && hoverPreview) {
                                let left = e.clientX + 20;
                                let top = e.clientY + 20;
                                if (left + 250 > window.innerWidth) left = e.clientX - 260;
                                if (top + 350 > window.innerHeight) top = e.clientY - 360;
                                hoverPreview.style.left = left + "px";
                                hoverPreview.style.top = top + "px";
                            }
                        });
                        cDiv.addEventListener("mouseleave", () => {
                            if (typeof hideCardPreview === 'function') hideCardPreview();
                        });
                    }
                } else {
                    cDiv.style.border = `2px solid ${typeof getColor === 'function' ? getColor(card.color) : '#fff'}`;
                    cDiv.style.background = "#2c2c3e";
                    if (card.type === "lucky") {
                        cDiv.innerHTML = `🐞<br><small style="font-size:10px">Ladybug</small>`;
                    } else {
                        cDiv.innerHTML = `<b style="font-size:18px">${card.value}</b><br><small>${card.color}</small>`;
                    }
                }
                
                cDiv.style.width = "90px";
                cDiv.style.height = "126px";
                cDiv.style.borderRadius = "8px";
                cDiv.style.border = `2px solid ${isSelected ? '#ffd700' : '#555'}`;
                cDiv.style.boxShadow = isSelected ? '0 0 10px #ffd700' : '0 2px 5px rgba(0,0,0,0.3)';

                const canInteract = isThisPlayerMe && !window.discardMode && !window.isWaitingForPenalty && game.status === "playing" && canDrawOrAttack && !hasPendingEvents;

                cDiv.style.cursor = canInteract ? "pointer" : "default";
                cDiv.style.transition = "transform 0.2s";
                cDiv.style.position = "relative";

                if (isSelected) {
                    cDiv.style.transform = "translateY(-12px)";
                }

                cDiv.title = card.type === "number" ? `${card.value} ${card.color}` : card.name;

                if (canInteract) {
                    cDiv.onclick = (function(cardId) {
                        return function() { 
                            if (typeof toggleCard === 'function') toggleCard(cardId); 
                        };
                    })(card.id);
                }

                handDiv.appendChild(cDiv);
            }
        } else {
            handDiv.innerHTML = '<div style="color:#888">Không có bài</div>';
        }
        
        playerDiv.appendChild(handDiv);
        
        if (p.enhancements && p.enhancements.length > 0) {
            const enhDiv = document.createElement("div");
            enhDiv.style.marginTop = "8px";
            enhDiv.style.fontSize = "11px";
            enhDiv.style.color = "#9b59b6";
            enhDiv.style.borderTop = "1px solid #333";
            enhDiv.style.paddingTop = "5px";
            
            let enhHTML = "✨ Đang sở hữu: ";
            for (let e = 0; e < p.enhancements.length; e++) {
                const enh = p.enhancements[e];
                let effectShort = "";
                if (enh.target === "strike") effectShort = " (+2 Strike)";
                else if (enh.target === "stomp") effectShort = " (+2 Stomp)";
                else if (enh.target === "scream") effectShort = " (+2 Scream)";
                else if (enh.name === "Magical Unicorn") effectShort = " (+1 all)";
                else if (enh.name === "Cloak of Darkness") effectShort = " (+2 all)";
                enhHTML += `<span style="background:#333; padding:2px 6px; border-radius:10px; margin:0 2px;">${enh.name}${effectShort}</span>`;
            }
            enhDiv.innerHTML = enhHTML;
            playerDiv.appendChild(enhDiv);
        }
        
        container.appendChild(playerDiv);
    }
}

// ========== EXPORT ==========
window.renderGame = renderGame;
window.drawCardFromDeck = drawCardFromDeck;
