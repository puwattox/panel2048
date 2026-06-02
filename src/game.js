class Game {
  constructor() {
    this.size = 4;
    this.board = [];
    this.score = 0;
    this.bestScore = this.loadBestScore();
    this.won = false;
    this.over = false;

    this.shuffleCharges = 3;
    this.lastMilestone = 0;

    this.gridEl = document.getElementById('grid');
    this.scoreEl = document.getElementById('score');
    this.bestEl = document.getElementById('best');
    this.messageEl = document.getElementById('message');
    this.messageTextEl = document.getElementById('message-text');
    this.messageBtnEl = document.getElementById('message-btn');
    this.shuffleBtnEl = document.getElementById('shuffle');
    this.shuffleCountEl = document.getElementById('shuffle-count');

    this.setupGrid();
    this.bindEvents();
    this.init();
  }

  setupGrid() {
    this.gridEl.innerHTML = '';
    for (let i = 0; i < this.size * this.size; i++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      this.gridEl.appendChild(cell);
    }
  }

  bindEvents() {
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));

    // iOS Safari対策: document全体でtouchmoveを抑止
    document.addEventListener('touchmove', (e) => {
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    let touchStartX = null;
    let touchStartY = null;
    const swipeSurface = this.gridEl;

    const resetTouch = () => {
      touchStartX = null;
      touchStartY = null;
    };

    swipeSurface.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    swipeSurface.addEventListener('touchend', (e) => {
      if (touchStartX == null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (Math.max(absDx, absDy) < 30) {
        resetTouch();
        return;
      }
      if (absDx > absDy) {
        this.move(dx > 0 ? 'right' : 'left');
      } else {
        this.move(dy > 0 ? 'down' : 'up');
      }
      resetTouch();
    }, { passive: true });
    swipeSurface.addEventListener('touchcancel', resetTouch, { passive: true });

    document.getElementById('new-game').addEventListener('click', () => this.init());
    this.messageBtnEl.addEventListener('click', () => this.init());
    this.shuffleBtnEl.addEventListener('click', () => this.shuffle());
  }

  init() {
    this.board = Array.from({ length: this.size }, () => Array(this.size).fill(0));
    this.score = 0;
    this.won = false;
    this.over = false;
    this.shuffleCharges = 3;
    this.lastMilestone = 0;
    this.messageEl.classList.remove('active');
    this.addRandomTile();
    this.addRandomTile();
    this.updateShuffleUI();
    this.render();
  }

  handleKeyDown(e) {
    const map = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };
    if (map[e.key]) {
      e.preventDefault();
      this.move(map[e.key]);
    }
    if (e.key === ' ') {
      e.preventDefault();
      this.shuffle();
    }
  }

  move(direction) {
    if (this.over) return;

    const prev = this.board.map(r => [...r]);

    const rotated = this.rotateBoard(direction);
    for (let r = 0; r < this.size; r++) {
      const result = this.slideRow(rotated[r]);
      rotated[r] = result.row;
    }
    this.board = this.unrotateBoard(rotated, direction);

    const changed = !this.boardsEqual(prev, this.board);
    if (!changed) return;

    const newTile = this.addRandomTile();
    this.checkShuffleMilestone();
    this.render(newTile);

    if (!this.won && this.checkWin()) {
      this.won = true;
      this.showMessage('You Win!', 'Keep Going');
    }

    if (this.isGameOver()) {
      this.over = true;
      this.showMessage('Game Over!', 'Try Again');
    }
  }

  slideRow(row) {
    const filtered = row.filter(v => v !== 0);
    const merged = [];
    const mergedAt = [];
    let skip = false;

    for (let i = 0; i < filtered.length; i++) {
      if (skip) { skip = false; continue; }
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const val = filtered[i] * 2;
        merged.push(val);
        mergedAt.push(merged.length - 1);
        this.score += val;
        skip = true;
      } else {
        merged.push(filtered[i]);
      }
    }
    while (merged.length < this.size) merged.push(0);
    return { row: merged, mergedAt };
  }

  rotateBoard(direction) {
    const b = this.board;
    const s = this.size;
    const out = Array.from({ length: s }, () => Array(s).fill(0));

    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) {
        switch (direction) {
          case 'left':  out[r][c] = b[r][c]; break;
          case 'right': out[r][c] = b[r][s - 1 - c]; break;
          case 'up':    out[r][c] = b[c][r]; break;
          case 'down':  out[r][c] = b[s - 1 - c][r]; break;
        }
      }
    }
    return out;
  }

  unrotateBoard(rotated, direction) {
    const s = this.size;
    const out = Array.from({ length: s }, () => Array(s).fill(0));

    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) {
        switch (direction) {
          case 'left':  out[r][c] = rotated[r][c]; break;
          case 'right': out[r][s - 1 - c] = rotated[r][c]; break;
          case 'up':    out[c][r] = rotated[r][c]; break;
          case 'down':  out[s - 1 - c][r] = rotated[r][c]; break;
        }
      }
    }
    return out;
  }

  boardsEqual(a, b) {
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++)
        if (a[r][c] !== b[r][c]) return false;
    return true;
  }

  addRandomTile() {
    const empty = [];
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++)
        if (this.board[r][c] === 0) empty.push({ r, c });

    if (empty.length === 0) return null;

    const cell = empty[Math.floor(Math.random() * empty.length)];
    this.board[cell.r][cell.c] = Math.random() < 0.9 ? 2 : 4;
    return cell;
  }

  checkWin() {
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++)
        if (this.board[r][c] === 2048) return true;
    return false;
  }

  isGameOver() {
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++) {
        if (this.board[r][c] === 0) return false;
        if (c + 1 < this.size && this.board[r][c] === this.board[r][c + 1]) return false;
        if (r + 1 < this.size && this.board[r][c] === this.board[r + 1][c]) return false;
      }
    return true;
  }

  shuffle() {
    if (this.over || this.shuffleCharges <= 0) return;

    // Collect all non-zero values
    const values = [];
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++)
        if (this.board[r][c] !== 0) values.push(this.board[r][c]);

    if (values.length === 0) return;

    // Fisher-Yates shuffle the values
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }

    // Collect all positions and shuffle them too
    const allPositions = [];
    for (let r = 0; r < this.size; r++)
      for (let c = 0; c < this.size; c++)
        allPositions.push({ r, c });

    for (let i = allPositions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allPositions[i], allPositions[j]] = [allPositions[j], allPositions[i]];
    }

    // Clear board and place values at shuffled positions
    this.board = Array.from({ length: this.size }, () => Array(this.size).fill(0));
    for (let i = 0; i < values.length; i++) {
      const pos = allPositions[i];
      this.board[pos.r][pos.c] = values[i];
    }

    this.shuffleCharges--;
    this.updateShuffleUI();
    this.render(null, true);

    if (this.isGameOver()) {
      this.over = true;
      this.showMessage('Game Over!', 'Try Again');
    }
  }

  checkShuffleMilestone() {
    const currentMilestone = Math.floor(this.score / 2048);
    if (currentMilestone > this.lastMilestone) {
      const gained = currentMilestone - this.lastMilestone;
      this.shuffleCharges += gained;
      this.lastMilestone = currentMilestone;
      this.updateShuffleUI();
    }
  }

  updateShuffleUI() {
    this.shuffleCountEl.textContent = this.shuffleCharges;
    if (this.shuffleCharges <= 0) {
      this.shuffleBtnEl.classList.add('disabled');
    } else {
      this.shuffleBtnEl.classList.remove('disabled');
    }
  }

  render(newTile = null, shuffled = false) {
    // Remove old tiles
    this.gridEl.querySelectorAll('.tile').forEach(t => t.remove());

    const gridRect = this.gridEl.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(this.gridEl).gap) || 15;
    const pad = parseFloat(getComputedStyle(this.gridEl).paddingLeft) || 15;
    const cellSize = (gridRect.width - pad * 2 - gap * (this.size - 1)) / this.size;

    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const val = this.board[r][c];
        if (val === 0) continue;

        const tile = document.createElement('div');
        const cls = val <= 2048 ? `tile-${val}` : 'tile-super';
        tile.className = `tile ${cls}`;
        tile.textContent = val;

        const left = pad + c * (cellSize + gap);
        const top = pad + r * (cellSize + gap);
        tile.style.width = `${cellSize}px`;
        tile.style.height = `${cellSize}px`;
        tile.style.left = `${left}px`;
        tile.style.top = `${top}px`;

        if (newTile && newTile.r === r && newTile.c === c) {
          tile.classList.add('new');
        }
        if (shuffled) {
          tile.classList.add('shuffled');
        }

        this.gridEl.appendChild(tile);
      }
    }

    this.updateScore();
  }

  updateScore() {
    this.scoreEl.textContent = this.score;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore();
    }
    this.bestEl.textContent = this.bestScore;
  }

  showMessage(text, btnText) {
    this.messageTextEl.textContent = text;
    this.messageBtnEl.textContent = btnText;
    // Delay to let the last render complete
    setTimeout(() => {
      this.messageEl.classList.add('active');
    }, 300);
  }

  saveBestScore() {
    try { localStorage.setItem('best2048', this.bestScore); } catch (e) {}
  }

  loadBestScore() {
    try { return parseInt(localStorage.getItem('best2048')) || 0; } catch (e) { return 0; }
  }
}

document.addEventListener('DOMContentLoaded', () => new Game());
