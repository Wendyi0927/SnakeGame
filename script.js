// 获取游戏元素
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');

// 游戏配置
const gridSize = 20; // 网格大小
const tileCount = canvas.width / gridSize; // 网格数量

// 速度配置
const speedLevels = {
    1: 4,  // 极慢
    2: 6,  // 慢速
    3: 8,  // 中速（默认）
    4: 12, // 快速
    5: 16  // 极快
};
let currentSpeedLevel = 3; // 默认中速

// 游戏状态
let gameRunning = false;
let gamePaused = false;
let gameOver = false;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;

// 蛇的初始配置
let snake = [
    { x: 5, y: 5 } // 蛇头位置
];
let velocityX = 0;
let velocityY = 0;
let lastVelocityX = 0;
let lastVelocityY = 0;
let snakeSpeed = speedLevels[currentSpeedLevel]; // 蛇的速度

// 食物位置
let food = generateFood();

// 游戏循环
let gameInterval;

// 初始化游戏
function init() {
    highScoreElement.textContent = highScore;
    document.addEventListener('keydown', handleKeyPress);
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', togglePause);
    restartBtn.addEventListener('click', restartGame);
    
    // 添加速度按钮事件监听
    const speedButtons = document.querySelectorAll('.speed-btn');
    speedButtons.forEach(button => {
        button.addEventListener('click', changeSpeed);
    });
    
    // 初始绘制
    drawGame();
}

// 开始游戏
function startGame() {
    if (gameOver) {
        resetGame();
    }
    
    if (!gameRunning) {
        gameRunning = true;
        gamePaused = false;
        velocityX = 1; // 开始时向右移动
        velocityY = 0;
        gameInterval = setInterval(gameLoop, 1000 / snakeSpeed);
        startBtn.textContent = '继续';
        pauseBtn.disabled = false;
        
        // 禁用速度按钮，游戏开始后不能更改速度
        toggleSpeedButtons(true);
    } else if (gamePaused) {
        gamePaused = false;
        gameInterval = setInterval(gameLoop, 1000 / snakeSpeed);
        pauseBtn.textContent = '暂停';
    }
}

// 暂停游戏
function togglePause() {
    if (!gameRunning || gameOver) return;
    
    if (gamePaused) {
        gamePaused = false;
        gameInterval = setInterval(gameLoop, 1000 / snakeSpeed);
        pauseBtn.textContent = '暂停';
    } else {
        gamePaused = true;
        clearInterval(gameInterval);
        pauseBtn.textContent = '继续';
        
        // 在画布上显示暂停文本
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2);
    }
}

// 重新开始游戏
function restartGame() {
    resetGame();
    startGame();
}

// 更改游戏速度
function changeSpeed(e) {
    // 如果游戏正在运行，不允许更改速度
    if (gameRunning && !gamePaused && !gameOver) return;
    
    const speedLevel = parseInt(e.target.getAttribute('data-speed'));
    if (speedLevel >= 1 && speedLevel <= 5) {
        // 更新当前速度等级
        currentSpeedLevel = speedLevel;
        snakeSpeed = speedLevels[currentSpeedLevel];
        
        // 更新按钮样式
        const speedButtons = document.querySelectorAll('.speed-btn');
        speedButtons.forEach(button => {
            button.classList.remove('active');
            if (parseInt(button.getAttribute('data-speed')) === currentSpeedLevel) {
                button.classList.add('active');
            }
        });
        
        // 如果游戏暂停中，需要更新游戏循环间隔
        if (gameRunning && gamePaused) {
            // 游戏会在取消暂停时使用新的速度
        }
    }
}

// 启用/禁用速度按钮
function toggleSpeedButtons(disabled) {
    const speedButtons = document.querySelectorAll('.speed-btn');
    speedButtons.forEach(button => {
        button.disabled = disabled;
        if (disabled) {
            button.style.opacity = '0.6';
            button.style.cursor = 'not-allowed';
        } else {
            button.style.opacity = '1';
            button.style.cursor = 'pointer';
        }
    });
}

