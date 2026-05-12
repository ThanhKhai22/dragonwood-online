// ========== HOVER PREVIEW CARD ==========
let hoverPreview = null;
let hoverTimeout = null;

function showCardPreview(card, x, y, size = "medium") {
    hideCardPreview();
    
    hoverTimeout = setTimeout(() => {
        const imageUrl = getCardImage(card);
        if (!imageUrl) return;
        
        const preview = document.createElement("div");
        preview.className = `card-hover-preview ${size}`;
        
        let left = x + 20;
        let top = y + 20;
        
        if (left + 250 > window.innerWidth) left = x - 260;
        if (top + 350 > window.innerHeight) top = y - 360;
        
        preview.style.left = left + "px";
        preview.style.top = top + "px";
        preview.style.position = "fixed";
        preview.style.zIndex = "99999";
        preview.style.backgroundColor = "#1a1a2e";
        preview.style.borderRadius = "12px";
        preview.style.border = "3px solid #ffd43b";
        preview.style.boxShadow = "0 10px 30px rgba(0,0,0,0.5)";
        preview.style.overflow = "hidden";
        
        let cardName = card.name || `${card.value} ${card.color}`;
        let cardExtra = "";
        if (card.type === "number") {
            cardExtra = `<span style="color: #ffd43b;"> (${card.value})</span>`;
        } else if (card.type === "creature") {
            cardExtra = `<span style="color: #f1c40f;"> 🏆 ${card.points} VP</span>`;
        } else if (card.type === "enhancement") {
            cardExtra = `<span style="color: #9b59b6;"> ✨ Cường hóa</span>`;
        } else if (card.type === "event") {
            cardExtra = `<span style="color: #e67e22;"> ⚡ Sự kiện</span>`;
        }
        
        let imgWidth, imgHeight;
        if (size === "large") {
            imgWidth = "240px";
            imgHeight = "336px";
        } else if (size === "medium") {
            imgWidth = "180px";
            imgHeight = "252px";
        } else {
            imgWidth = "120px";
            imgHeight = "168px";
        }
        
        preview.style.width = imgWidth;
        preview.style.height = imgHeight;
        
        preview.innerHTML = `
            <div style="width: 100%; height: 100%; display: flex; flex-direction: column;">
                <div style="flex: 1; background-image: url('${imageUrl}'); background-size: contain; background-position: center; background-repeat: no-repeat; background-color: #1a1a2e;">
                </div>
                <div style="text-align: center; padding: 5px; font-size: 11px; background: #2c2c3e;">
                    <strong>${cardName}</strong>${cardExtra}
                </div>
            </div>
        `;
        
        document.body.appendChild(preview);
        hoverPreview = preview;
    }, 300);
}

function hideCardPreview() {
    if (hoverTimeout) {
        clearTimeout(hoverTimeout);
        hoverTimeout = null;
    }
    if (hoverPreview) {
        hoverPreview.remove();
        hoverPreview = null;
    }
}