// 游戏配置
const GRID_SIZE = 20;
const GRID_COUNT = 30;
const CANVAS_SIZE = GRID_SIZE * GRID_COUNT;
const MOVE_SPEED = 150; // 移动间隔毫秒

// 全局变量
let app, snake, food, direction, nextDirection, score, highScore, isPaused, isGameOver;
let lastMoveTime = 0;

// 初始化游戏
async function init() {
    // 创建Pixi应用
    app = new PIXI.Application({
        width: CANVAS_SIZE,
        height: CANVAS_SIZE,
        backgroundColor: 0x16213e,
        antialias: true
    });
    document.getElementById('game-container').appendChild(app.canvas);

    // 加载最高记录
    highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
    document.getElementById('high-score').textContent = highScore;

    // 重置游戏状态
    resetGame();

    // 监听键盘事件
    window.addEventListener('keydown', handleKeydown);

    // 游戏主循环
    app.ticker.add(gameLoop);
}

// 重置游戏
function resetGame() {
    // 清空舞台
    app.stage.removeChildren();

    // 绘制网格背景
    drawGrid();

    // 初始化蛇
    snake = [
        { x: 15, y: 15 },
        { x: 14, y: 15 },
        { x: 13, y: 15 }
    ];
    direction = 'right';
    nextDirection = 'right';

    // 生成食物
    spawnFood();

    // 重置状态
    score = 0;
    isPaused = false;
    isGameOver = false;
    document.getElementById('score').textContent = score;
}

// 绘制网格
function drawGrid() {
    const gridGraphics = new PIXI.Graphics();
    gridGraphics.lineStyle(1, 0x0f3460, 0.2);
    
    for (let i = 0; i <= GRID_COUNT; i++) {
        // 竖线
        gridGraphics.moveTo(i * GRID_SIZE, 0);
        gridGraphics.lineTo(i * GRID_SIZE, CANVAS_SIZE);
        // 横线
        gridGraphics.moveTo(0, i * GRID_SIZE);
        gridGraphics.lineTo(CANVAS_SIZE, i * GRID_SIZE);
    }
    
    gridGraphics.stroke();
    app.stage.addChild(gridGraphics);
}

// 生成食物
function spawnFood() {
    if (food) app.stage.removeChild(food);
    
    let foodX, foodY;
    let isOnSnake;
    
    do {
        isOnSnake = false;
        foodX = Math.floor(Math.random() * GRID_COUNT);
        foodY = Math.floor(Math.random() * GRID_COUNT);
        
        // 检查是否在蛇身上
        for (let segment of snake) {
            if (segment.x === foodX && segment.y === foodY) {
                isOnSnake = true;
                break;
            }
        }
    } while (isOnSnake);
    
    // 绘制食物
    food = new PIXI.Graphics();
    food.beginFill(0xff2a6d);
    food.drawRoundedRect(0, 0, GRID_SIZE - 2, GRID_SIZE - 2, 4);
    food.endFill();
    food.x = foodX * GRID_SIZE + 1;
    food.y = foodY * GRID_SIZE + 1;
    app.stage.addChild(food);
}

// 键盘事件处理
function handleKeydown(e) {
    if (isGameOver && e.key.toLowerCase() === 'r') {
        resetGame();
        return;
    }

    if (e.key === ' ') {
        isPaused = !isPaused;
        return;
    }

    if (isPaused || isGameOver) return;

    // 方向控制
    const key = e.key.toLowerCase();
    if ((key === 'arrowup' || key === 'w') && direction !== 'down') {
        nextDirection = 'up';
    } else if ((key === 'arrowdown' || key === 's') && direction !== 'up') {
        nextDirection = 'down';
    } else if ((key === 'arrowleft' || key === 'a') && direction !== 'right') {
        nextDirection = 'left';
    } else if ((key === 'arrowright' || key === 'd') && direction !== 'left') {
        nextDirection = 'right';
    } else if (key === 'r') {
        resetGame();
    }
}

// 游戏主循环
function gameLoop(delta) {
    if (isPaused || isGameOver) return;

    const now = Date.now();
    if (now - lastMoveTime < MOVE_SPEED) return;
    
    lastMoveTime = now;
    moveSnake();
    drawSnake();
}