// 重置游戏状态
function resetGame() {
    clearInterval(gameInterval);
    snake = [{ x: 5, y: 5 }];
    velocityX = 0;
    velocityY = 0;
    lastVelocityX = 0;
    lastVelocityY = 0;
    score = 0;
    scoreElement.textContent = score;
    food = generateFood();
    gameOver = false;
    gameRunning = false;
    gamePaused = false;
    startBtn.textContent = '开始游戏';
    pauseBtn.textContent = '暂停';
    pauseBtn.disabled = true;
    // 不重置速度设置，保留用户选择的速度
    drawGame();
}

// 游戏主循环
function gameLoop() {
    if (gameOver || gamePaused) return;
    
    updateSnake();
    checkCollision();
    drawGame();
}

// 更新蛇的位置
function updateSnake() {
    // 保存当前方向
    lastVelocityX = velocityX;
    lastVelocityY = velocityY;
    
    // 移动蛇
    const head = { x: snake[0].x + velocityX, y: snake[0].y + velocityY };
    snake.unshift(head);
    
    // 检查是否吃到食物
    if (head.x === food.x && head.y === food.y) {
        // 增加分数
        score++;
        scoreElement.textContent = score;
        
        // 更新最高分
        if (score > highScore) {
            highScore = score;
            highScoreElement.textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        
        // 生成新食物
        food = generateFood();
    } else {
        // 如果没吃到食物，移除尾部
        snake.pop();
    }
}

// 检查碰撞
function checkCollision() {
    const head = snake[0];
    
    // 检查墙壁碰撞
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver = true;
    }
    
    // 检查自身碰撞
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver = true;
            break;
        }
    }
    
    // 游戏结束处理
    if (gameOver) {
        clearInterval(gameInterval);
        drawGame(); // 最后一次绘制，显示游戏结束
        
        // 启用速度按钮，游戏结束后可以更改速度
        toggleSpeedButtons(false);
    }
}

// 生成食物
function generateFood() {
    let newFood;
    let foodOnSnake;
    
    // 确保食物不会生成在蛇身上
    do {
        foodOnSnake = false;
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        
        // 检查是否与蛇身重叠
        for (let i = 0; i < snake.length; i++) {
            if (newFood.x === snake[i].x && newFood.y === snake[i].y) {
                foodOnSnake = true;
                break;
            }
        }
    } while (foodOnSnake);
    
    return newFood;
}

// 绘制游戏
function drawGame() {
    // 清空画布
    ctx.fillStyle = '#e8f5e9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制蛇
    for (let i = 0; i < snake.length; i++) {
        // 蛇头与身体使用不同颜色
        if (i === 0) {
            ctx.fillStyle = '#388E3C'; // 深绿色蛇头
        } else {
            ctx.fillStyle = '#4CAF50'; // 绿色蛇身
        }
        
        ctx.fillRect(
            snake[i].x * gridSize,
            snake[i].y * gridSize,
            gridSize - 1,
            gridSize - 1
        );
        
        // 为蛇头添加眼睛
        if (i === 0) {
            ctx.fillStyle = 'white';
            
            // 根据移动方向确定眼睛位置
            let eyeX1, eyeY1, eyeX2, eyeY2;
            const eyeSize = gridSize / 5;
            const eyeOffset = gridSize / 3;
            
            if (velocityX === 1) { // 向右
                eyeX1 = eyeX2 = snake[i].x * gridSize + gridSize * 0.7;
                eyeY1 = snake[i].y * gridSize + gridSize * 0.3;
                eyeY2 = snake[i].y * gridSize + gridSize * 0.7;
            } else if (velocityX === -1) { // 向左
                eyeX1 = eyeX2 = snake[i].x * gridSize + gridSize * 0.3;
                eyeY1 = snake[i].y * gridSize + gridSize * 0.3;
                eyeY2 = snake[i].y * gridSize + gridSize * 0.7;
            } else if (velocityY === -1) { // 向上
                eyeY1 = eyeY2 = snake[i].y * gridSize + gridSize * 0.3;
                eyeX1 = snake[i].x * gridSize + gridSize * 0.3;
                eyeX2 = snake[i].x * gridSize + gridSize * 0.7;
            } else if (velocityY === 1) { // 向下
                eyeY1 = eyeY2 = snake[i].y * gridSize + gridSize * 0.7;
                eyeX1 = snake[i].x * gridSize + gridSize * 0.3;
                eyeX2 = snake[i].x * gridSize + gridSize * 0.7;
            } else { // 初始状态
                eyeX1 = snake[i].x * gridSize + gridSize * 0.7;
                eyeY1 = snake[i].y * gridSize + gridSize * 0.3;
                eyeX2 = snake[i].x * gridSize + gridSize * 0.7;
                eyeY2 = snake[i].y * gridSize + gridSize * 0.7;
            }
            
            ctx.fillRect(eyeX1, eyeY1, eyeSize, eyeSize);
            ctx.fillRect(eyeX2, eyeY2, eyeSize, eyeSize);
        }
    }
    
    // 绘制食物
    ctx.fillStyle = '#FF5722'; // 橙色食物
    ctx.beginPath();
    const foodRadius = gridSize / 2 - 2;
    ctx.arc(
        food.x * gridSize + gridSize / 2,
        food.y * gridSize + gridSize / 2,
        foodRadius,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // 如果游戏结束，显示游戏结束文本
    if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 20);
        ctx.font = '20px Arial';
        ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
        startBtn.textContent = '重新开始';
    }
}

