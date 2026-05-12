// ========== ĐƯỜNG DẪN HÌNH ẢNH ==========
function getAdventurerImage(color, value) {
    let colorFolder = color;
    if (color === "yellow") colorFolder = "orange";
    return `/images/cards/adventurer/${colorFolder}/${value}.png`;
}

function getLadybugImage() {
    return `/images/cards/adventurer/ladybug/ladybug.png`;
}

function getCardBackImage(cardType) {
    if (cardType === "number" || cardType === "lucky") {
        return `/images/back/adventurerback.png`;
    } else {
        return `/images/back/dragonwoodback.png`;
    }
}

function getCardImage(card) {
    if (card.type === "number") {
        return getAdventurerImage(card.color, card.value);
    }
    if (card.type === "lucky") {
        return getLadybugImage();
    }
    return null;
}