// 移动蛇
function moveSnake() {
    direction = nextDirection;
    
    // 获取蛇头
    const head = { ...snake[0] };
    
    // 更新蛇头位置
    switch (direction) {
        case 'up': head.y--; break;
        case 'down': head.y++; break;
        case 'left': head.x--; break;
        case 'right': head.x++; break;
    }
    
    // 撞墙检测
    if (head.x < 0 || head.x >= GRID_COUNT || head.y < 0 || head.y >= GRID_COUNT) {
        gameOver();
        return;
    }
    
    // 撞自己检测
    for (let segment of snake) {
        if (segment.x === head.x && segment.y === head.y) {
            gameOver();
            return;
        }
    }
    
    // 添加新蛇头
    snake.unshift(head);
    
    // 检查是否吃到食物
    const foodX = food.x / GRID_SIZE;
    const foodY = food.y / GRID_SIZE;
    if (head.x === foodX && head.y === foodY) {
        // 加分
        score += 10;
        document.getElementById('score').textContent = score;
        
        // 更新最高记录
        if (score > highScore) {
            highScore = score;
            document.getElementById('high-score').textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        
        // 生成新食物
        spawnFood();
    } else {
        // 移除蛇尾
        snake.pop();
    }
}

// 绘制蛇
function drawSnake() {
    // 移除之前的蛇
    app.stage.children = app.stage.children.filter(child => 
        child !== food && child.geometry?.type !== 'RECTANGLE' || child.lineStyle
    );
    
    // 绘制蛇身
    for (let i = 0; i < snake.length; i++) {
        const segment = snake[i];
        const graphics = new PIXI.Graphics();
        
        // 蛇头是不同颜色
        if (i === 0) {
            graphics.beginFill(0x00f5d4);
            graphics.drawRoundedRect(0, 0, GRID_SIZE - 2, GRID_SIZE - 2, 4);
        } else {
            // 蛇身渐变效果
            const alpha = 1 - (i / snake.length) * 0.3;
            graphics.beginFill(0x00bb9f, alpha);
            graphics.drawRoundedRect(0, 0, GRID_SIZE - 3, GRID_SIZE - 3, 3);
        }
        
        graphics.endFill();
        graphics.x = segment.x * GRID_SIZE + 1;
        graphics.y = segment.y * GRID_SIZE + 1;
        app.stage.addChild(graphics);
    }
}

// 游戏结束
function gameOver() {
    isGameOver = true;
    
    // 绘制游戏结束遮罩
    const overlay = new PIXI.Graphics();
    overlay.beginFill(0x000000, 0.7);
    overlay.drawRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    overlay.endFill();
    app.stage.addChild(overlay);
    
    // 游戏结束文字
    const gameOverText = new PIXI.Text({
        text: '游戏结束!',
        style: {
            fill: 0xff2a6d,
            fontSize: 48,
            fontWeight: 'bold',
            fontFamily: 'Arial'
        }
    });
    gameOverText.x = CANVAS_SIZE / 2 - gameOverText.width / 2;
    gameOverText.y = CANVAS_SIZE / 2 - 60;
    app.stage.addChild(gameOverText);
    
    // 得分文字
    const scoreText = new PIXI.Text({
        text: `最终得分: ${score}`,
        style: {
            fill: 0xffffff,
            fontSize: 28,
            fontFamily: 'Arial'
        }
    });
    scoreText.x = CANVAS_SIZE / 2 - scoreText.width / 2;
    scoreText.y = CANVAS_SIZE / 2 + 10;
    app.stage.addChild(scoreText);
    
    // 重启提示
    const restartText = new PIXI.Text({
        text: '按 R 键重新开始',
        style: {
            fill: 0xaaaaaa,
            fontSize: 20,
            fontFamily: 'Arial'
        }
    });
    restartText.x = CANVAS_SIZE / 2 - restartText.width / 2;
    restartText.y = CANVAS_SIZE / 2 + 60;
    app.stage.addChild(restartText);
}

// 启动游戏
init();