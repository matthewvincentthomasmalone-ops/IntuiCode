class Snake {
  constructor(size = 20) {
    this.size = size;
    this.reset();
  }

  reset() {
    this.body = [{ x: 10, y: 10 }];
    this.direction = { x: 1, y: 0 };
    this.score = 0;
  }

  get head() {
    return this.body[0];
  }

  move(food) {
    const next = { x: this.head.x + this.direction.x, y: this.head.y + this.direction.y };
    this.body.unshift(next);
    if (next.x === food.x && next.y === food.y) {
      this.score += 10;
      return true;
    }
    this.body.pop();
    return false;
  }

  hitSelf() {
    const [head, ...rest] = this.body;
    return rest.some((part) => part.x === head.x && part.y === head.y);
  }

  static random(max) {
    return Math.floor(Math.random() * max);
  }
}

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const CELL = 20;
const snake = new Snake();
let food = { x: 5, y: 5 };
let paused = false;

const KEYS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

document.addEventListener("keydown", (e) => {
  if (e.key === " ") {
    paused = !paused;
  } else if (KEYS[e.key]) {
    snake.direction = KEYS[e.key];
  }
});

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "green";
  for (const part of snake.body) {
    ctx.fillRect(part.x * CELL, part.y * CELL, CELL - 1, CELL - 1);
  }
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#333";
  ctx.font = "16px sans-serif";
  ctx.fillText(`Score: ${snake.score}`, 10, 20);
}

const loop = setInterval(() => {
  if (paused) return;
  if (snake.move(food)) {
    food = { x: Snake.random(20), y: Snake.random(20) };
  }
  const { x, y } = snake.head;
  if (x < 0 || y < 0 || x >= 20 || y >= 20 || snake.hitSelf()) {
    clearInterval(loop);
    alert("Game over! Score: " + snake.score);
    return;
  }
  draw();
}, 120);