// 处理键盘输入
function handleKeyPress(e) {
    // 如果游戏未运行或已暂停，不处理键盘输入
    if (!gameRunning || gamePaused || gameOver) {
        // 如果按空格键，可以开始或暂停游戏
        if (e.code === 'Space') {
            if (gameOver) {
                restartGame();
            } else if (gamePaused) {
                togglePause();
            } else if (!gameRunning) {
                startGame();
            } else {
                togglePause();
            }
        }
        return;
    }
    
    // 防止蛇反向移动（不能直接掉头）
    switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
            if (lastVelocityY !== 1) { // 不能向下时向上
                velocityX = 0;
                velocityY = -1;
            }
            break;
        case 'ArrowDown':
        case 'KeyS':
            if (lastVelocityY !== -1) { // 不能向上时向下
                velocityX = 0;
                velocityY = 1;
            }
            break;
        case 'ArrowLeft':
        case 'KeyA':
            if (lastVelocityX !== 1) { // 不能向右时向左
                velocityX = -1;
                velocityY = 0;
            }
            break;
        case 'ArrowRight':
        case 'KeyD':
            if (lastVelocityX !== -1) { // 不能向左时向右
                velocityX = 1;
                velocityY = 0;
            }
            break;
        case 'Space': // 空格键暂停/继续
            togglePause();
            break;
    }
}

// 添加触摸控制（适用于移动设备）
function setupTouchControls() {
    let touchStartX = 0;
    let touchStartY = 0;
    
    canvas.addEventListener('touchstart', function(e) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        e.preventDefault();
    }, false);
    
    canvas.addEventListener('touchmove', function(e) {
        if (!gameRunning || gamePaused || gameOver) return;
        
        e.preventDefault();
        const touchEndX = e.touches[0].clientX;
        const touchEndY = e.touches[0].clientY;
        
        const dx = touchEndX - touchStartX;
        const dy = touchEndY - touchStartY;
        
        // 确定滑动方向（水平或垂直）
        if (Math.abs(dx) > Math.abs(dy)) {
            // 水平滑动
            if (dx > 0 && lastVelocityX !== -1) { // 向右滑动
                velocityX = 1;
                velocityY = 0;
            } else if (dx < 0 && lastVelocityX !== 1) { // 向左滑动
                velocityX = -1;
                velocityY = 0;
            }
        } else {
            // 垂直滑动
            if (dy > 0 && lastVelocityY !== -1) { // 向下滑动
                velocityX = 0;
                velocityY = 1;
            } else if (dy < 0 && lastVelocityY !== 1) { // 向上滑动
                velocityX = 0;
                velocityY = -1;
            }
        }
        
        // 更新起始点，使滑动更流畅
        touchStartX = touchEndX;
        touchStartY = touchEndY;
    }, false);
}

// 添加响应式调整
function handleResize() {
    // 如果是移动设备，调整画布大小
    if (window.innerWidth < 500) {
        const containerWidth = document.querySelector('.game-area').offsetWidth;
        canvas.width = containerWidth;
        canvas.height = containerWidth;
        // 重新计算网格数量
        tileCount = canvas.width / gridSize;
    }
}

// 初始化游戏
window.onload = function() {
    init();
    setupTouchControls();
    handleResize();
    window.addEventListener('resize', handleResize);
};